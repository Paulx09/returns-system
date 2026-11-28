import React, { useState } from 'react';
import { useForm, Head, Link } from '@inertiajs/react';
import { useLoginTransition } from '@/hooks/useLoginTransition';
import LoginTransitionOverlay from '@/Components/LoginTransitionOverlay';

export default function Start() {
    const { transitionClass, isTransitioning, navigateWithTransition } = useLoginTransition();
    const [clientDniError, setClientDniError] = useState(null);
    const { data, setData, post, processing, errors } = useForm({
        order_number: '',
        customer_dni: '',
    });

    const dniError = clientDniError || errors.customer_dni;

    const submit = (e) => {
        e.preventDefault();
        const trimmedDni = String(data.customer_dni ?? '').trim();
        if (!/^[0-9]{8}$/.test(trimmedDni)) {
            setClientDniError('El DNI debe contener exactamente 8 dígitos numéricos.');
            return;
        }
        setClientDniError(null);
        post(route('returns.login'));
    };

    return (
        <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-gray-50 flex flex-col">
            <Head title="Portal de Devoluciones y Seguimiento - Tai Loy" />

            {/* Header simple */}
            <header className="w-full bg-[#048c4c] shadow shrink-0">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
                    <div className="flex items-center gap-4">
                        <img
                            src="/logo2.webp"
                            alt="Logo de Tai Loy"
                            className="h-10 w-auto object-contain"
                        />
                        <span aria-hidden="true" className="h-6 w-px bg-white/40" />
                        <span className="text-sm sm:text-base font-semibold text-white tracking-wide">
                            Atención al cliente
                        </span>
                    </div>
                </div>
            </header>

            <LoginTransitionOverlay visible={isTransitioning} />

            <main className={`flex-1 p-4 sm:p-6 flex flex-col justify-center items-center gap-5 lg:grid lg:grid-cols-9 lg:grid-rows-12 lg:gap-0 lg:p-0 ${transitionClass}`}>
                {/* Parte Superior (Filas 2 a 4, Columnas 4 a 6): Integrada con el fondo */}
                <div className="w-full max-w-md lg:col-start-4 lg:col-end-7 lg:row-start-2 lg:row-end-5 lg:mx-auto flex flex-col items-center justify-center lg:justify-end text-center px-4 lg:pb-4 space-y-4">
                    <img
                        src="/logo1.webp"
                        alt="Logo de Tai Loy"
                        className="h-14 sm:h-16 w-auto object-contain drop-shadow-sm mb-4 mt-10"
                    />
                    <h1 className="text-[35px] sm:text-[35px] font-extrabold text-gray-800 tracking-tight leading-tight mb-4">
                        Portal de Devoluciones
                    </h1>
                    <p className="text-[17px] text-gray-500 max-w-md mt-20">
                        Registra nuevas devoluciones y consulta el estado en tiempo real de tu solicitud de garantía.
                    </p>
                </div>

            {/* Parte Inferior (Filas 5 a 10, Columnas 4 a 6): Container del Login */}
            <section className="w-full max-w-[600px] lg:col-start-4 lg:col-end-7 lg:row-start-5 lg:row-end-11 lg:mx-auto lg:h-full bg-white shadow-2xl rounded-2xl overflow-y-auto flex flex-col justify-center border-8 border-t-[#fcdc04] border-r-[#fcdc04] border-b-[#048c4c] border-l-[#048c4c] px-8 py-7 sm:px-9">
                <div className="w-full flex flex-col justify-center space-y-4">
                    <div className="text-center">
                        <h2 className="text-[20px] font-extrabold text-gray-800 leading-snug">
                            Iniciar o Consultar Solicitud
                        </h2>
                        <p className="mt-1.5 text-sm text-gray-500 mb-4">
                            Ingresa los datos del comprobante para continuar.
                        </p>
                    </div>

                    <form onSubmit={submit} className="space-y-3 tracking-wider" noValidate>
                        <div>
                            <label htmlFor="order_number" className="block text-sm font-semibold text-gray-700">
                                Número de Pedido
                            </label>
                            <input
                                id="order_number"
                                type="text"
                                name="order_number"
                                value={data.order_number}
                                className="mt-2.5 block w-full py-2.5 text-[15px] bg-gray-100 border-gray-300 focus:border-[#048c4c] focus:ring-[#048c4c] rounded-lg shadow-sm"
                                onChange={(e) => setData('order_number', e.target.value)}
                                required
                                aria-invalid={errors.order_number ? 'true' : 'false'}
                                aria-describedby={errors.order_number ? 'error-order_number' : undefined}
                                placeholder="Ej. ORD-123456"
                            />
                            {errors.order_number && (
                                <div id="error-order_number" role="alert" className="mt-1.5 text-[13px] text-red-600 font-medium">
                                    {errors.order_number}
                                </div>
                            )}
                        </div>

                        <div>
                            <label htmlFor="customer_dni" className="block text-sm font-semibold text-gray-700">
                                DNI o CE del Comprador
                            </label>
                            <input
                                id="customer_dni"
                                type="text"
                                name="customer_dni"
                                inputMode="numeric"
                                pattern="[0-9]{8}"
                                maxLength={8}
                                value={data.customer_dni}
                                className="mt-2.5 block w-full py-2.5 text-[15px] bg-gray-100 border-gray-300 focus:border-[#048c4c] focus:ring-[#048c4c] rounded-lg shadow-sm"
                                onChange={(e) => {
                                    setData('customer_dni', e.target.value);
                                    if (clientDniError) {
                                        setClientDniError(null);
                                    }
                                }}
                                required
                                aria-invalid={dniError ? 'true' : 'false'}
                                aria-describedby={dniError ? 'error-customer_dni' : undefined}
                                placeholder="8 dígitos numéricos"
                            />
                            {dniError && (
                                <div id="error-customer_dni" role="alert" className="mt-1.5 text-[13px] text-red-600 font-medium">
                                    {dniError}
                                </div>
                            )}
                        </div>

                        {errors.login && (
                            <div role="alert" aria-live="assertive" className="bg-red-50 border-l-4 border-red-500 p-3 rounded-md mt-3">
                                <div className="flex">
                                    <div className="flex-shrink-0">
                                        <svg className="h-4 w-4 text-red-500 mt-0.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                    <div className="ml-2.5">
                                        <p className="text-[13px] text-red-700 font-medium">
                                            {errors.login}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-[15px] font-bold text-white bg-[#048c4c] hover:bg-[#03733e] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#048c4c] disabled:opacity-50 transition duration-200 ease-in-out"
                            >
                                {processing ? 'Verificando...' : 'Iniciar Solicitud'}
                            </button>
                        </div>
                    </form>

                    <hr className="w-full border-t border-gray-200" />

                    <div className="space-y-2.5 text-[13px]">
                        <div className="flex items-center gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-800">
                            <span
                                aria-hidden="true"
                                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-extrabold text-white"
                            >
                                !
                            </span>
                            <p className="font-medium leading-snug text-left">
                                Solo puedes solicitar la devolución dentro de los 7 días posteriores a tu compra.
                            </p>
                        </div>
                        <p className="text-center text-gray-400 leading-snug">
                            Si ya cuentas con un ticket registrado para este pedido, te mostraremos su estado de seguimiento directamente.
                        </p>
                    </div>
                </div>
            </section>

            {/* Acceso administrativo — debajo del container (Fila 11, Columnas 4 a 6) */}
            <nav
                aria-label="Acceso administrativo"
                className="lg:col-start-4 lg:col-end-7 lg:row-start-11 flex items-center justify-center text-center"
            >
                <Link
                    href="/admin/tickets"
                    onClick={(e) => navigateWithTransition(e, '/admin/tickets')}
                    aria-disabled={isTransitioning}
                    className="text-xs text-gray-400 hover:text-gray-600 underline transition"
                >
                    Acceso Administrativo
                </Link>
            </nav>
            </main>
        </div>
    );
}
