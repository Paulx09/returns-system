import { usePage } from '@inertiajs/react';

const PAGE_CONTEXT_LABELS = {
    'Returns/Start': 'Atención al cliente',
    'Returns/Dashboard': 'Portal de Devoluciones',
    'Auth/Login': 'Módulo Administrativo',
    'Admin/Tickets/Index': 'Panel Administrativo',
    'Admin/Tickets/Show': 'Detalle de Solicitud',
};

export default function PortalHeader({ label, actions = null, containerClassName = 'max-w-7xl' }) {
    const { component } = usePage();
    const contextLabel = label ?? PAGE_CONTEXT_LABELS[component] ?? 'Atención al cliente';

    return (
        <header className="w-full bg-[#048c4c] shadow shrink-0">
            <div className={`${containerClassName} mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4`}>
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <img
                        src="/logo2.webp"
                        alt="Logo de Tai Loy"
                        className="h-8 sm:h-10 w-auto object-contain shrink-0"
                    />
                    <span aria-hidden="true" className="h-5 sm:h-6 w-px bg-white/40 shrink-0" />
                    <span className="text-xs sm:text-sm md:text-base font-semibold text-white tracking-wide truncate">
                        {contextLabel}
                    </span>
                </div>
                {actions && <div className="shrink-0 flex items-center">{actions}</div>}
            </div>
        </header>
    );
}
