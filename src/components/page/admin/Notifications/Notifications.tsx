'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
    FaBell, FaShoppingCart, FaExclamationTriangle, FaTimes, FaCheck,
} from 'react-icons/fa';
import api from '@/lib/api';
import {
    Button, IconButton, Card, PageHeader, FilterTabs, EmptyState, Skeleton, cn,
} from '@/components/ui';



interface Notification {
    id: string;
    type: 'new_order' | 'low_stock' | 'cancellation';
    title: string;
    message: string;
    time: string;
    rawDate: Date;
    isRead: boolean;
}

function timeAgo(date: Date): string {
    const diff = Date.now() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins} minute${mins !== 1 ? 's' : ''} ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} hour${hrs !== 1 ? 's' : ''} ago`;
    const days = Math.floor(hrs / 24);
    return `${days} day${days !== 1 ? 's' : ''} ago`;
}

const TYPE_STYLE: Record<Notification['type'], { chip: string; icon: React.ReactNode; href: string; cta: string }> = {
    new_order: { chip: 'bg-sky-50 text-sky-600', icon: <FaShoppingCart className="w-4 h-4" />, href: '/admin/orders', cta: 'View orders' },
    low_stock: { chip: 'bg-amber-50 text-amber-600', icon: <FaExclamationTriangle className="w-4 h-4" />, href: '/admin/products', cta: 'Manage stock' },
    cancellation: { chip: 'bg-red-50 text-red-600', icon: <FaTimes className="w-4 h-4" />, href: '/admin/orders', cta: 'View orders' },
};

const Notifications = () => {
    const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
    const [readIds, setReadIds] = useState<Set<string>>(new Set());
    const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());


    // Fetch recent orders
    const { data: ordersData, isLoading: ordersLoading } = useQuery({
        queryKey: ['admin-notifications-orders'],
        queryFn: async () => {
            const res = await api.get('/orders/admin/all?limit=50&sort=-createdAt');
            return res.data.data.orders as any[];
        },
        refetchInterval: 60_000,
    });

    // Fetch low stock products
    const { data: lowStockData, isLoading: stockLoading } = useQuery({
        queryKey: ['admin-notifications-stock'],
        queryFn: async () => {
            // Every visible product at or below its own threshold (HIGH-08/HIGH-12),
            // instead of the first 200 public products and a hard-coded 10.
            const res = await api.get('/products/admin/low-stock');
            const products = res.data.data.products as any[];
            return products.filter((p: any) => p.isActive);
        },
        staleTime: 2 * 60_000,
    });

    // Derive notifications from real data
    const notifications: Notification[] = useMemo(() => {
        const list: Notification[] = [];

        // New orders (last 20)
        (ordersData || []).slice(0, 20).forEach((order: any) => {
            const date = new Date(order.orderDate || order.createdAt);
            list.push({
                id: `order-${order._id}`,
                type: 'new_order',
                title: order.status === 'new' ? 'New COD Order' : `Order ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}`,
                message: `Order ${order.orderNumber} by ${order.customer?.name} — ৳${order.total}`,
                time: timeAgo(date),
                rawDate: date,
                isRead: false,
            });
        });

        // Cancellations (separate highlight)
        (ordersData || []).filter((o: any) => o.status === 'cancelled').slice(0, 5).forEach((order: any) => {
            const date = new Date(order.cancelledAt || order.updatedAt);
            const id = `cancel-${order._id}`;
            // Avoid duplicating if already in the new_order list
            if (!list.find(n => n.id === id)) {
                list.push({
                    id,
                    type: 'cancellation',
                    title: 'Order Cancelled',
                    message: `Order ${order.orderNumber} was cancelled by the customer`,
                    time: timeAgo(date),
                    rawDate: date,
                    isRead: false,
                });
            }
        });

        // Low stock
        (lowStockData || []).forEach((product: any) => {
            list.push({
                id: `stock-${product._id}`,
                type: 'low_stock',
                title: product.stock === 0 ? 'Out of Stock' : 'Low Stock Alert',
                message: product.stock === 0
                    ? `"${product.name}" is out of stock`
                    : `"${product.name}" has only ${product.stock} units left`,
                time: 'Now',
                rawDate: new Date(),
                isRead: false,
            });
        });

        // Sort by date desc, remove deleted
        return list
            .filter(n => !deletedIds.has(n.id))
            .sort((a, b) => b.rawDate.getTime() - a.rawDate.getTime())
            .map(n => ({ ...n, isRead: readIds.has(n.id) }));
    }, [ordersData, lowStockData, readIds, deletedIds]);

    const unreadCount = notifications.filter(n => !n.isRead).length;

    const filtered = notifications.filter(n => {
        if (filter === 'unread') return !n.isRead;
        if (filter === 'read') return n.isRead;
        return true;
    });

    const markAsRead = (id: string) => setReadIds(prev => new Set([...prev, id]));
    const markAllAsRead = () => setReadIds(new Set(notifications.map(n => n.id)));
    const deleteNotif = (id: string) => setDeletedIds(prev => new Set([...prev, id]));

    const isLoading = ordersLoading || stockLoading;

    return (
        <div>
            <PageHeader
                title="Notifications"
                description={isLoading ? 'Loading...' : `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}`}
                actions={unreadCount > 0 && (
                    <Button variant="secondary" onClick={markAllAsRead} leftIcon={<FaCheck className="h-3.5 w-3.5" />}>
                        Mark All as Read
                    </Button>
                )}
            />

            <FilterTabs
                className="mb-4"
                label="Filter notifications"
                value={filter}
                onChange={setFilter}
                options={[
                    { value: 'all', label: 'All', count: notifications.length },
                    { value: 'unread', label: 'Unread', count: unreadCount },
                    { value: 'read', label: 'Read', count: notifications.length - unreadCount },
                ]}
            />

            <Card className="overflow-hidden">
                {isLoading ? (
                    <ul className="divide-y divide-line">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <li key={i} className="flex gap-4 p-4 sm:p-5">
                                <Skeleton className="h-9 w-9 rounded-control" />
                                <div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-2/3" /></div>
                            </li>
                        ))}
                    </ul>
                ) : filtered.length === 0 ? (
                    <EmptyState
                        icon={<FaBell />}
                        title={filter === 'unread' ? "You're all caught up" : 'No notifications'}
                        description={(ordersData?.length === 0 && lowStockData?.length === 0)
                            ? 'Notifications appear automatically when orders are placed or stock runs low.'
                            : undefined}
                    />
                ) : (
                    <ul className="divide-y divide-line">
                        {filtered.map(n => {
                            const style = TYPE_STYLE[n.type];
                            return (
                                <li
                                    key={n.id}
                                    className={cn('relative flex items-start gap-3 sm:gap-4 p-4 sm:p-5 transition-colors', !n.isRead && 'bg-brand-subtle')}
                                >
                                    {!n.isRead && <span aria-hidden className="absolute left-0 top-0 bottom-0 w-0.5 bg-brand" />}
                                    <div className={cn('flex h-9 w-9 items-center justify-center rounded-control shrink-0', style.chip)}>
                                        {style.icon}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-x-2">
                                            <h3 className="font-semibold text-ink text-sm">{n.title}</h3>
                                            {!n.isRead && <span className="sr-only">(unread)</span>}
                                            <span className="text-xs text-muted">{n.time}</span>
                                        </div>
                                        <p className="mt-0.5 text-sm text-ink-soft break-words">{n.message}</p>
                                        <Link href={style.href} className="mt-1.5 inline-block text-xs font-semibold text-brand hover:text-brand-strong">
                                            {style.cta} →
                                        </Link>
                                    </div>
                                    <div className="flex items-center gap-0.5 shrink-0">
                                        {!n.isRead && (
                                            <IconButton label="Mark as read" size="sm" tone="brand" onClick={() => markAsRead(n.id)}>
                                                <FaCheck className="h-3.5 w-3.5" />
                                            </IconButton>
                                        )}
                                        <IconButton label="Dismiss" size="sm" tone="danger" onClick={() => deleteNotif(n.id)}>
                                            <FaTimes className="h-3.5 w-3.5" />
                                        </IconButton>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </Card>
        </div>
    );
};

export default Notifications;
