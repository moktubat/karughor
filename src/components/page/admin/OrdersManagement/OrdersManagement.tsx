'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    FaEye, FaPhone, FaMapMarkerAlt, FaEnvelope, FaShoppingCart, FaArrowRight, FaStickyNote,
} from 'react-icons/fa';
import api from '@/lib/api';
import { useToast } from '@/providers/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import {
    Button, IconButton, Card, PageHeader, FilterTabs, SearchInput, Pagination, Modal,
    OrderStatusBadge, Table, Th, Td, trClasses, TableSkeletonRows, EmptyState, ErrorState, Skeleton,
} from '@/components/ui';

// ─── constants ────────────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
    { value: 'all', label: 'All Orders' },
    { value: 'new', label: 'New' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'shipped', label: 'Shipped' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' },
];

// HIGH-05: the server sends allowedTransitions with every order; the buttons
// follow it. Fallback for an older backend: a copy of the backend's
// ORDER_TRANSITIONS (karughor-backend/src/models/Order.model.ts).
const FALLBACK_TRANSITIONS: Record<string, string[]> = {
    new: ['confirmed', 'cancelled'],
    confirmed: ['shipped', 'cancelled'],
    shipped: ['delivered', 'returned'],
    delivered: ['returned'],
    cancelled: [],
    returned: [],
};
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type StatusAction = { status: string; restock?: boolean; label: string };
type LifecycleFields = { status: string; allowedTransitions?: string[]; stockRestored?: boolean };

function statusActions(order: LifecycleFields): StatusAction[] {
    const allowed: string[] = Array.isArray(order.allowedTransitions)
        ? order.allowedTransitions
        : FALLBACK_TRANSITIONS[order.status] ?? [];
    return allowed.flatMap((s): StatusAction[] =>
        // LOW-14 / D-3: for a return the admin decides whether the items go back to stock.
        s === 'returned'
            ? [
                { status: s, restock: true, label: 'Returned (restock items)' },
                { status: s, restock: false, label: 'Returned (no restock)' },
            ]
            : [{ status: s, label: capitalise(s) }],
    );
}

const canRestock = (order: LifecycleFields) => order.status === 'returned' && order.stockRestored === false;

const NEXT_STATUS: Record<string, string> = {
    new: 'confirmed',
    confirmed: 'shipped',
    shipped: 'delivered',
};

type DatedOrder = { orderDate?: string; createdAt?: string };
const formatDate = (order: DatedOrder) => new Date((order.orderDate || order.createdAt) as string).toLocaleDateString('en-GB');

// ─── component ────────────────────────────────────────────────────────────────

