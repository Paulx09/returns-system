<?php

namespace App\Http\Controllers;

use App\Models\Evidence;
use App\Models\ExternalOrderCache;
use App\Models\ReturnItem;
use App\Models\ReturnReason;
use App\Models\ReturnTicket;
use App\Models\TicketStatusHistory;
use App\Services\ExternalOrderService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ReturnTicketController extends Controller
{
    public function __construct(private ExternalOrderService $orderService)
    {
    }

    public function dashboard(Request $request): Response|RedirectResponse
    {
        $orderId = $request->session()->get('customer_order_id');

        /** @var ExternalOrderCache $order */
        $order = ExternalOrderCache::with('orderItems')
            ->withExists('activeReturnTicket')
            ->findOrFail($orderId);

        $hasActiveTicket = (bool) $order->active_return_ticket_exists;
        $request->session()->put('has_active_ticket', $hasActiveTicket);

        if ($hasActiveTicket) {
            return redirect()->route('returns.tracking');
        }

        if (!$this->orderService->isWithinReturnPeriod($order, 7)) {
            if (ReturnTicket::where('order_id', $orderId)->exists()) {
                return redirect()->route('returns.tracking')
                    ->with('error', 'El plazo máximo de 7 días para devoluciones ha vencido para este pedido.');
            }

            return redirect()->route('returns.start')
                ->withErrors(['login' => 'El plazo máximo de 7 días para devoluciones ha vencido para este pedido.']);
        }

        $reasons = ReturnReason::all();

        return Inertia::render('Returns/Dashboard', [
            'order' => $order,
            'reasons' => $reasons,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $orderId = $request->session()->get('customer_order_id');

        $hasActiveTicket = ReturnTicket::where('order_id', $orderId)
            ->active()
            ->exists();

        if ($hasActiveTicket) {
            $request->session()->put('has_active_ticket', true);
            return redirect()->route('returns.tracking')
                ->with('error', 'Ya existe una solicitud de devolución en trámite para este pedido.');
        }

        /** @var ExternalOrderCache $order */
        $order = ExternalOrderCache::with('orderItems')->findOrFail($orderId);

        if (!$this->orderService->isWithinReturnPeriod($order, 7)) {
            return redirect()->route('returns.tracking')
                ->with('error', 'El plazo máximo de 7 días para devoluciones ha vencido para este pedido.');
        }

        $request->validate([
            'items' => 'required|array|min:1',
            'items.*.order_item_id' => [
                'required',
                'uuid',
                Rule::exists('order_items', 'order_item_id')->where('order_id', $orderId),
            ],
            'items.*.return_reason_id' => 'required|uuid|exists:return_reasons,reason_id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.condition' => 'required|string|in:sealed,opened,damaged',
            'customer_notes' => 'nullable|string|max:1000',
            // Security: limit to 5MB, only images and pdfs
            'evidences' => 'required|array|min:1|max:5',
            'evidences.*' => 'required|file|mimes:jpg,jpeg,png,pdf|max:5120',
        ], [
            'items.required' => 'Debes seleccionar al menos un producto para devolver.',
            'items.min' => 'Debes seleccionar al menos un producto para devolver.',
            'items.*.order_item_id.exists' => 'El producto seleccionado no pertenece a este pedido.',
            'items.*.return_reason_id.required' => 'Selecciona un motivo de devolución válido.',
            'items.*.return_reason_id.exists' => 'El motivo de devolución seleccionado no es válido.',
            'items.*.quantity.required' => 'Indica la cantidad a devolver.',
            'items.*.quantity.min' => 'La cantidad a devolver debe ser de al menos 1 unidad.',
            'items.*.condition.required' => 'Selecciona el estado físico del producto.',
            'items.*.condition.in' => 'El estado del producto seleccionado no es válido.',
            'customer_notes.max' => 'El comentario no puede superar los 1000 caracteres.',
            'evidences.required' => 'Debes adjuntar al menos un archivo de evidencia.',
            'evidences.array' => 'El formato de las evidencias adjuntas no es válido.',
            'evidences.min' => 'Debes adjuntar al menos un archivo de evidencia.',
            'evidences.max' => 'Puedes adjuntar como máximo 5 archivos de evidencia.',
            'evidences.*.required' => 'Debes adjuntar un archivo de evidencia válido.',
            'evidences.*.file' => 'Las evidencias deben ser archivos con formato JPG, PNG o PDF.',
            'evidences.*.mimes' => 'Las evidencias deben ser archivos con formato JPG, PNG o PDF.',
            'evidences.*.max' => 'Cada archivo de evidencia no debe superar los 5 MB.',
            'evidences.*.uploaded' => 'Cada archivo de evidencia no debe superar los 5 MB.',
        ]);

        $orderItemsById = $order->orderItems->keyBy('order_item_id');
        foreach ($request->input('items') as $index => $itemData) {
            $orderItem = $orderItemsById->get($itemData['order_item_id']);
            if ($orderItem && (int) $itemData['quantity'] > (int) $orderItem->quantity) {
                throw ValidationException::withMessages([
                    "items.{$index}.quantity" => 'La cantidad a devolver no puede superar la cantidad comprada.',
                ]);
            }
        }
        
        DB::beginTransaction();
        $storedPaths = [];
        try {
            // 1. Create Ticket
            $ticket = ReturnTicket::create([
                'order_id' => $orderId,
                'tracking_code' => 'RET-' . strtoupper(Str::random(8)),
                'current_status' => 'received',
                'customer_comment' => htmlspecialchars($request->input('customer_notes')), // Prevent XSS
            ]);

            TicketStatusHistory::create([
                'ticket_id'          => $ticket->ticket_id,
                'old_status'         => null,
                'new_status'         => 'received',
                'changed_by_user_id' => null,
                'comment'            => 'Solicitud de devolución registrada en el portal.',
            ]);

            // 2. Add Items
            foreach ($request->input('items') as $itemData) {
                ReturnItem::create([
                    'ticket_id' => $ticket->ticket_id,
                    'order_item_id' => $itemData['order_item_id'],
                    'reason_id' => $itemData['return_reason_id'],
                    'quantity_to_return' => $itemData['quantity'],
                    'condition' => $itemData['condition'],
                ]);
            }

            // 3. Upload Evidences
            if ($request->hasFile('evidences')) {
                /** @var array<UploadedFile> $files */
                $files = $request->file('evidences');
                foreach ($files as $file) {
                    $path = $file->store('evidences', 'local');
                    if (is_string($path)) {
                        $storedPaths[] = $path;

                        Evidence::create([
                            'ticket_id' => $ticket->ticket_id,
                            'file_path' => $path,
                            'file_name' => $file->getClientOriginalName(),
                            'mime_type' => $file->getClientMimeType(),
                            'file_size' => $file->getSize(),
                        ]);
                    }
                }
            }

            DB::commit();

            $request->session()->put('has_active_ticket', true);

            return redirect()->route('returns.success');

        } catch (\Exception $e) {
            DB::rollBack();
            foreach ($storedPaths as $path) {
                Storage::disk('local')->delete($path);
            }
            throw $e;
        }
    }

    public function success(Request $request): Response
    {
        $orderId = $request->session()->get('customer_order_id');
        /** @var ExternalOrderCache|null $order */
        $order = $orderId ? ExternalOrderCache::find($orderId) : null;

        return Inertia::render('Returns/Success', [
            'orderNumber' => $order?->order_number,
        ]);
    }

    public function tracking(Request $request): Response|RedirectResponse
    {
        $orderId = $request->session()->get('customer_order_id');
        /** @var ExternalOrderCache $order */
        $order = ExternalOrderCache::findOrFail($orderId);

        $ticket = ReturnTicket::where('order_id', $orderId)
            ->with([
                'order',
                'returnItems.orderItem',
                'returnItems.reason',
                'evidences',
                'statusHistory' => fn ($q) => $q->orderBy('changed_at', 'desc'),
            ])
            ->latest('created_at')
            ->first();

        if (!$ticket) {
            return redirect()->route('returns.dashboard');
        }

        $withinReturnPeriod = $this->orderService->isWithinReturnPeriod($order, 7);
        $canCreateNewReturn = !$ticket->isActive() && $withinReturnPeriod;
        $request->session()->put('has_active_ticket', $ticket->isActive());

        $ticket->makeHidden('tracking_code');

        return Inertia::render('Returns/Tracking', [
            'ticket'             => $ticket,
            'order'              => $order,
            'canCreateNewReturn' => $canCreateNewReturn,
            'returnPeriodExpired' => !$withinReturnPeriod,
        ]);
    }

    /**
     * Permite al cliente visualizar o descargar una evidencia de su ticket.
     */
    public function showEvidence(Request $request, Evidence $evidence): BinaryFileResponse
    {
        $orderId = $request->session()->get('customer_order_id');
        /** @var ReturnTicket|null $ticket */
        $ticket = $evidence->ticket;

        if (!$ticket || $ticket->order_id !== $orderId) {
            abort(403, 'No tienes autorización para acceder a esta evidencia.');
        }

        if (!Storage::disk('local')->exists($evidence->file_path)) {
            abort(404, 'La evidencia solicitada no existe.');
        }

        $absolutePath = Storage::disk('local')->path($evidence->file_path);

        return response()->file($absolutePath, [
            'Content-Type' => $evidence->mime_type,
            'Content-Disposition' => 'inline; filename="' . $evidence->file_name . '"'
        ]);
    }

    /**
     * Permite al cliente adjuntar evidencias adicionales cuando el ticket está en 'more_information_requested'.
     */
    public function uploadAdditionalEvidence(Request $request, ReturnTicket $ticket): RedirectResponse
    {
        $orderId = $request->session()->get('customer_order_id');

        if ($ticket->order_id !== $orderId) {
            abort(403, 'No tienes autorización para modificar este ticket.');
        }

        if ($ticket->current_status !== 'more_information_requested') {
            return redirect()->route('returns.tracking')
                ->with('error', 'Solo puedes adjuntar información cuando el ticket se encuentra en estado Información Solicitada.');
        }

        $request->validate([
            'evidences' => 'required|array|min:1|max:5',
            'evidences.*' => 'required|file|mimes:jpg,jpeg,png,pdf|max:5120',
            'customer_notes' => 'nullable|string|max:1000',
        ], [
            'evidences.required' => 'Debes adjuntar al menos un archivo de evidencia.',
            'evidences.array' => 'El formato de las evidencias adjuntas no es válido.',
            'evidences.min' => 'Debes adjuntar al menos un archivo de evidencia.',
            'evidences.max' => 'Puedes adjuntar como máximo 5 archivos de evidencia.',
            'evidences.*.required' => 'Debes adjuntar un archivo de evidencia válido.',
            'evidences.*.file' => 'Las evidencias deben ser archivos con formato JPG, PNG o PDF.',
            'evidences.*.mimes' => 'Las evidencias deben ser archivos con formato JPG, PNG o PDF.',
            'evidences.*.max' => 'Cada archivo de evidencia no debe superar los 5 MB.',
            'evidences.*.uploaded' => 'Cada archivo de evidencia no debe superar los 5 MB.',
            'customer_notes.max' => 'El comentario no puede superar los 1000 caracteres.',
        ]);

        DB::beginTransaction();
        $storedPaths = [];
        try {
            // Guardar nuevas evidencias
            /** @var array<UploadedFile> $files */
            $files = $request->file('evidences');
            foreach ($files as $file) {
                $path = $file->store('evidences', 'local');
                if (is_string($path)) {
                    $storedPaths[] = $path;

                    Evidence::create([
                        'ticket_id' => $ticket->ticket_id,
                        'file_path' => $path,
                        'file_name' => $file->getClientOriginalName(),
                        'mime_type' => $file->getClientMimeType(),
                        'file_size' => $file->getSize(),
                    ]);
                }
            }

            // Transicionar estado a under_review
            $oldStatus = $ticket->current_status;
            $ticket->update(['current_status' => 'under_review']);

            $commentText = 'El cliente adjuntó nueva evidencia solicitada.';
            if ($request->filled('customer_notes')) {
                $commentText .= ' Comentario: ' . htmlspecialchars($request->input('customer_notes'));
            }

            TicketStatusHistory::create([
                'ticket_id'          => $ticket->ticket_id,
                'old_status'         => $oldStatus,
                'new_status'         => 'under_review',
                'changed_by_user_id' => null,
                'comment'            => $commentText,
            ]);

            DB::commit();

            return redirect()->route('returns.tracking')
                ->with('success', 'Información y evidencias adicionales enviadas correctamente. Tu caso ha retornado a revisión.');

        } catch (\Exception $e) {
            DB::rollBack();
            foreach ($storedPaths as $path) {
                Storage::disk('local')->delete($path);
            }
            throw $e;
        }
    }
}
