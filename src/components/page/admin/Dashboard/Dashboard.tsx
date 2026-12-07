'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
    FaShoppingCart, FaMoneyBillWave,
    FaBoxOpen, FaExclamationTriangle,
    FaTruck, FaCheckCircle, FaArrowRight, FaChartLine, FaCog, FaBox,
} from 'react-icons/fa';
import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/apiError';
import { useAuthStore } from '@/store/authStore';
import {
    Card, CardHeader, PageHeader, StatCard, OrderStatusBadge, Table, Th, Td, trClasses,
    TableSkeletonRows, EmptyState, ErrorState, Skeleton, LinkButton,
} from '@/components/ui';

const fetcher = (url: string) =>
    api.get(url).then((r) => r.data.data);

const taka = (n?: number) => `৳${(n ?? 0).toLocaleString()}`;

interface RecentOrder {
    _id: string;
    orderNumber: string;
    total: number;
    status: string;
    customer?: { name?: string; phone?: string };
}

const QUICK_LINKS = [
    { href: '/admin/orders', label: 'Process orders', desc: 'Confirm, ship and deliver', icon: FaShoppingCart },
    { href: '/admin/products', label: 'Manage products', desc: 'Stock, prices and visibility', icon: FaBox },
    { href: '/admin/revenue', label: 'Revenue report', desc: 'Sales and top products', icon: FaChartLine },
    { href: '/admin/settings', label: 'Store settings', desc: 'COD, delivery and tax', icon: FaCog },
];

