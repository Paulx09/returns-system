import React, { useState } from 'react';
import { useForm, Head, Link } from '@inertiajs/react';
import PortalHeader from '@/Components/PortalHeader';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_FILES_COUNT = 5;
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf'];
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];

function isValidEvidenceType(file) {
    const name = String(file?.name ?? '').toLowerCase();
    const ext = name.includes('.') ? name.split('.').pop() : '';
    const hasValidExt = ALLOWED_EXTENSIONS.includes(ext);
    const hasValidMime = !file?.type || ALLOWED_MIME_TYPES.includes(file.type);
    return hasValidExt && hasValidMime;
}

function isValidEvidenceSize(file) {
    return typeof file?.size === 'number' ? file.size <= MAX_FILE_SIZE_BYTES : true;
}

export default function Dashboard({ order, reasons }) {
    const { data, setData, post, processing, errors } = useForm({
        items: [], // { order_item_id, return_reason_id, quantity, condition }
        customer_notes: '',
        evidences: [],
    });

    const [selectedItems, setSelectedItems] = useState({});

    const handleItemToggle = (item) => {
        const isSelected = !!selectedItems[item.order_item_id];
        
        if (isSelected) {
            const newSelected = { ...selectedItems };
            delete newSelected[item.order_item_id];
            setSelectedItems(newSelected);
            
            setData('items', data.items.filter(i => i.order_item_id !== item.order_item_id));
        } else {
            setSelectedItems({
                ...selectedItems,
                [item.order_item_id]: true
            });
            
            setData('items', [
                ...data.items, 
                {
                    order_item_id: item.order_item_id,
                    return_reason_id: '',
                    quantity: 1,
                    condition: 'sealed' // default
                }
            ]);
        }
    };

    const updateItemData = (order_item_id, field, value) => {
        setData('items', data.items.map(i => {
            if (i.order_item_id === order_item_id) {
                return { ...i, [field]: value };
            }
            return i;
        }));
    };

    const handleEvidenceChange = (e) => {
        const files = Array.from(e.target.files ?? []);
        setData('evidences', files);
    };

    const removeEvidence = (indexToRemove) => {
        setData('evidences', data.evidences.filter((_, idx) => idx !== indexToRemove));
    };

    const hasTooManyFiles = data.evidences.length > MAX_FILES_COUNT;
    const hasOversizedFile = data.evidences.some(file => !isValidEvidenceSize(file));
    const hasInvalidTypeFile = data.evidences.some(file => !isValidEvidenceType(file));

    const clientEvidenceErrors = [
        hasTooManyFiles ? 'Puedes adjuntar como máximo 5 archivos de evidencia.' : null,
        hasOversizedFile ? 'Cada archivo de evidencia no debe superar los 5 MB.' : null,
        hasInvalidTypeFile ? 'Las evidencias deben ser archivos con formato JPG, PNG o PDF.' : null,
    ].filter(Boolean);

    const submit = (e) => {
        e.preventDefault();
        if (!canSubmit) {
            return;
        }
        post(route('returns.tickets.store'), { replace: true });
    };

    const canSubmit = data.items.length > 0
        && data.items.every(item => item.return_reason_id && item.quantity > 0)
        && data.evidences.length > 0
        && !hasTooManyFiles
        && !hasOversizedFile
        && !hasInvalidTypeFile;

    return (
        <div className="min-h-dvh bg-gray-50 flex flex-col">
            <Head title="Portal de Devoluciones - TL" />

            <PortalHeader
                actions={
                    <Link
                        href={route('returns.logout')}
                        method="post"
                        as="button"
                        className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-bold rounded-md text-[#002E6E] bg-[#fcdc04] hover:bg-red-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-600 transition-colors duration-200"
                    >
                        Cerrar Sesión
                    </Link>
                }
            />

            <main className="flex-grow py-8 sm:py-10">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="bg-white shadow overflow-hidden sm:rounded-lg border-t-4 border-t-[#fcdc04] border-b-4 border-b-[#048c4c] mb-6">
                        <div className="px-4 py-5 sm:px-6 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                            <div>
                                <h1 className="text-lg leading-6 font-bold text-gray-900">Pedido #{order.order_number}</h1>
                                <p className="mt-1 max-w-2xl text-sm text-gray-500">
                                    Fecha de compra: {new Date(order.order_date).toLocaleDateString()}
                                </p>
                            </div>
                            <div className="self-start sm:self-auto bg-[#fcdc04] text-[#002E6E] px-4 py-1 rounded-full font-bold text-sm shadow-sm">
                                Elegible para Devolución
                            </div>
                        </div>
                    </div>

                    {/* Aviso de política de devoluciones */}
                    <div
                        role="note"
                        className="mb-8 flex items-start sm:items-center gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-amber-800 shadow-sm"
                    >
                        <span
                            aria-hidden="true"
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-extrabold text-white mt-0.5 sm:mt-0"
                        >
                            !
                        </span>
                        <p className="text-sm font-medium leading-snug text-left">
                            <strong className="font-bold">Importante:</strong> Solo puedes registrar solicitudes de cambio o devolución dentro de los 7 días calendario posteriores a la recepción del pedido. Asegúrate de conservar empaques, etiquetas originales y comprobante de compra.
                        </p>
                    </div>

                    <form onSubmit={submit} className="space-y-8" encType="multipart/form-data" noValidate>
                        <div className="bg-white shadow overflow-hidden sm:rounded-lg border-t-4 border-t-[#048c4c]">
                            <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
                                <h2 className="text-lg leading-6 font-bold text-gray-900">1. Selecciona los productos</h2>
                                <p className="mt-1 text-sm text-gray-500">Marca los productos que deseas devolver o reportar por garantía.</p>
                            </div>
                            
                            <ul className="divide-y divide-gray-200">
                                {order.order_items.map((item, index) => {
                                    const isSelected = !!selectedItems[item.order_item_id];
                                    const itemData = data.items.find(i => i.order_item_id === item.order_item_id);

                                    return (
                                        <li key={item.order_item_id} className="p-4 sm:px-6">
                                            <div className="flex items-center mb-4">
                                                <input
                                                    id={`item-${item.order_item_id}`}
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() => handleItemToggle(item)}
                                                    className="h-5 w-5 text-[#048c4c] focus:ring-[#048c4c] border-gray-300 rounded"
                                                />
                                                <label htmlFor={`item-${item.order_item_id}`} className="ml-3 flex flex-col cursor-pointer">
                                                    <span className="text-sm font-bold text-gray-900">{item.product_name}</span>
                                                    <span className="text-xs text-gray-500">Cod: {item.product_code} | Precio: S/ {item.unit_price} | Cantidad comprada: {item.quantity}</span>
                                                </label>
                                            </div>

                                            {isSelected && itemData && (
                                                <div className="ml-0 sm:ml-8 mt-4 grid grid-cols-1 gap-y-4 gap-x-4 sm:grid-cols-6 bg-gray-50 p-4 rounded-md border border-gray-100">
                                                    <div className="sm:col-span-2">
                                                        <label htmlFor={`quantity-${item.order_item_id}`} className="block text-xs font-semibold text-gray-700">Cantidad a devolver</label>
                                                        <input
                                                            id={`quantity-${item.order_item_id}`}
                                                            type="number"
                                                            min="1"
                                                            max={item.quantity}
                                                            value={itemData.quantity}
                                                            onChange={(e) => updateItemData(item.order_item_id, 'quantity', parseInt(e.target.value) || '')}
                                                            aria-invalid={errors[`items.${index}.quantity`] ? 'true' : 'false'}
                                                            aria-describedby={errors[`items.${index}.quantity`] ? `error-quantity-${item.order_item_id}` : undefined}
                                                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-[#048c4c] focus:border-[#048c4c] sm:text-sm"
                                                        />
                                                    </div>

                                                    <div className="sm:col-span-2">
                                                        <label htmlFor={`reason-${item.order_item_id}`} className="block text-xs font-semibold text-gray-700">Motivo</label>
                                                        <select
                                                            id={`reason-${item.order_item_id}`}
                                                            value={itemData.return_reason_id}
                                                            onChange={(e) => updateItemData(item.order_item_id, 'return_reason_id', e.target.value)}
                                                            aria-invalid={errors[`items.${index}.return_reason_id`] ? 'true' : 'false'}
                                                            aria-describedby={errors[`items.${index}.return_reason_id`] ? `error-reason-${item.order_item_id}` : undefined}
                                                            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-[#048c4c] focus:border-[#048c4c] sm:text-sm rounded-md"
                                                            required
                                                        >
                                                            <option value="">Seleccione...</option>
                                                            {reasons.map(reason => (
                                                                <option key={reason.reason_id} value={reason.reason_id}>{reason.description}</option>
                                                            ))}
                                                        </select>
                                                    </div>

                                                    <div className="sm:col-span-2">
                                                        <label htmlFor={`condition-${item.order_item_id}`} className="block text-xs font-semibold text-gray-700">Estado del producto</label>
                                                        <select
                                                            id={`condition-${item.order_item_id}`}
                                                            value={itemData.condition}
                                                            onChange={(e) => updateItemData(item.order_item_id, 'condition', e.target.value)}
                                                            aria-invalid={errors[`items.${index}.condition`] ? 'true' : 'false'}
                                                            aria-describedby={errors[`items.${index}.condition`] ? `error-condition-${item.order_item_id}` : undefined}
                                                            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-[#048c4c] focus:border-[#048c4c] sm:text-sm rounded-md"
                                                        >
                                                            <option value="sealed">Sellado / Intacto</option>
                                                            <option value="opened">Abierto / Usado</option>
                                                            <option value="damaged">Dañado de fábrica</option>
                                                        </select>
                                                    </div>
                                                </div>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                            {errors.items && (
                                <p id="error-items" role="alert" aria-live="polite" className="p-4 text-sm text-red-600 font-medium">
                                    {errors.items}
                                </p>
                            )}
                        </div>

                        {data.items.length > 0 && (
                            <>
                                <div className="bg-white shadow overflow-hidden sm:rounded-lg border-t-4 border-t-[#048c4c] px-4 py-5 sm:px-6">
                                    <h2 className="text-lg leading-6 font-bold text-gray-900 mb-4">2. Detalles adicionales y Evidencia</h2>
                                    
                                    <div className="space-y-6">
                                        <div>
                                            <label htmlFor="customer_notes" className="block text-sm font-semibold text-gray-700">Comentarios (Opcional)</label>
                                            <p id="customer_notes_help" className="text-xs text-gray-500 mb-2">Cuéntanos más detalles sobre el problema.</p>
                                            <textarea
                                                id="customer_notes"
                                                rows={3}
                                                aria-describedby="customer_notes_help"
                                                className="shadow-sm focus:ring-[#048c4c] focus:border-[#048c4c] block w-full sm:text-sm border-gray-300 rounded-md"
                                                value={data.customer_notes}
                                                onChange={e => setData('customer_notes', e.target.value)}
                                            />
                                        </div>

                                        <div>
                                            <label htmlFor="evidences" className="block text-sm font-semibold text-gray-700">Fotos o Documentos de Evidencia</label>
                                            <p id="evidences_help" className="text-xs text-gray-500 mb-2">Sube imágenes del producto dañado o comprobantes. (Max 5MB por archivo, JPG/PNG/PDF)</p>
                                            
                                            <input
                                                id="evidences"
                                                type="file"
                                                multiple
                                                accept=".jpg,.jpeg,.png,.pdf"
                                                onChange={handleEvidenceChange}
                                                aria-invalid={clientEvidenceErrors.length > 0 || errors.evidences || Object.keys(errors).some(k => k.startsWith('evidences.')) ? 'true' : 'false'}
                                                aria-describedby={`evidences_help ${errors.evidences || clientEvidenceErrors.length > 0 ? 'error-evidences' : ''}`}
                                                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-[#048c4c] file:text-white hover:file:bg-[#03733e]"
                                            />

                                            {data.evidences.length > 0 && (
                                                <ul className="mt-3 space-y-2" aria-label="Lista de evidencias adjuntas">
                                                    {data.evidences.map((file, idx) => {
                                                        const validSize = isValidEvidenceSize(file);
                                                        const validType = isValidEvidenceType(file);
                                                        const isFileInvalid = !validSize || !validType;
                                                        return (
                                                            <li
                                                                key={idx}
                                                                className={`flex items-center justify-between border p-2 rounded text-xs ${
                                                                    isFileInvalid
                                                                        ? 'bg-red-50 border-red-300 text-red-800'
                                                                        : 'bg-gray-50 border-gray-200 text-gray-700'
                                                                }`}
                                                            >
                                                                <div className="flex flex-col min-w-0 pr-2">
                                                                    <span className="truncate max-w-xs font-medium">{file.name}</span>
                                                                    {!validSize && (
                                                                        <span className="text-[11px] text-red-700 font-semibold">
                                                                            Excede el límite de 5 MB
                                                                        </span>
                                                                    )}
                                                                    {!validType && (
                                                                        <span className="text-[11px] text-red-700 font-semibold">
                                                                            Formato no permitido (solo JPG, PNG o PDF)
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removeEvidence(idx)}
                                                                    aria-label="Eliminar evidencia adjunta"
                                                                    className="text-red-500 hover:text-red-700 p-1 focus:outline-none focus:ring-2 focus:ring-red-500 rounded"
                                                                >
                                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                                                    </svg>
                                                                </button>
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            )}

                                            {clientEvidenceErrors.map((msg, idx) => (
                                                <p key={`client-ev-err-${idx}`} id={idx === 0 ? 'error-evidences' : undefined} role="alert" aria-live="polite" className="mt-2 text-sm text-red-600 font-medium">
                                                    {msg}
                                                </p>
                                            ))}

                                            {errors.evidences && (
                                                <p id="error-evidences" role="alert" aria-live="polite" className="mt-2 text-sm text-red-600 font-medium">
                                                    {errors.evidences}
                                                </p>
                                            )}
                                            {Object.keys(errors).map(key => {
                                                if (key.startsWith('evidences.')) {
                                                    return (
                                                        <p key={key} id={`error-${key}`} role="alert" aria-live="polite" className="mt-1 text-sm text-red-600 font-medium">
                                                            {errors[key]}
                                                        </p>
                                                    );
                                                }
                                                return null;
                                            })}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex justify-end">
                                    <button
                                        type="submit"
                                        disabled={processing || !canSubmit}
                                        className="inline-flex justify-center py-3 px-8 border border-transparent shadow-sm text-base font-bold rounded-md text-[#002E6E] bg-[#fcdc04] hover:bg-[#048c4c] hover:text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#048c4c] disabled:opacity-50 transition-colors duration-200"
                                    >
                                        {processing ? 'Enviando...' : 'Enviar Solicitud'}
                                    </button>
                                </div>
                            </>
                        )}
                    </form>
                </div>
            </main>
        </div>
    );
}
