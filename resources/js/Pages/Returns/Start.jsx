import React, { useState } from 'react';
import { useForm, Head, Link } from '@inertiajs/react';
import { useLoginTransition } from '@/hooks/useLoginTransition';
import LoginTransitionOverlay from '@/Components/LoginTransitionOverlay';
import PortalHeader from '@/Components/PortalHeader';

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
        <div className="min-h-dvh bg-gray-50 flex flex-col">
            <Head title="Portal de Devoluciones y Seguimiento - Tai Loy" />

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
                            Portal de Devoluciones
                        </h1>
                        <p className="text-sm sm:text-[15px] text-gray-500 max-w-md leading-snug">
                            Registra nuevas devoluciones y consulta el estado en tiempo real de tu solicitud de garantía.
                        </p>
                    </div>

                    {/* Container del Login */}
                    <section className="w-full bg-white shadow-2xl rounded-2xl border-8 border-t-[#fcdc04] border-r-[#fcdc04] border-b-[#048c4c] border-l-[#048c4c] px-5 py-5 sm:px-8 sm:py-6">
                        <div className="w-full flex flex-col justify-center space-y-3.5 sm:space-y-4">
                            <div className="text-center">
                                <h2 className="text-lg sm:text-xl font-extrabold text-gray-800 leading-snug">
                                    Iniciar o Consultar Solicitud
                                </h2>
                                <p className="mt-1 text-xs sm:text-sm text-gray-500">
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
                                        className="mt-2 block w-full py-2 sm:py-2.5 text-sm sm:text-[15px] bg-gray-100 border-gray-300 focus:border-[#048c4c] focus:ring-[#048c4c] rounded-lg shadow-sm"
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
                                        className="mt-2 block w-full py-2 sm:py-2.5 text-sm sm:text-[15px] bg-gray-100 border-gray-300 focus:border-[#048c4c] focus:ring-[#048c4c] rounded-lg shadow-sm"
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

                                <div className="pt-1.5">
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm sm:text-[15px] font-bold text-white bg-[#048c4c] hover:bg-[#03733e] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#048c4c] disabled:opacity-50 transition duration-200 ease-in-out"
                                    >
                                        {processing ? 'Verificando...' : 'Iniciar Solicitud'}
                                    </button>
                                </div>
                            </form>

                            <hr className="w-full border-t border-gray-200" />

                            <div className="space-y-2 text-xs sm:text-[13px]">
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

                    {/* Acceso administrativo — debajo del container */}
                    <nav
                        aria-label="Acceso administrativo"
                        className="flex items-center justify-center text-center"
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
                </div>
            </main>
        </div>
    );
}
