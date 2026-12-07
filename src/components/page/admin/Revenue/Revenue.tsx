'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
    FaDollarSign,
    FaCheckCircle,
    FaTimes,
    FaUndo,
    FaCalendarAlt,
    FaTruck,
    FaChartLine,
} from 'react-icons/fa';
import { Card, CardHeader, PageHeader, FilterTabs, StatCard, EmptyState, Skeleton } from '@/components/ui';


type Period = 'today' | 'week' | 'month' | 'year';

type DailySale = {
    _id: string;
    orders: number;
    revenue: number;
};

type TopProduct = {
    _id: string;
    name: string;
    sold: number;
    revenue: number;
};

const PERIOD_LABEL: Record<Period, string> = { today: 'Today', week: 'This week', month: 'This month', year: 'This year' };

const Revenue = () => {
    const [selectedPeriod, setSelectedPeriod] = useState<Period>('month');

    // Period-scoped revenue data (uses existing endpoint)
    const { data: periodData, isLoading: periodLoading } = useQuery({
        queryKey: ['admin-revenue', selectedPeriod],
        queryFn: async () => {
            const res = await api.get(`/admin/revenue/stats?period=${selectedPeriod}`);
            return res.data.data;
        },
    });

    // ── NEW: single aggregated stats call — replaces the limit=1000 orders fetch ──
    const { data: statsData, isLoading: statsLoading } = useQuery({
        queryKey: ['admin-stats'],
        queryFn: async () => {
            const res = await api.get('/admin/stats');
            return res.data.data;
        },
        staleTime: 60_000,
    });

    const isLoading = periodLoading || statsLoading;

    const revenue = periodData?.revenue;
    const dailySales: DailySale[] = periodData?.dailySales || [];
    const topProducts: TopProduct[] = statsData?.topProducts || periodData?.topProducts || [];

    const ordersData = statsData?.counts;   // { delivered, cancelled, returned, pending }
    const totalRevenue = revenue?.total || 0;

    const pendingCod = ordersData && ordersData.delivered > 0
        ? (ordersData.pending * (totalRevenue / ordersData.delivered) * 0.3)
        : 0;

    const cancellationRate = ordersData && (ordersData.delivered + ordersData.cancelled) > 0
        ? ((ordersData.cancelled / (ordersData.delivered + ordersData.cancelled)) * 100).toFixed(1)
        : null;

    const returnRate = ordersData && ordersData.delivered > 0
        ? ((ordersData.returned / ordersData.delivered) * 100).toFixed(1)
        : null;

    const weeklyTotal = dailySales.reduce((sum, d) => sum + (d.revenue || 0), 0);
    const maxDaily = Math.max(1, ...dailySales.map((d) => d.revenue || 0));
    const maxProduct = Math.max(1, ...topProducts.map((p) => p.revenue || 0));
    const countsLoading = isLoading || !ordersData;

    const statusCards = ordersData ? [
        ordersData.delivered > 0 && {
            key: 'delivered', label: 'Delivered Orders', value: ordersData.delivered, icon: <FaCheckCircle />, tone: 'text-emerald-600 bg-emerald-50',
            foot: <>Revenue collected: <span className="font-semibold text-emerald-700">৳{totalRevenue.toLocaleString()}</span></>,
        },
        ordersData.cancelled > 0 && {
            key: 'cancelled', label: 'Cancelled Orders', value: ordersData.cancelled, icon: <FaTimes />, tone: 'text-red-600 bg-red-50',
            foot: cancellationRate && <>Cancellation rate: <span className="font-semibold text-red-700">{cancellationRate}%</span></>,
        },
        ordersData.returned > 0 && {
            key: 'returned', label: 'Returned Orders', value: ordersData.returned, icon: <FaUndo />, tone: 'text-amber-600 bg-amber-50',
            foot: returnRate && <>Return rate: <span className="font-semibold text-amber-700">{returnRate}%</span></>,
        },
    ].filter(Boolean) as { key: string; label: string; value: number; icon: React.ReactNode; tone: string; foot: React.ReactNode }[] : [];

    return (
        <div>
            <PageHeader
                title="Revenue & Sales"
                description="COD-based revenue tracking (Delivered orders only)"
                actions={
                    <FilterTabs
                        label="Reporting period"
                        value={selectedPeriod}
                        onChange={setSelectedPeriod}
                        options={(['today', 'week', 'month', 'year'] as Period[]).map((p) => ({ value: p, label: p.charAt(0).toUpperCase() + p.slice(1) }))}
                    />
                }
            />

            {/* Revenue Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
                <StatCard label="Total Revenue" value={`৳${totalRevenue.toLocaleString()}`} icon={<FaDollarSign />} tone="success" loading={isLoading} hint={PERIOD_LABEL[selectedPeriod]} />
                <StatCard label="Orders Delivered" value={revenue?.count || 0} icon={<FaCalendarAlt />} tone="info" loading={isLoading} hint="From this period" />
                <StatCard label="Total Delivered" value={ordersData?.delivered ?? 0} icon={<FaCheckCircle />} tone="violet" loading={countsLoading} hint="All time" />
                <StatCard
                    label="Pending Orders"
                    value={ordersData?.pending ?? 0}
                    icon={<FaTruck />}
                    tone="warning"
                    loading={countsLoading}
                    hint={countsLoading ? 'In transit' : <>In transit · Est. COD: ৳{pendingCod.toLocaleString(undefined, { maximumFractionDigits: 0 })}</>}
                />
            </div>

            {/* Order Status Overview */}
            {statusCards.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 mb-6">
                    {statusCards.map((c) => (
                        <Card key={c.key} className="p-4 sm:p-5">
                            <div className="flex items-center gap-3">
                                <div className={`flex h-10 w-10 items-center justify-center rounded-control [&_svg]:h-4 [&_svg]:w-4 ${c.tone}`}>{c.icon}</div>
                                <div>
                                    <h3 className="text-sm text-muted">{c.label}</h3>
                                    <p className="text-2xl font-semibold text-ink tabular-nums">{c.value}</p>
                                </div>
                            </div>
                            {c.foot && <p className="mt-3 pt-3 border-t border-line text-sm text-muted">{c.foot}</p>}
                        </Card>
                    ))}
                </div>
            )}

            {/* Daily Sales & Top Products */}
            {isLoading ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                    {[0, 1].map(i => (
                        <Card key={i} className="p-5 space-y-3">
                            <Skeleton className="h-5 w-1/3 mb-4" />
                            {[0, 1, 2, 3].map(j => <Skeleton key={j} className="h-12 w-full" />)}
                        </Card>
                    ))}
                </div>
            ) : dailySales.length === 0 && topProducts.length === 0 ? (
                <Card>
                    <EmptyState
                        icon={<FaChartLine />}
                        title="No revenue data for this period yet."
                        description="Sales will appear here once orders are delivered."
                    />
                </Card>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                    {dailySales.length > 0 && (
                        <Card>
                            <CardHeader title="Daily Sales" description={PERIOD_LABEL[selectedPeriod]} />
                            <ul className="px-5 space-y-3">
                                {dailySales.map((day) => (
                                    <li key={day._id}>
                                        <div className="flex items-baseline justify-between gap-3 text-sm">
                                            <span className="font-medium text-ink">
                                                {new Date(day._id).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                                <span className="ml-2 text-xs font-normal text-muted">
                                                    {day.orders} order{day.orders !== 1 ? 's' : ''} delivered
                                                </span>
                                            </span>
                                            <span className="font-semibold text-ink tabular-nums">৳{(day.revenue || 0).toLocaleString()}</span>
                                        </div>
                                        <div className="mt-1.5 h-1.5 rounded-full bg-canvas overflow-hidden">
                                            <div className="h-full rounded-full bg-brand/80" style={{ width: `${((day.revenue || 0) / maxDaily) * 100}%` }} />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                            {weeklyTotal > 0 && (
                                <div className="mt-5 flex justify-between items-center px-5 py-4 border-t border-line">
                                    <span className="text-sm text-muted">Period Total</span>
                                    <span className="text-lg font-semibold text-ink tabular-nums">৳{weeklyTotal.toLocaleString()}</span>
                                </div>
                            )}
                        </Card>
                    )}

                    {topProducts.length > 0 && (
                        <Card>
                            <CardHeader title="Top Products" description="By revenue" />
                            <ol className="px-5 pb-5 space-y-3">
                                {topProducts.map((product, index) => (
                                    <li key={product._id || index} className="flex items-center gap-3">
                                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-brand-strong text-xs font-bold shrink-0">
                                            {index + 1}
                                        </span>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-baseline justify-between gap-3 text-sm">
                                                <p className="font-medium text-ink line-clamp-1">{product.name || 'Unknown Product'}</p>
                                                <p className="font-semibold text-ink tabular-nums shrink-0">৳{(product.revenue || 0).toLocaleString()}</p>
                                            </div>
                                            <div className="mt-1 flex items-center gap-2">
                                                <div className="h-1.5 flex-1 rounded-full bg-canvas overflow-hidden">
                                                    <div className="h-full rounded-full bg-emerald-500/80" style={{ width: `${((product.revenue || 0) / maxProduct) * 100}%` }} />
                                                </div>
                                                <span className="text-xs text-muted whitespace-nowrap">{product.sold} units sold</span>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </Card>
                    )}
                </div>
            )}
        </div>
    );
};

export default Revenue;
