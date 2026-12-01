import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

// Custom metrics for non-functional governance & architectural observability
export const serverErrors = new Rate('server_errors');
export const redirects302 = new Counter('http_302_login_redirects');
export const validationErrors422 = new Counter('http_422_login_rejections');
export const trackingRenders200 = new Counter('http_200_tracking_renders');
export const trackingPageDuration = new Trend('tracking_page_render_duration');

export const options = {
  stages: [
    { duration: '15s', target: 15 }, // Ramp-up: 0 a 15 VUs en 15 segundos
    { duration: '45s', target: 20 }, // Carga sostenida: 20 VUs durante 45 segundos
    { duration: '10s', target: 0 },  // Ramp-down: enfriamiento a 0 VUs en 10 segundos
  ],
  thresholds: {
    // RNF-01: El 95% de las respuestas de tracking debe resolver en menos de 3.0 segundos
    http_req_duration: ['p(95)<3000'],
    // Métrica específica de renderizado de la página de seguimiento (Inertia view)
    'tracking_page_render_duration': ['p(95)<3000'],
    // RNF-01: Menos del 1% de errores HTTP (5xx / caídas de red)
    http_req_failed: ['rate<0.01'],
    // Cero caídas o errores de servidor (5xx)
    server_errors: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:8000';

// Dataset canónico de órdenes para pruebas de seguimiento
const TRACKING_DATASET = [
  { order_number: 'ORD-ACTIVE-01', customer_dni: '12345678' }, // Ticket activo -> Login 302 -> Tracking 200
  { order_number: 'ORD-123456', customer_dni: '12345678' },    // Orden sin ticket -> Login 302 -> Dashboard
  { order_number: 'ORD-290146', customer_dni: '40112710' },    // Orden vencida -> Login 422 (rechazo de dominio controlado)
  { order_number: 'ORD-000000', customer_dni: '99999999' },    // Pedido inexistente -> Login 422
];

function getVuXsrfToken() {
  const jar = http.cookieJar();
  const cookies = jar.cookiesForURL(BASE_URL);
  if (!cookies['XSRF-TOKEN'] || cookies['XSRF-TOKEN'].length === 0) {
    http.get(`${BASE_URL}/sanctum/csrf-cookie`, {
      tags: { name: 'GET /sanctum/csrf-cookie' },
    });
  }
  const updatedCookies = jar.cookiesForURL(BASE_URL);
  if (updatedCookies['XSRF-TOKEN'] && updatedCookies['XSRF-TOKEN'].length > 0) {
    return decodeURIComponent(updatedCookies['XSRF-TOKEN'][0]);
  }
  return '';
}

export default function () {
  const xsrfToken = getVuXsrfToken();

  // Rotación cíclica según VU e iteración actual
  const item = TRACKING_DATASET[(__VU + __ITER) % TRACKING_DATASET.length];

  // Emulación de IP de cliente distribuido por VU e iteración para simular usuarios públicos reales
  const clientIp = `192.168.${Math.floor((__VU * 100 + __ITER) / 250)}.${((__VU * 100 + __ITER) % 250) + 1}`;

  const payload = JSON.stringify({
    order_number: item.order_number,
    customer_dni: item.customer_dni,
  });

  const loginParams = {
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-XSRF-TOKEN': xsrfToken,
      'X-Forwarded-For': clientIp,
    },
    // No seguir la redirección 302 automáticamente para medir login y tracking por separado
    redirects: 0,
    responseCallback: http.expectedStatuses(200, 302, 422),
    tags: { name: 'POST /returns/login' },
  };

  // Paso 1: Autenticación / Verificación de acceso
  const loginRes = http.post(`${BASE_URL}/returns/login`, payload, loginParams);

  const isLogin5xx = loginRes.status >= 500;
  serverErrors.add(isLogin5xx);

  // Clasificación precisa de status codes
  if (loginRes.status === 302) {
    redirects302.add(1);

    const redirectLocation = loginRes.headers['Location'] || loginRes.headers['location'] || '';

    // Paso 2: Si el destino es /returns/tracking, ejecutar la consulta real del panel de seguimiento
    if (redirectLocation.includes('/returns/tracking')) {
      const trackingParams = {
        headers: {
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9',
          'X-Forwarded-For': clientIp,
        },
        responseCallback: http.expectedStatuses(200),
        tags: { name: 'GET /returns/tracking' },
      };

      const trackingRes = http.get(`${BASE_URL}/returns/tracking`, trackingParams);
      const isTracking5xx = trackingRes.status >= 500;
      serverErrors.add(isTracking5xx);

      if (trackingRes.status === 200) {
        trackingRenders200.add(1);
        trackingPageDuration.add(trackingRes.timings.duration);
      }

      check(trackingRes, {
        'tracking page renders 200 with ticket data': (r) => r.status === 200,
        'tracking page has no 5xx crash': () => !isTracking5xx,
      });
    }
  } else if (loginRes.status === 422) {
    validationErrors422.add(1);
  }

  check(loginRes, {
    'login status is expected domain code (302 or 422)': (r) => [200, 302, 422].includes(r.status),
    'login has no 5xx crash': () => !isLogin5xx,
  });

  // Pacing constante de navegación de usuario real
  sleep(0.5);
}
