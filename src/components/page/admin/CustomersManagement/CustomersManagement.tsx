'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    FaPhone,
    FaEnvelope,
    FaMapMarkerAlt,
    FaEye,
    FaUsers,
} from 'react-icons/fa';
import { adminAuthHeaders } from '@/lib/adminAuth';
import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/apiError';
import {
    Card, PageHeader, SearchInput, Select, Pagination, Modal, Alert, Badge, IconButton, Button,
    Table, Th, Td, trClasses, TableSkeletonRows, EmptyState, ErrorState, Skeleton,
} from '@/components/ui';

interface DerivedCustomer {
    phone: string;
    name: string;
    email?: string;
    address: string;
    totalOrders: number;
    totalSpent: number;
    cancelledOrders: number;
    lastOrder: string;
}

type SortKey = 'orders' | 'spent' | 'recent' | 'name';
const SORTS: Record<SortKey, { label: string; compare: (a: DerivedCustomer, b: DerivedCustomer) => number }> = {
    orders: { label: 'Most orders', compare: (a, b) => b.totalOrders - a.totalOrders },
    spent: { label: 'Highest spend', compare: (a, b) => b.totalSpent - a.totalSpent },
    recent: { label: 'Most recent order', compare: (a, b) => new Date(b.lastOrder).getTime() - new Date(a.lastOrder).getTime() },
    name: { label: 'Name (A–Z)', compare: (a, b) => a.name.localeCompare(b.name) },
};

const PAGE_SIZE = 25;
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-GB');

const CancelBadge = ({ count }: { count: number }) => (
    <Badge tone={count >= 3 ? 'danger' : count > 0 ? 'warning' : 'success'}>{count}</Badge>
);

