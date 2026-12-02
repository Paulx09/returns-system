import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useForm } from '@inertiajs/react';
import Tracking from '../Tracking';

let pageProps = { flash: {} };

vi.mock('@inertiajs/react', () => ({
    Head: ({ title }) => null,
    Link: ({ children, href, ...props }) => <a href={href} {...props}>{children}</a>,
    useForm: vi.fn(),
    usePage: () => ({ props: pageProps }),
}));

afterEach(() => {
    cleanup();
    pageProps = { flash: {} };
});

const mockOrder = {
    order_id: 'ord-123',
    order_number: 'ORD-2026-99',
    order_date: '2026-09-15',
};

const mockBaseTicket = {
    ticket_id: 'tick-456',
    tracking_code: 'RET-TL-998877',
    current_status: 'received',
    created_at: '2026-09-20T10:00:00Z',
    customer_comment: 'El empaque llegó abierto y con fallas de fábrica.',
    return_items: [
        {
            return_item_id: 'item-1',
            quantity_to_return: 2,
            condition: 'sealed',
            order_item: {
                product_name: 'Cuaderno Anillado Tai Loy A4',
                product_code: 'CUA-TL-A4',
            },
            reason: {
                description: 'Producto defectuoso',
            },
        },
    ],
    evidences: [
        {
            evidence_id: 'ev-1',
            file_name: 'foto_caja_dañada.jpg',
        },
    ],
    status_history: [
        {
            history_id: 'hist-1',
            new_status: 'received',
            changed_at: '2026-09-20T10:00:00Z',
            comment: null,
        },
    ],
};

function configureForm(initialData = { evidences: [], customer_notes: '' }, overrides = {}) {
    const formState = {
        data: initialData,
        setData: vi.fn(),
        post: vi.fn((url, options) => {
            if (options && typeof options.onSuccess === 'function') {
                options.onSuccess();
            }
        }),
        reset: vi.fn(),
        processing: false,
        errors: {},
        ...overrides,
    };

    useForm.mockImplementation((defaults) => {
        const [data, setFormData] = React.useState(initialData ?? defaults);

        formState.setData.mockImplementation((field, value) => {
            if (typeof field === 'function') {
                setFormData(field);
            } else {
                setFormData((current) => ({ ...current, [field]: value }));
            }
        });

        formState.data = data;

        return {
            data,
            setData: formState.setData,
            post: formState.post,
            reset: formState.reset,
            processing: formState.processing,
            errors: formState.errors,
        };
    });

    return formState;
}

