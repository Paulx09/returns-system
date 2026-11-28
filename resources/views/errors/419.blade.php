<!DOCTYPE html>
<html lang="es">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>419 - Sesión expirada | Tai Loy</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Google+Sans:ital,opsz,wght@0,17..18,400..700;1,17..18,400..700&display=swap" rel="stylesheet">
        @if (file_exists(public_path('build/manifest.json')) || file_exists(public_path('hot')))
            @vite(['resources/js/app.jsx'])
        @endif
    </head>
    <body class="font-sans antialiased min-h-screen bg-gray-50 flex flex-col">
        <header class="bg-[#048c4c] shadow-md w-full">
            <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center">
                <a href="{{ route('returns.start', [], false) }}">
                    <img src="/logo2.webp" alt="Logo de Tai Loy" class="h-10 w-auto object-contain" />
                </a>
            </div>
        </header>

        <main class="flex-grow flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div class="max-w-md w-full bg-white shadow-xl rounded-2xl overflow-hidden border-t-4 border-[#fcdc04] border-b-4 border-b-[#048c4c] text-center p-8">
                <div class="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-amber-100 text-amber-800 font-extrabold text-2xl mb-6">
                    419
                </div>

                <h1 class="text-2xl font-extrabold text-[#002E6E] mb-2">
                    Sesión expirada por inactividad
                </h1>
                <p class="text-sm text-gray-600 mb-8">
                    Por tu seguridad, tu sesión ha caducado tras un periodo de inactividad. Recarga la página o vuelve al inicio para continuar con tu trámite.
                </p>

                <div class="space-y-3">
                    <a
                        href="{{ url()->current() }}"
                        class="w-full inline-flex justify-center py-3 px-4 border border-transparent shadow-sm text-sm font-bold rounded-lg text-[#002E6E] bg-[#fcdc04] hover:bg-[#048c4c] hover:text-white transition-colors duration-200"
                    >
                        Sesión expirada. Clic para recargar
                    </a>
                    <a
                        href="{{ route('returns.start', [], false) }}"
                        class="w-full inline-flex justify-center py-2.5 px-4 border border-gray-300 shadow-sm text-sm font-semibold rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors duration-200"
                    >
                        Volver al inicio
                    </a>
                </div>
            </div>
        </main>
    </body>
</html>

