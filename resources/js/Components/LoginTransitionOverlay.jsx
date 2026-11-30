export default function LoginTransitionOverlay({ visible }) {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-hidden={!visible}
            className={`fixed inset-0 top-14 sm:top-16 z-40 flex flex-col items-center justify-center gap-4 bg-gray-50/85 backdrop-blur-[1px] transition-opacity duration-300 ease-in-out ${
                visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
        >
            <img
                src="/logo1.webp"
                alt="Logo de Tai Loy"
                className="h-24 sm:h-28 w-auto object-contain animate-pulse drop-shadow-sm"
            />
            <p className="text-sm sm:text-base font-medium text-gray-600 tracking-wide animate-pulse">
                Un momento, por favor...
            </p>
        </div>
    );
}