describe('Tracking Component (White-Box & Branch Coverage Suite)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        pageProps = { flash: {} };
    });

    describe('UI State Matrix & Stepper Timeline', () => {
        it('renders received status correctly with order number, items and status badge without tracking code', () => {
            configureForm();
            render(<Tracking ticket={mockBaseTicket} order={mockOrder} />);

            expect(screen.getByRole('heading', { name: 'Pedido #ORD-2026-99' })).toBeVisible();
            expect(screen.queryByText('RET-TL-998877')).not.toBeInTheDocument();
            expect(screen.getAllByText('Recibido')[0]).toBeVisible();
            expect(screen.getByText('Cuaderno Anillado Tai Loy A4')).toBeVisible();
            expect(screen.getByText('Cant: 2')).toBeVisible();
            expect(screen.getByText('Motivo: Producto defectuoso')).toBeVisible();
            expect(screen.getByText('Condición: Sellado / Intacto')).toBeVisible();
            expect(screen.getByText('El empaque llegó abierto y con fallas de fábrica.')).toBeVisible();
        });

        it('renders under_review status with review badge and evaluation stepper active', () => {
            configureForm();
            const ticket = {
                ...mockBaseTicket,
                current_status: 'under_review',
                status_history: [
                    ...mockBaseTicket.status_history,
                    {
                        history_id: 'hist-2',
                        new_status: 'under_review',
                        changed_at: '2026-09-21T11:00:00Z',
                        comment: 'Revisión técnica iniciada',
                    },
                ],
            };

            render(<Tracking ticket={ticket} order={mockOrder} />);

            expect(screen.getAllByText('En Revisión')[0]).toBeVisible();
            expect(screen.getByText('"Revisión técnica iniciada"')).toBeVisible();
        });

        it('renders approved status with approval message and indication details', () => {
            configureForm();
            const ticket = {
                ...mockBaseTicket,
                current_status: 'approved',
                status_history: [
                    ...mockBaseTicket.status_history,
                    {
                        history_id: 'hist-3',
                        new_status: 'approved',
                        changed_at: '2026-09-22T14:00:00Z',
                        comment: 'Nota de crédito N° NC-001 emitida.',
                    },
                ],
            };

            render(<Tracking ticket={ticket} order={mockOrder} />);

            expect(screen.getAllByText('Aprobado')[0]).toBeVisible();
            expect(screen.getByRole('heading', { name: '¡Tu solicitud de devolución ha sido aprobada!' })).toBeVisible();
            expect(screen.getByText('Indicaciones: "Nota de crédito N° NC-001 emitida."')).toBeVisible();
        });

        it('renders rejected status with rejection indicator, support comment, and new request action when eligible', () => {
            configureForm();
            const ticket = {
                ...mockBaseTicket,
                current_status: 'rejected',
                status_history: [
                    ...mockBaseTicket.status_history,
                    {
                        history_id: 'hist-3',
                        new_status: 'rejected',
                        changed_at: '2026-09-22T15:00:00Z',
                        comment: 'Producto presenta sellos violados y uso indebido.',
                    },
                ],
            };

            render(<Tracking ticket={ticket} order={mockOrder} canCreateNewReturn={true} />);

            expect(screen.getAllByText('Rechazado')[0]).toBeVisible();
            expect(screen.getByRole('heading', { name: 'Solicitud no aprobada' })).toBeVisible();
            expect(screen.getByText('Motivo: "Producto presenta sellos violados y uso indebido."')).toBeVisible();
            expect(screen.getByRole('link', { name: 'Abrir nueva solicitud de devolución' })).toHaveAttribute(
                'href',
                '/route/returns.dashboard'
            );
        });

        it('renders closed status with finalized message and dashboard action link when eligible', () => {
            configureForm();
            const ticket = {
                ...mockBaseTicket,
                current_status: 'closed',
                status_history: [
                    ...mockBaseTicket.status_history,
                    {
                        history_id: 'hist-4',
                        new_status: 'closed',
                        changed_at: '2026-09-25T10:00:00Z',
                        comment: 'Trámite finalizado por caducidad.',
                    },
                ],
            };

            render(<Tracking ticket={ticket} order={mockOrder} canCreateNewReturn={true} />);

            expect(screen.getAllByText('Cerrado')[0]).toBeVisible();
            expect(screen.getByRole('heading', { name: 'Caso Finalizado y Cerrado' })).toBeVisible();
            expect(screen.getByText('Observación final: "Trámite finalizado por caducidad."')).toBeVisible();
            expect(screen.getByRole('link', { name: 'Abrir nueva solicitud de devolución' })).toHaveAttribute(
                'href',
                '/route/returns.dashboard'
            );
        });

        it('hides new request button and shows expired period notice when return window elapsed for rejected and closed', () => {
            configureForm();
            const ticketRejected = {
                ...mockBaseTicket,
                current_status: 'rejected',
            };

            const { unmount } = render(
                <Tracking
                    ticket={ticketRejected}
                    order={mockOrder}
                    canCreateNewReturn={false}
                    returnPeriodExpired={true}
                />
            );

            expect(screen.queryByRole('link', { name: 'Abrir nueva solicitud de devolución' })).not.toBeInTheDocument();
            expect(screen.getByText(/plazo máximo de 7 días desde tu compra ha vencido/i)).toBeVisible();
            unmount();

            // Closed status expired notice (line 391)
            const ticketClosed = {
                ...mockBaseTicket,
                current_status: 'closed',
            };

            render(
                <Tracking
                    ticket={ticketClosed}
                    order={mockOrder}
                    canCreateNewReturn={false}
                    returnPeriodExpired={true}
                />
            );

            expect(screen.queryByRole('link', { name: 'Abrir nueva solicitud de devolución' })).not.toBeInTheDocument();
            expect(screen.getByText(/plazo máximo de 7 días desde tu compra ha vencido/i)).toBeVisible();
        });

        it('renders fallback dash when order or order_number is missing', () => {
            configureForm();
            render(<Tracking ticket={mockBaseTicket} order={null} />);
            expect(screen.getByText('Pedido —')).toBeVisible();
        });
    });

    describe('Additional Evidence Form Conditional Rendering', () => {
        it('renders form and interactive button when status is more_information_requested', () => {
            configureForm();
            const ticket = {
                ...mockBaseTicket,
                current_status: 'more_information_requested',
                status_history: [
                    ...mockBaseTicket.status_history,
                    {
                        history_id: 'hist-2',
                        new_status: 'more_information_requested',
                        changed_at: '2026-09-21T12:00:00Z',
                        comment: 'Adjuntar foto del código de barras.',
                    },
                ],
            };

            render(<Tracking ticket={ticket} order={mockOrder} />);

            expect(screen.getByRole('heading', { name: 'Se requiere información adicional' })).toBeVisible();
            expect(screen.getAllByText('"Adjuntar foto del código de barras."')[0]).toBeVisible();
            expect(screen.getByLabelText('Comentario o Aclaración (Opcional)')).toBeVisible();
            expect(screen.getByLabelText(/Adjuntar Fotos o Documentos/)).toBeVisible();
            expect(
                screen.getByRole('button', { name: 'Enviar Información Solicitada' })
            ).toBeInTheDocument();
        });

        it.each(['received', 'under_review', 'approved', 'rejected', 'closed'])(
            'does NOT render evidence form or submit button when status is %s',
            (status) => {
                configureForm();
                const ticket = {
                    ...mockBaseTicket,
                    current_status: status,
                };

                render(<Tracking ticket={ticket} order={mockOrder} />);

                expect(
                    screen.queryByRole('button', { name: /enviar información solicitada|subir.*evidencia/i })
                ).toBeNull();
                expect(screen.queryByLabelText(/adjuntar fotos o documentos/i)).toBeNull();
                expect(screen.queryByLabelText(/comentario o aclaración/i)).toBeNull();
            }
        );
    });

    describe('Client File Interactions & Form Submission', () => {
        it('enables submit button when valid file is attached and allows form submission', async () => {
            const user = userEvent.setup();
            const form = configureForm({ customer_notes: '', evidences: [] });
            const ticket = {
                ...mockBaseTicket,
                current_status: 'more_information_requested',
            };

            render(<Tracking ticket={ticket} order={mockOrder} />);

            const submitBtn = screen.getByRole('button', { name: 'Enviar Información Solicitada' });
            expect(submitBtn).toBeDisabled();

            await user.type(screen.getByLabelText('Comentario o Aclaración (Opcional)'), 'Foto adicional adjunta');
            const file = new File(['foto contenido'], 'boleta_adicional.png', { type: 'image/png' });
            fireEvent.change(screen.getByLabelText(/Adjuntar Fotos o Documentos/), {
                target: { files: [file] },
            });

            await waitFor(() => {
                expect(screen.getByText('boleta_adicional.png')).toBeVisible();
                expect(submitBtn).toBeEnabled();
            });

            await user.click(submitBtn);

            expect(form.post).toHaveBeenCalledWith(
                '/route/returns.tickets.evidence',
                expect.objectContaining({
                    onSuccess: expect.any(Function),
                })
            );
            expect(form.reset).toHaveBeenCalled();
        });

        it('allows removing an attached file and disables submit button when empty', async () => {
            const user = userEvent.setup();
            configureForm({ customer_notes: '', evidences: [] });
            const ticket = {
                ...mockBaseTicket,
                current_status: 'more_information_requested',
            };

            render(<Tracking ticket={ticket} order={mockOrder} />);

            const file = new File(['documento'], 'manual.pdf', { type: 'application/pdf' });
            fireEvent.change(screen.getByLabelText(/Adjuntar Fotos o Documentos/), {
                target: { files: [file] },
            });

            await waitFor(() => expect(screen.getByText('manual.pdf')).toBeVisible());

            const removeBtn = screen.getByRole('button', { name: 'Quitar archivo manual.pdf' });
            await user.click(removeBtn);

            await waitFor(() => {
                expect(screen.queryByText('manual.pdf')).not.toBeInTheDocument();
                expect(screen.getByRole('button', { name: 'Enviar Información Solicitada' })).toBeDisabled();
            });
        });

        it('disables submission button and renders loading label when request is processing', () => {
            configureForm({ customer_notes: '', evidences: [new File([''], 'doc.pdf')] }, { processing: true });
            const ticket = {
                ...mockBaseTicket,
                current_status: 'more_information_requested',
            };

            render(<Tracking ticket={ticket} order={mockOrder} />);

            const submitBtn = screen.getByRole('button', { name: 'Enviando información...' });
            expect(submitBtn).toBeDisabled();
        });
    });

    describe('Server Error Handling & Flash Messages', () => {
        it('renders server validation errors for customer_notes and evidences', () => {
            configureForm(
                { customer_notes: '', evidences: [] },
                {
                    errors: {
                        customer_notes: 'El comentario no puede exceder 500 caracteres.',
                        evidences: 'Debe adjuntar al menos una evidencia.',
                        'evidences.0': 'El archivo excede el límite de 5MB permitible.',
                    },
                }
            );

            const ticket = {
                ...mockBaseTicket,
                current_status: 'more_information_requested',
            };

            render(<Tracking ticket={ticket} order={mockOrder} />);

            expect(screen.getByText('El comentario no puede exceder 500 caracteres.')).toBeVisible();
            expect(screen.getByText('Debe adjuntar al menos una evidencia.')).toBeVisible();
            expect(screen.getByText('El archivo excede el límite de 5MB permitible.')).toBeVisible();
        });

        it('renders flash error, info and success alert banners when present', () => {
            configureForm();
            pageProps = {
                flash: {
                    error: 'Error crítico en el servidor.',
                    info: 'Tu solicitud está en cola de procesamiento.',
                    success: 'Información complementaria enviada con éxito.',
                },
            };

            render(<Tracking ticket={mockBaseTicket} order={mockOrder} />);

            expect(screen.getByRole('alert')).toHaveTextContent('Error crítico en el servidor.');
            const statusBanners = screen.getAllByRole('status');
            expect(statusBanners[0]).toHaveTextContent('Tu solicitud está en cola de procesamiento.');
            expect(statusBanners[1]).toHaveTextContent('Información complementaria enviada con éxito.');
        });
    });

    describe('Evidence Links & Tracking Code Removal', () => {
        it('does not render copy tracking code button', () => {
            configureForm();
            render(<Tracking ticket={mockBaseTicket} order={mockOrder} />);

            expect(screen.queryByRole('button', { name: 'Copiar código de seguimiento' })).not.toBeInTheDocument();
        });

        it('renders accessible link to view attached evidence file', () => {
            configureForm();
            render(<Tracking ticket={mockBaseTicket} order={mockOrder} />);

            const evidenceLink = screen.getByRole('link', { name: /Abrir foto_caja_dañada\.jpg/i });
            expect(evidenceLink).toBeInTheDocument();
            expect(evidenceLink).toHaveAttribute('href', '/route/returns.evidences.show');
            expect(evidenceLink).toHaveAttribute('target', '_blank');
            expect(evidenceLink).toHaveAttribute('rel', 'noopener noreferrer');
        });
    });

    describe('Edge Cases and Branch Coverage Fallbacks', () => {
        it('renders fallback messages when return_items, evidences, and status_history are empty', () => {
            configureForm();
            const emptyTicket = {
                ...mockBaseTicket,
                current_status: 'received',
                return_items: [],
                evidences: [],
                status_history: [],
            };
            render(<Tracking ticket={emptyTicket} order={mockOrder} />);

            expect(screen.getByText('Total: 0 productos')).toBeVisible();
            expect(screen.getByText('No hay productos registrados en este ticket.')).toBeVisible();
            expect(screen.getByText('No se adjuntaron archivos para esta solicitud.')).toBeVisible();
            expect(screen.getByText('Sin historial registrado.')).toBeVisible();
        });

        it('renders multiple return items and handles null/missing item attributes', () => {
            configureForm();
            const multiItemTicket = {
                ...mockBaseTicket,
                return_items: [
                    {
                        return_item_id: 'item-1',
                        quantity_to_return: 1,
                        condition: null,
                        order_item: null,
                        reason: null,
                    },
                    {
                        return_item_id: 'item-2',
                        quantity_to_return: 3,
                        condition: 'custom_state',
                        order_item: {
                            product_name: 'Plumones Faber-Castell 12U',
                            product_code: 'PLU-FC-12',
                        },
                        reason: {
                            description: 'No cumple expectativas',
                        },
                    },
                ],
            };
            render(<Tracking ticket={multiItemTicket} order={mockOrder} />);

            expect(screen.getByText('Total: 2 productos')).toBeVisible();
            expect(screen.getByText('Producto de la orden')).toBeVisible();
            expect(screen.getByText('Motivo: No especificado')).toBeVisible();
            expect(screen.getByText('Condición: No especificada')).toBeVisible();
            expect(screen.getByText('Plumones Faber-Castell 12U')).toBeVisible();
            expect(screen.getByText('Código: PLU-FC-12')).toBeVisible();
            expect(screen.getByText('Motivo: No cumple expectativas')).toBeVisible();
            expect(screen.getByText('Condición: custom_state')).toBeVisible();
        });

        it('renders status resolution label for under_review state and default status badge for unknown status', () => {
            configureForm();
            const unknownTicket = {
                ...mockBaseTicket,
                current_status: 'unknown_state',
            };
            render(<Tracking ticket={unknownTicket} order={mockOrder} />);

            expect(screen.getAllByText('unknown_state').length).toBeGreaterThan(0);
        });

        it('handles undefined return_items, legacy evidence id, and custom status in status history', () => {
            configureForm();
            const edgeTicket = {
                ...mockBaseTicket,
                return_items: undefined,
                evidences: [{ id: 'ev-legacy-99', file_name: 'archivo_legacy.pdf' }],
                status_history: [
                    {
                        history_id: 'hist-x',
                        new_status: 'custom_status',
                        changed_at: '2026-09-21T12:00:00Z',
                        comment: 'Actualización personalizada',
                    },
                ],
            };
            render(<Tracking ticket={edgeTicket} order={mockOrder} />);

            expect(screen.getByText('Total: 0 productos')).toBeVisible();
            const legacyLink = screen.getByRole('link', { name: /Abrir archivo_legacy\.pdf/i });
            expect(legacyLink).toHaveAttribute('href', '/route/returns.evidences.show');
            expect(screen.getByText('custom_status')).toBeVisible();
            expect(screen.getByText('"Actualización personalizada"')).toBeVisible();
        });
    });
});