const Dashboard = () => {
    const { admin } = useAuthStore();
    const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
        queryKey: ['admin-dashboard'],
        queryFn: () => fetcher('/admin/dashboard/stats'),
        refetchInterval: 60_000,
    });

    const stats = data?.stats ?? {};
    const recentOrders: RecentOrder[] = data?.recentOrders ?? [];
    const firstName = admin?.fullName?.split(' ')[0];

    const statCards = [
        { label: 'Total Orders', value: stats.totalOrders ?? 0, icon: <FaShoppingCart />, tone: 'info' as const },
        { label: 'Total Revenue', value: taka(stats.totalRevenue), icon: <FaMoneyBillWave />, tone: 'success' as const },
        { label: 'Pending COD', value: stats.pendingOrders ?? 0, icon: <FaTruck />, tone: 'warning' as const },
        { label: "Today's Orders", value: stats.todayOrders ?? 0, icon: <FaBoxOpen />, tone: 'violet' as const },
        { label: 'Low Stock', value: stats.lowStockProducts ?? 0, icon: <FaExclamationTriangle />, tone: 'danger' as const },
    ];

    const summary = [
        { label: 'New orders today', value: stats.todayOrders ?? 0, icon: <FaShoppingCart />, tone: 'bg-sky-50 text-sky-600' },
        { label: 'Delivered', value: stats.deliveredOrders ?? 0, icon: <FaCheckCircle />, tone: 'bg-emerald-50 text-emerald-600' },
        { label: 'Total revenue', value: taka(stats.totalRevenue), icon: <FaMoneyBillWave />, tone: 'bg-amber-50 text-amber-600' },
        { label: 'Low stock items', value: stats.lowStockProducts ?? 0, icon: <FaExclamationTriangle />, tone: 'bg-red-50 text-red-600', href: '/admin/products' },
    ];

    return (
        <div>
            <PageHeader
                title="Dashboard"
                description={`Welcome back${firstName ? `, ${firstName}` : ''}! Here's what's happening today.`}
                actions={<LinkButton href="/admin/orders" leftIcon={<FaShoppingCart className="h-3.5 w-3.5" />}>View orders</LinkButton>}
            />

            {isError ? (
                <Card>
                    <ErrorState
                        message={getApiErrorMessage(error, "Couldn't load dashboard data.")}
                        onRetry={() => refetch()}
                        retrying={isFetching}
                    />
                </Card>
            ) : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4 mb-6">
                        {statCards.map((s, i) => (
                            <StatCard
                                key={s.label}
                                {...s}
                                loading={isLoading}
                                className={i === statCards.length - 1 ? 'col-span-2 lg:col-span-1' : undefined}
                            />
                        ))}
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
                        <Card className="xl:col-span-2 overflow-hidden">
                            <CardHeader
                                title="Recent Orders"
                                description="The latest orders placed in your store"
                                action={
                                    <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-strong">
                                        View All <FaArrowRight className="h-3 w-3" />
                                    </Link>
                                }
                            />
                            {!isLoading && recentOrders.length === 0 ? (
                                <EmptyState
                                    icon={<FaShoppingCart />}
                                    title="No orders yet"
                                    description="New orders will show up here as soon as customers check out."
                                />
                            ) : (
                                <>
                                    {/* Desktop / tablet table */}
                                    <Table className="hidden sm:block border-t border-line">
                                        <thead>
                                            <tr>
                                                <Th>Order #</Th>
                                                <Th>Customer</Th>
                                                <Th>Phone</Th>
                                                <Th align="right">Amount</Th>
                                                <Th align="center">Status</Th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {isLoading ? <TableSkeletonRows rows={5} cols={5} /> : recentOrders.map((order) => (
                                                <tr key={order._id} className={trClasses}>
                                                    <Td className="font-mono text-xs text-muted">{order.orderNumber}</Td>
                                                    <Td className="font-medium text-ink">{order.customer?.name}</Td>
                                                    <Td className="text-muted">{order.customer?.phone}</Td>
                                                    <Td align="right" className="font-semibold text-ink tabular-nums">৳{order.total}</Td>
                                                    <Td align="center"><OrderStatusBadge status={order.status} /></Td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>

                                    {/* Mobile list */}
                                    <ul className="sm:hidden border-t border-line divide-y divide-line">
                                        {isLoading
                                            ? Array.from({ length: 4 }).map((_, i) => (
                                                <li key={i} className="p-4"><Skeleton className="h-10 w-full" /></li>
                                            ))
                                            : recentOrders.map((order) => (
                                                <li key={order._id} className="flex items-center justify-between gap-3 p-4">
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-ink truncate">{order.customer?.name}</p>
                                                        <p className="font-mono text-xs text-muted">{order.orderNumber}</p>
                                                    </div>
                                                    <div className="text-right shrink-0 space-y-1">
                                                        <p className="font-semibold text-ink tabular-nums">৳{order.total}</p>
                                                        <OrderStatusBadge status={order.status} />
                                                    </div>
                                                </li>
                                            ))}
                                    </ul>
                                </>
                            )}
                        </Card>

                        <div className="space-y-4 sm:space-y-6">
                            <Card>
                                <CardHeader title="Today's Summary" />
                                <ul className="px-5 pb-5 space-y-2">
                                    {summary.map((row) => {
                                        const content = (
                                            <>
                                                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-control [&_svg]:h-4 [&_svg]:w-4 ${row.tone}`}>{row.icon}</span>
                                                <span className="flex-1 text-sm text-ink-soft">{row.label}</span>
                                                {isLoading
                                                    ? <Skeleton className="h-5 w-12" />
                                                    : <span className="text-base font-semibold text-ink tabular-nums">{row.value}</span>}
                                            </>
                                        );
                                        return (
                                            <li key={row.label}>
                                                {row.href ? (
                                                    <Link href={row.href} className="flex items-center gap-3 rounded-control p-2 -mx-2 hover:bg-canvas transition-colors">
                                                        {content}
                                                    </Link>
                                                ) : (
                                                    <div className="flex items-center gap-3 p-2 -mx-2">{content}</div>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </Card>

                            <Card>
                                <CardHeader title="Quick actions" />
                                <div className="grid grid-cols-2 gap-2 px-5 pb-5">
                                    {QUICK_LINKS.map(({ href, label, desc, icon: Icon }) => (
                                        <Link
                                            key={href}
                                            href={href}
                                            className="group rounded-control border border-line p-3 transition-[border-color,background-color] duration-150 hover:border-brand/40 hover:bg-brand-soft/60"
                                        >
                                            <Icon className="h-4 w-4 text-subtle group-hover:text-brand transition-colors" />
                                            <p className="mt-2 text-sm font-semibold text-ink">{label}</p>
                                            <p className="text-xs text-muted leading-snug">{desc}</p>
                                        </Link>
                                    ))}
                                </div>
                            </Card>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default Dashboard;