const OrdersManagement = () => {
    const queryClient = useQueryClient();

    const [selectedStatus, setSelectedStatus] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [selectedOrder, setSelectedOrder] = useState<any>(null);
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
    const { showSuccess, showError } = useToast();

    // ── paginated orders ──────────────────────────────────────────────────────
    const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
        queryKey: ['admin-orders', selectedStatus, searchQuery, page],
        queryFn: async () => {
            const params: Record<string, string> = {
                page: String(page),
                limit: '20',
            };
            if (selectedStatus !== 'all') params.status = selectedStatus;
            if (searchQuery) params.search = searchQuery;

            const res = await api.get('/orders/admin/all', { params });
            return res.data.data;
        },
    });

    const orders: any[] = data?.orders || [];
    const pagination = data?.pagination;
    const totalPages = pagination?.pages || 1;

    // ── all orders (for status-tab counts) ───────────────────────────────────
    const { data: allOrders } = useQuery({
        queryKey: ['admin-orders-counts'],
        queryFn: async () => {
            const res = await api.get('/orders/admin/all', {
                params: { limit: '1000' },
            });
            return res.data.data.orders as any[];
        },
        staleTime: 30_000,
    });

    const countByStatus = (status: string) =>
        status === 'all'
            ? (allOrders?.length ?? 0)
            : (allOrders?.filter((o: any) => o.status === status).length ?? 0);

    // ── status mutation ───────────────────────────────────────────────────────
    const { mutate: updateStatus } = useMutation({
        mutationFn: async ({ orderId, status, restock }: { orderId: string; status: string; restock?: boolean }) => {
            setUpdatingId(orderId);
            setUpdatingStatus(restock === undefined ? status : `${status}:${restock}`);
            return api.patch(`/orders/${orderId}/status`, restock === undefined ? { status } : { status, restock });
        },

        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
            queryClient.invalidateQueries({ queryKey: ['admin-orders-counts'] });
            queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });

            setSelectedOrder(null);

            showSuccess(`Order moved to ${capitalise(variables.status)}`);
        },

        onError: (err) => {
            showError(getApiErrorMessage(err, 'Failed to update order status'));
        },

        onSettled: () => {
            setUpdatingId(null);
            setUpdatingStatus(null);
        },
    });

    // ── restore stock for a returned order (once; LOW-14) ────────────────────
    const { mutate: restockOrder, isPending: isRestocking } = useMutation({
        mutationFn: async (orderId: string) => api.post(`/orders/admin/${orderId}/restock`, {}),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
            queryClient.invalidateQueries({ queryKey: ['admin-orders-counts'] });
            setSelectedOrder(null);
            showSuccess('Stock restored');
        },
        onError: (err) => {
            showError(getApiErrorMessage(err, 'Failed to restore stock'));
        },
    });

    // ── search debounce ───────────────────────────────────────────────────────
    const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleSearchChange = (val: string) => {
        if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
        searchTimerRef.current = setTimeout(() => {
            setSearchQuery(val.trim());
            setPage(1);
        }, 400);
    };

    useEffect(() => () => { if (searchTimerRef.current) clearTimeout(searchTimerRef.current); }, []);

    const nextStepButton = (order: { _id: string; status: string }, className?: string) => {
        const next = NEXT_STATUS[order.status];
        if (!next) return null;
        return (
            <Button
                size="sm"
                onClick={() => updateStatus({ orderId: order._id, status: next })}
                loading={updatingId === order._id}
                disabled={updatingId === order._id}
                leftIcon={<FaArrowRight className="h-3 w-3" />}
                className={className}
            >
                Mark {capitalise(next)}
            </Button>
        );
    };

    const emptyState = (
        <EmptyState
            icon={<FaShoppingCart />}
            title="No orders found"
            description={searchQuery || selectedStatus !== 'all'
                ? 'Try a different search or status filter.'
                : 'Orders will appear here as soon as customers place them.'}
        />
    );

    // ── render ────────────────────────────────────────────────────────────────
    return (
        <div>
            <PageHeader
                title="Orders Management"
                description="Manage all your COD orders: confirm, ship and mark them delivered."
            />

            <Card className="overflow-hidden">
                {/* Toolbar */}
                <div className="flex flex-col gap-3 p-4 border-b border-line lg:flex-row lg:items-center lg:justify-between">
                    <FilterTabs
                        label="Filter orders by status"
                        value={selectedStatus}
                        onChange={(v) => { setSelectedStatus(v); setPage(1); }}
                        options={STATUS_OPTIONS.map((o) => ({ ...o, count: countByStatus(o.value) }))}
                    />
                    <SearchInput
                        label="Search orders"
                        placeholder="Search by order #, customer, or phone..."
                        onChange={(e) => handleSearchChange(e.target.value)}
                        containerClassName="w-full lg:w-80"
                    />
                </div>

                {isError ? (
                    <ErrorState message={getApiErrorMessage(error, "Couldn't load orders.")} onRetry={() => refetch()} retrying={isFetching} />
                ) : !isLoading && orders.length === 0 ? (
                    emptyState
                ) : (
                    <>
                        {/* Table (tablet / desktop) */}
                        <Table className="hidden md:block">
                            <thead>
                                <tr>
                                    <Th>Order #</Th>
                                    <Th>Customer</Th>
                                    <Th align="center">Items</Th>
                                    <Th align="right">Total</Th>
                                    <Th align="center">Status</Th>
                                    <Th>Date</Th>
                                    <Th align="right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading ? <TableSkeletonRows rows={8} cols={7} /> : orders.map((order) => (
                                    <tr key={order._id} className={trClasses}>
                                        <Td className="font-mono text-xs text-muted whitespace-nowrap">{order.orderNumber}</Td>
                                        <Td>
                                            <p className="font-medium text-ink">{order.customer?.name}</p>
                                            <p className="text-xs text-muted">{order.customer?.phone}</p>
                                        </Td>
                                        <Td align="center" className="text-ink-soft tabular-nums">{order.items?.length}</Td>
                                        <Td align="right" className="font-semibold text-ink tabular-nums whitespace-nowrap">৳{order.total}</Td>
                                        <Td align="center"><OrderStatusBadge status={order.status} /></Td>
                                        <Td className="text-muted whitespace-nowrap">{formatDate(order)}</Td>
                                        <Td align="right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <IconButton label="View details" tone="brand" onClick={() => setSelectedOrder(order)}>
                                                    <FaEye className="h-4 w-4" />
                                                </IconButton>
                                                {nextStepButton(order)}
                                            </div>
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>

                        {/* Cards (mobile) */}
                        <ul className="md:hidden divide-y divide-line">
                            {isLoading
                                ? Array.from({ length: 5 }).map((_, i) => <li key={i} className="p-4"><Skeleton className="h-16 w-full" /></li>)
                                : orders.map((order) => (
                                    <li key={order._id} className="p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="font-medium text-ink truncate">{order.customer?.name}</p>
                                                <p className="text-xs text-muted">{order.customer?.phone}</p>
                                                <p className="mt-1 font-mono text-xs text-muted">{order.orderNumber} · {formatDate(order)}</p>
                                            </div>
                                            <div className="text-right shrink-0 space-y-1">
                                                <p className="font-semibold text-ink tabular-nums">৳{order.total}</p>
                                                <OrderStatusBadge status={order.status} />
                                            </div>
                                        </div>
                                        <div className="mt-3 flex gap-2">
                                            <Button variant="secondary" size="sm" className="flex-1" onClick={() => setSelectedOrder(order)} leftIcon={<FaEye className="h-3.5 w-3.5" />}>
                                                Details
                                            </Button>
                                            {nextStepButton(order, 'flex-1')}
                                        </div>
                                    </li>
                                ))}
                        </ul>
                    </>
                )}

                {!isError && totalPages > 1 && (
                    <div className="border-t border-line px-4 py-3">
                        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} busy={isFetching} />
                    </div>
                )}
            </Card>

            {/* ── Order Detail Modal ───────────────────────────────────────── */}
            <Modal
                open={!!selectedOrder}
                onClose={() => setSelectedOrder(null)}
                size="lg"
                title={selectedOrder?.orderNumber}
                titleAddon={selectedOrder && <OrderStatusBadge status={selectedOrder.status} />}
                description={selectedOrder && `Placed on ${formatDate(selectedOrder)}`}
            >
                {selectedOrder && (
                    <div className="space-y-6">
                        <div className="grid gap-4 sm:grid-cols-2">
                            {/* Customer */}
                            <section>
                                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Customer</h3>
                                <div className="space-y-2 rounded-card border border-line p-4 text-sm">
                                    <p className="font-semibold text-ink">{selectedOrder.customer?.name}</p>
                                    <p className="flex items-center gap-2 text-ink-soft">
                                        <FaPhone className="h-3 w-3 text-subtle shrink-0" />
                                        <a href={`tel:${selectedOrder.customer?.phone}`} className="hover:text-brand">{selectedOrder.customer?.phone}</a>
                                    </p>
                                    {selectedOrder.customer?.email && (
                                        <p className="flex items-center gap-2 text-ink-soft break-all">
                                            <FaEnvelope className="h-3 w-3 text-subtle shrink-0" />
                                            {selectedOrder.customer.email}
                                        </p>
                                    )}
                                </div>
                            </section>

                            {/* Delivery */}
                            <section>
                                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Delivery address</h3>
                                <div className="flex items-start gap-2 rounded-card border border-line p-4 text-sm text-ink-soft">
                                    <FaMapMarkerAlt className="h-3.5 w-3.5 text-subtle mt-0.5 shrink-0" />
                                    <span>
                                        {selectedOrder.customer?.address?.street},&nbsp;
                                        {selectedOrder.customer?.address?.area},&nbsp;
                                        {selectedOrder.customer?.address?.city}
                                        <span className="block mt-1 text-xs text-muted">
                                            {selectedOrder.customer?.address?.deliveryLocation === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'}
                                        </span>
                                    </span>
                                </div>
                            </section>
                        </div>

                        {/* Items + totals */}
                        <section>
                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Items</h3>
                            <div className="rounded-card border border-line divide-y divide-line text-sm">
                                {selectedOrder.items?.map((item: any, i: number) => (
                                    <div key={i} className="flex justify-between items-center gap-4 px-4 py-3">
                                        <div className="min-w-0">
                                            <p className="font-medium text-ink truncate">{item.productName || `Product ${i + 1}`}</p>
                                            <p className="text-xs text-muted">Qty: {item.quantity}</p>
                                        </div>
                                        <span className="font-semibold text-ink tabular-nums">
                                            ৳{item.price ? item.price * item.quantity : item.subtotal || '—'}
                                        </span>
                                    </div>
                                ))}
                                <div className="space-y-1.5 px-4 py-3 bg-canvas/60">
                                    <div className="flex justify-between">
                                        <span className="text-muted">Subtotal</span>
                                        <span className="font-medium tabular-nums">৳{selectedOrder.subtotal}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted">Delivery</span>
                                        <span className="font-medium tabular-nums">৳{selectedOrder.deliveryCharge}</span>
                                    </div>
                                    {selectedOrder.tax > 0 && (
                                        <div className="flex justify-between">
                                            <span className="text-muted">Tax{selectedOrder.taxPercentage ? ` (${selectedOrder.taxPercentage}%)` : ''}</span>
                                            <span className="font-medium tabular-nums">৳{selectedOrder.tax}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between pt-2 mt-1 border-t border-line">
                                        <span className="font-semibold text-ink">Total (COD)</span>
                                        <span className="font-semibold text-brand text-base tabular-nums">৳{selectedOrder.total}</span>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Customer notes */}
                        {selectedOrder.customerNotes && (
                            <div className="flex gap-3 rounded-card border border-amber-200 bg-amber-50 p-4 text-sm">
                                <FaStickyNote className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-semibold text-ink mb-0.5">Customer Note</p>
                                    <p className="text-ink-soft">{selectedOrder.customerNotes}</p>
                                </div>
                            </div>
                        )}

                        {/* Status actions */}
                        <section>
                            <h3 className="text-sm font-semibold text-ink mb-2">Update Status</h3>
                            {statusActions(selectedOrder).length === 0 && !canRestock(selectedOrder) && (
                                <p className="text-sm text-muted">
                                    This order is {selectedOrder.status}; its status can no longer change.
                                </p>
                            )}
                            <div className="flex flex-wrap gap-2">
                                {statusActions(selectedOrder).map(({ status: s, restock, label }) => {
                                    const key = restock === undefined ? s : `${s}:${restock}`;
                                    const destructive = s === 'cancelled' || s === 'returned';
                                    return (
                                        <Button
                                            key={key}
                                            size="sm"
                                            variant={destructive ? 'secondary' : 'outline'}
                                            className={destructive ? 'text-red-600 hover:text-red-700' : undefined}
                                            onClick={() => updateStatus({ orderId: selectedOrder._id, status: s, restock })}
                                            disabled={updatingId === selectedOrder._id || isRestocking}
                                            loading={updatingStatus === key}
                                        >
                                            {label}
                                        </Button>
                                    );
                                })}
                                {canRestock(selectedOrder) && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => restockOrder(selectedOrder._id)}
                                        disabled={isRestocking || updatingId === selectedOrder._id}
                                        loading={isRestocking}
                                    >
                                        Restore stock
                                    </Button>
                                )}
                            </div>
                        </section>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default OrdersManagement;