const CustomersManagement = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [sortKey, setSortKey] = useState<SortKey>('orders');
    const [page, setPage] = useState(1);
    const [selectedCustomer, setSelectedCustomer] = useState<DerivedCustomer | null>(null);

    // Fetch all orders and derive customer data from them
    const { data: ordersRaw, isLoading, isError, error, refetch, isFetching } = useQuery({
        queryKey: ['admin-all-orders-for-customers'],
        queryFn: async () => {
            const res = await api.get('/orders/admin/all?limit=1000', {
                headers: adminAuthHeaders(),
            });
            return res.data.data.orders;
        },
        staleTime: 60_000,
    });

    // Derive customer list by grouping orders by phone number
    const customers: DerivedCustomer[] = useMemo(() => {
        if (!ordersRaw || ordersRaw.length === 0) return [];

        const map = new Map<string, DerivedCustomer>();

        ordersRaw.forEach((order: any) => {
            const phone = order.customer?.phone;
            if (!phone) return;

            const isCancelled = order.status === 'cancelled';
            const isDelivered = order.status === 'delivered';

            if (map.has(phone)) {
                const existing = map.get(phone)!;
                existing.totalOrders += 1;
                if (isDelivered) existing.totalSpent += order.total || 0;
                if (isCancelled) existing.cancelledOrders += 1;
                // Keep most recent order date
                if (new Date(order.orderDate || order.createdAt) > new Date(existing.lastOrder)) {
                    existing.lastOrder = order.orderDate || order.createdAt;
                }
            } else {
                map.set(phone, {
                    phone,
                    name: order.customer?.name || 'Unknown',
                    email: order.customer?.email || '',
                    address: [
                        order.customer?.address?.area,
                        order.customer?.address?.city,
                    ].filter(Boolean).join(', ') || 'N/A',
                    totalOrders: 1,
                    totalSpent: isDelivered ? (order.total || 0) : 0,
                    cancelledOrders: isCancelled ? 1 : 0,
                    lastOrder: order.orderDate || order.createdAt,
                });
            }
        });

        return Array.from(map.values()).sort((a, b) => b.totalOrders - a.totalOrders);
    }, [ordersRaw]);

    const filteredCustomers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const list = q
            ? customers.filter(
                (c) =>
                    c.name.toLowerCase().includes(q) ||
                    c.phone.includes(q) ||
                    c.email?.toLowerCase().includes(q)
            )
            : customers;
        return [...list].sort(SORTS[sortKey].compare);
    }, [customers, searchQuery, sortKey]);

    const frequentCancellers = customers.filter((c) => c.cancelledOrders >= 3);
    const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const pageRows = filteredCustomers.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
    const repeatCustomers = customers.filter((c) => c.totalOrders > 1).length;

    return (
        <div>
            <PageHeader
                title="Customers Management"
                description={isLoading
                    ? 'Loading customer data from orders...'
                    : `${customers.length} unique customer${customers.length !== 1 ? 's' : ''} derived from orders`}
            />

            {/* Frequent cancellers alert — only shown if there are any */}
            {!isLoading && frequentCancellers.length > 0 && (
                <Alert
                    tone="warning"
                    className="mb-6"
                    title={`Frequent Cancellers: ${frequentCancellers.length} customer${frequentCancellers.length !== 1 ? 's' : ''} with 3+ cancelled orders`}
                >
                    <ul className="mt-1 space-y-0.5">
                        {frequentCancellers.slice(0, 3).map((c) => (
                            <li key={c.phone} className="flex justify-between gap-3">
                                <button type="button" className="truncate underline-offset-2 hover:underline text-left" onClick={() => setSelectedCustomer(c)}>
                                    {c.name} · {c.phone}
                                </button>
                                <span className="font-semibold shrink-0">{c.cancelledOrders} cancelled</span>
                            </li>
                        ))}
                    </ul>
                </Alert>
            )}

            {!isLoading && !isError && customers.length > 0 && (
                <div className="grid grid-cols-3 gap-3 mb-6">
                    {[
                        { label: 'Customers', value: customers.length },
                        { label: 'Repeat customers', value: repeatCustomers },
                        { label: 'Frequent cancellers', value: frequentCancellers.length },
                    ].map((s) => (
                        <Card key={s.label} className="px-4 py-3">
                            <p className="text-xs font-medium text-muted">{s.label}</p>
                            <p className="text-xl font-semibold text-ink tabular-nums">{s.value}</p>
                        </Card>
                    ))}
                </div>
            )}

            <Card className="overflow-hidden">
                <div className="flex flex-col gap-3 p-4 border-b border-line sm:flex-row sm:items-center">
                    <SearchInput
                        label="Search customers"
                        placeholder="Search by name, phone, or email..."
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                        containerClassName="flex-1"
                    />
                    <div className="flex items-center gap-2 sm:w-56">
                        <label htmlFor="customer-sort" className="text-sm text-muted whitespace-nowrap">Sort by</label>
                        <Select id="customer-sort" value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)} className="h-10 py-0">
                            {(Object.keys(SORTS) as SortKey[]).map((k) => <option key={k} value={k}>{SORTS[k].label}</option>)}
                        </Select>
                    </div>
                </div>

                {isError ? (
                    <ErrorState message={getApiErrorMessage(error, "Couldn't load customers.")} onRetry={() => refetch()} retrying={isFetching} />
                ) : !isLoading && customers.length === 0 ? (
                    <EmptyState
                        icon={<FaUsers />}
                        title="No customer data yet"
                        description="Customer info will appear here automatically once orders are placed."
                    />
                ) : !isLoading && filteredCustomers.length === 0 ? (
                    <EmptyState
                        icon={<FaUsers />}
                        title={`No customers match "${searchQuery}"`}
                        description="Check the spelling or search by phone number."
                        action={<Button variant="secondary" size="sm" onClick={() => setSearchQuery('')}>Clear search</Button>}
                    />
                ) : (
                    <>
                        <Table className="hidden md:block">
                            <thead>
                                <tr>
                                    <Th>Customer</Th>
                                    <Th>Contact</Th>
                                    <Th align="center">Orders</Th>
                                    <Th align="right">Total Spent</Th>
                                    <Th align="center">Cancelled</Th>
                                    <Th>Last Order</Th>
                                    <Th align="right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading ? <TableSkeletonRows rows={6} cols={7} /> : pageRows.map((customer) => (
                                    <tr key={customer.phone} className={trClasses}>
                                        <Td>
                                            <p className="font-medium text-ink">{customer.name}</p>
                                            <p className="text-xs text-muted">{customer.address}</p>
                                        </Td>
                                        <Td>
                                            <p className="text-ink-soft">{customer.phone}</p>
                                            {customer.email && <p className="text-xs text-muted truncate max-w-48">{customer.email}</p>}
                                        </Td>
                                        <Td align="center" className="font-semibold text-ink tabular-nums">{customer.totalOrders}</Td>
                                        <Td align="right" className="font-semibold text-ink tabular-nums">৳{customer.totalSpent.toLocaleString()}</Td>
                                        <Td align="center"><CancelBadge count={customer.cancelledOrders} /></Td>
                                        <Td className="text-muted whitespace-nowrap">{formatDate(customer.lastOrder)}</Td>
                                        <Td align="right">
                                            <IconButton label="View Details" tone="brand" onClick={() => setSelectedCustomer(customer)}>
                                                <FaEye className="h-4 w-4" />
                                            </IconButton>
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>

                        <ul className="md:hidden divide-y divide-line">
                            {isLoading
                                ? Array.from({ length: 5 }).map((_, i) => <li key={i} className="p-4"><Skeleton className="h-12 w-full" /></li>)
                                : pageRows.map((customer) => (
                                    <li key={customer.phone}>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedCustomer(customer)}
                                            className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-canvas/60 transition-colors"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-medium text-ink truncate">{customer.name}</p>
                                                <p className="text-xs text-muted">{customer.phone} · {customer.totalOrders} order{customer.totalOrders !== 1 ? 's' : ''}</p>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <p className="font-semibold text-ink tabular-nums">৳{customer.totalSpent.toLocaleString()}</p>
                                                {customer.cancelledOrders > 0 && <p className="text-xs text-red-600">{customer.cancelledOrders} cancelled</p>}
                                            </div>
                                        </button>
                                    </li>
                                ))}
                        </ul>
                    </>
                )}

                {!isError && totalPages > 1 && (
                    <div className="border-t border-line px-4 py-3">
                        <Pagination page={currentPage} totalPages={totalPages} onPageChange={setPage} />
                    </div>
                )}
            </Card>

            {/* Customer Detail Modal */}
            <Modal
                open={!!selectedCustomer}
                onClose={() => setSelectedCustomer(null)}
                title="Customer Details"
                size="lg"
            >
                {selectedCustomer && (
                    <div className="space-y-6">
                        <section>
                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Personal Information</h3>
                            <div className="space-y-2 rounded-card border border-line p-4 text-sm">
                                <p className="font-semibold text-ink text-base">{selectedCustomer.name}</p>
                                <p className="flex items-center gap-2 text-ink-soft">
                                    <FaPhone className="h-3 w-3 text-subtle" />
                                    <a href={`tel:${selectedCustomer.phone}`} className="hover:text-brand">{selectedCustomer.phone}</a>
                                </p>
                                {selectedCustomer.email && (
                                    <p className="flex items-center gap-2 text-ink-soft break-all">
                                        <FaEnvelope className="h-3 w-3 text-subtle shrink-0" />
                                        {selectedCustomer.email}
                                    </p>
                                )}
                                <p className="flex items-start gap-2 text-ink-soft">
                                    <FaMapMarkerAlt className="h-3 w-3 text-subtle mt-1 shrink-0" />
                                    {selectedCustomer.address}
                                </p>
                            </div>
                        </section>

                        <section>
                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Order Statistics</h3>
                            <div className="grid grid-cols-2 gap-3">
                                {[
                                    { label: 'Total Orders', value: selectedCustomer.totalOrders, tone: 'text-sky-700' },
                                    { label: 'Total Spent', value: `৳${selectedCustomer.totalSpent.toLocaleString()}`, tone: 'text-emerald-700' },
                                    { label: 'Cancelled', value: selectedCustomer.cancelledOrders, tone: 'text-red-700' },
                                    { label: 'Last Order', value: formatDate(selectedCustomer.lastOrder), tone: 'text-ink' },
                                ].map((s) => (
                                    <div key={s.label} className="rounded-card bg-canvas p-4">
                                        <p className="text-xs font-medium text-muted">{s.label}</p>
                                        <p className={`mt-1 text-xl font-semibold tabular-nums ${s.tone}`}>{s.value}</p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default CustomersManagement;
