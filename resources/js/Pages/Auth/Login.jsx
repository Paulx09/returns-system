import { Head, Link, useForm } from '@inertiajs/react';
import { useLoginTransition } from '@/hooks/useLoginTransition';
import LoginTransitionOverlay from '@/Components/LoginTransitionOverlay';
import PortalHeader from '@/Components/PortalHeader';

export default function Login({ status, canResetPassword }) {
    const { transitionClass, isTransitioning, navigateWithTransition } = useLoginTransition();
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <div className="min-h-dvh bg-gray-50 flex flex-col">
            <Head title="Iniciar Sesión Administrativa - Tai Loy" />

            <PortalHeader />

            <LoginTransitionOverlay visible={isTransitioning} />

            <main className={`flex-1 w-full flex flex-col items-center justify-center px-4 py-5 sm:px-6 sm:py-8 ${transitionClass}`}>
                <div className="w-full max-w-[540px] mx-auto flex flex-col items-center gap-4 sm:gap-5">
                    {/* Parte Superior: Integrada con el fondo */}
                    <div className="w-full flex flex-col items-center text-center px-2 space-y-2">
                        <img
                            src="/logo1.webp"
                            alt="Logo de Tai Loy"
                            className="h-10 sm:h-12 xl:h-14 w-auto object-contain drop-shadow-sm"
                        />
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-800 tracking-tight leading-tight">
                            Módulo Administrativo
                        </h1>
                        <p className="text-sm sm:text-[15px] text-gray-500 max-w-md leading-snug">
                            Acceso exclusivo para el personal autorizado de Tai Loy. Gestión de devoluciones y garantías.
                        </p>
                    </div>

                    {/* Container del Login */}
                    <section className="w-full bg-white shadow-2xl rounded-2xl border-8 border-t-[#fcdc04] border-r-[#fcdc04] border-b-[#048c4c] border-l-[#048c4c] px-5 py-5 sm:px-8 sm:py-6">
                        <div className="w-full flex flex-col justify-center space-y-3.5 sm:space-y-4">
                            <div className="text-center">
                                <h2 className="text-lg sm:text-xl font-extrabold text-gray-800 leading-snug">
                                    Acceso al Sistema
                                </h2>
                                <p className="mt-1 text-xs sm:text-sm text-gray-500">
                                    Ingresa tus credenciales autorizadas para continuar.
                                </p>
                            </div>

                            {status && (
                                <div className="text-[13px] font-medium text-green-700 bg-green-50 p-3 rounded-lg border border-green-200">
                                    {status}
                                </div>
                            )}

                            <form onSubmit={submit} className="space-y-3 tracking-wider">
                                <div>
                                    <label htmlFor="email" className="block text-sm font-semibold text-gray-700">
                                        Correo Electrónico
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        name="email"
                                        value={data.email}
                                        className="mt-2 block w-full py-2 sm:py-2.5 text-sm sm:text-[15px] bg-gray-100 border-gray-300 focus:border-[#048c4c] focus:ring-[#048c4c] rounded-lg shadow-sm"
                                        autoComplete="username"
                                        onChange={(e) => setData('email', e.target.value)}
                                        required
                                        placeholder="usuario@tailoy.com.pe"
                                    />
                                    {errors.email && (
                                        <div role="alert" className="mt-1.5 text-[13px] text-red-600 font-medium">
                                            {errors.email}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <div className="flex justify-between items-center gap-2">
                                        <label htmlFor="password" className="block text-sm font-semibold text-gray-700">
                                            Contraseña
                                        </label>
                                        {canResetPassword && (
                                            <Link
                                                href={route('password.request')}
                                                className="text-xs text-gray-500 hover:text-gray-800 underline transition tracking-normal"
                                            >
                                                ¿Olvidaste tu contraseña?
                                            </Link>
                                        )}
                                    </div>
                                    <input
                                        id="password"
                                        type="password"
                                        name="password"
                                        value={data.password}
                                        className="mt-2 block w-full py-2 sm:py-2.5 text-sm sm:text-[15px] bg-gray-100 border-gray-300 focus:border-[#048c4c] focus:ring-[#048c4c] rounded-lg shadow-sm"
                                        autoComplete="current-password"
                                        onChange={(e) => setData('password', e.target.value)}
                                        required
                                        placeholder="••••••••"
                                    />
                                    {errors.password && (
                                        <div role="alert" className="mt-1.5 text-[13px] text-red-600 font-medium">
                                            {errors.password}
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center justify-between pt-0.5 tracking-normal">
                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            name="remember"
                                            checked={data.remember}
                                            onChange={(e) => setData('remember', e.target.checked)}
                                            className="rounded border-gray-300 text-[#048c4c] focus:ring-[#048c4c]"
                                        />
                                        <span className="ms-2 text-sm text-gray-600">
                                            Recordar sesión
                                        </span>
                                    </label>
                                </div>

                                <div className="pt-1.5">
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm sm:text-[15px] font-bold text-white bg-[#048c4c] hover:bg-[#03733e] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#048c4c] disabled:opacity-50 transition duration-200 ease-in-out"
                                    >
                                        {processing ? 'Ingresando...' : 'Iniciar Sesión'}
                                    </button>
                                </div>
                            </form>

                            <hr className="w-full border-t border-gray-200" />

                            <div className="text-xs sm:text-[13px]">
                                <div className="flex items-center gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-800">
                                    <span
                                        aria-hidden="true"
                                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-extrabold text-white"
                                    >
                                        !
                                    </span>
                                    <p className="font-medium leading-snug text-left">
                                        Por seguridad, todas las acciones dentro de esta plataforma son registradas.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Retorno al portal público — debajo del container */}
                    <nav
                        aria-label="Portal de clientes"
                        className="flex items-center justify-center text-center"
                    >
                        <Link
                            href="/"
                            onClick={(e) => navigateWithTransition(e, '/')}
                            aria-disabled={isTransitioning}
                            className="text-xs text-gray-400 hover:text-gray-600 underline transition"
                        >
                            Volver al Portal de Clientes
                        </Link>
                    </nav>
                </div>
            </main>
        </div>
    );
}
