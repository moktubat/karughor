'use client';

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FaSave } from 'react-icons/fa';
import api from '@/lib/api';
import { useToast } from '@/providers/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import { Button, Card, PageHeader, Field, Input, Switch, Skeleton, ErrorState } from '@/components/ui';


interface ISettings {
    codEnabled: boolean;
    maxCodAmount: number;
    insideDhakaCharge: number;
    outsideDhakaCharge: number;
    taxPercentage: number;
    autoCancel: boolean;
    autoCancelHours: number;
}

const DEFAULT: ISettings = {
    codEnabled: true,
    maxCodAmount: 50000,
    insideDhakaCharge: 70,
    outsideDhakaCharge: 120,
    taxPercentage: 0,
    autoCancel: false,
    autoCancelHours: 48,
};

/** A settings group: title and help on the left, controls on the right. */
const Section = ({ title, description, children }: { title: string; description: string; children: React.ReactNode }) => (
    <Card as="section" className="grid gap-4 p-5 sm:p-6 md:grid-cols-3 md:gap-8">
        <div>
            <h2 className="text-base font-semibold text-ink">{title}</h2>
            <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        <div className="md:col-span-2 space-y-5">{children}</div>
    </Card>
);

const SwitchRow = ({ id, title, description, checked, onChange }: { id: string; title: string; description: string; checked: boolean; onChange: () => void }) => (
    <div className="flex items-center justify-between gap-4 rounded-control bg-canvas p-4">
        <div>
            <label htmlFor={id} className="font-medium text-ink text-sm">{title}</label>
            <p className="text-sm text-muted">{description}</p>
        </div>
        <Switch id={id} label={title} checked={checked} onChange={onChange} />
    </div>
);

const Settings = () => {
    const queryClient = useQueryClient();
    const [local, setLocal] = useState<ISettings>(DEFAULT);
    const [hasChanges, setHasChanges] = useState(false);
    const { showSuccess, showError } = useToast();

    const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
        queryKey: ['admin-settings'],
        queryFn: async () => {
            const res = await api.get('/settings');
            return res.data.data.settings as ISettings;
        },
    });

    useEffect(() => {
        if (data) {
            setLocal(data);
            setHasChanges(false);
        }
    }, [data]);

    const saveMutation = useMutation({
        mutationFn: async (settings: ISettings) => {
            const res = await api.put('/settings', settings);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
            setHasChanges(false);
            showSuccess('Settings saved successfully!');
        },
        onError: (error: any) => {
            showError(
                getApiErrorMessage(error, 'Failed to save settings!')
            );
        },
    });

    const handleChange = (key: keyof ISettings, value: boolean | number) => {
        setLocal(prev => ({ ...prev, [key]: value }));
        setHasChanges(true);
    };

    const handleReset = () => {
        if (data) { setLocal(data); setHasChanges(false); }
    };

    const numberInput = (key: keyof ISettings, opts: { step?: string; disabled?: boolean; min?: string } = {}) => function NumberField(f: { id: string; describedBy?: string }) {
        return <Input
            id={f.id}
            aria-describedby={f.describedBy}
            type="number"
            inputMode="decimal"
            min={opts.min ?? '0'}
            step={opts.step}
            value={local[key] as number}
            onChange={e => handleChange(key, Number(e.target.value) || 0)}
            disabled={opts.disabled}
        />;
    };

    return (
        <div className="pb-4">
            <PageHeader title="Settings" description="Configure your store settings" />

            {isLoading ? (
                <div className="space-y-4">
                    {[0, 1, 2].map(i => <Card key={i} className="p-6"><Skeleton className="h-5 w-40 mb-4" /><Skeleton className="h-11 w-full" /></Card>)}
                </div>
            ) : isError ? (
                <Card><ErrorState message={getApiErrorMessage(error, "Couldn't load settings.")} onRetry={() => refetch()} retrying={isFetching} /></Card>
            ) : (
                <div className="space-y-4">
                    <Section title="Cash on Delivery (COD)" description="Payment on delivery and the largest order it is allowed for.">
                        <SwitchRow
                            id="cod-enabled"
                            title="Enable COD"
                            description="Allow customers to pay on delivery"
                            checked={local.codEnabled}
                            onChange={() => handleChange('codEnabled', !local.codEnabled)}
                        />
                        <Field label="Maximum COD Order Amount (৳)" hint={local.codEnabled ? 'Orders above this total cannot be placed.' : 'Enable COD to change this.'}>
                            {numberInput('maxCodAmount', { disabled: !local.codEnabled })}
                        </Field>
                    </Section>

                    <Section title="Delivery Charges" description="Added to every order based on the delivery location.">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field label="Inside Dhaka (৳)">{numberInput('insideDhakaCharge')}</Field>
                            <Field label="Outside Dhaka (৳)">{numberInput('outsideDhakaCharge')}</Field>
                        </div>
                    </Section>

                    <Section title="Tax Settings" description="Charged on the goods subtotal, not on delivery.">
                        <Field label="Tax Percentage (%)" hint="Set to 0 to disable tax">
                            {numberInput('taxPercentage', { step: '0.1' })}
                        </Field>
                    </Section>

                    <Section title="Order Auto-Cancel" description="Clean up orders that are never confirmed.">
                        <SwitchRow
                            id="auto-cancel"
                            title="Enable Auto-Cancel"
                            description="Automatically cancel unconfirmed orders"
                            checked={local.autoCancel}
                            onChange={() => handleChange('autoCancel', !local.autoCancel)}
                        />
                        <Field label="Auto-Cancel After (Hours)" hint={local.autoCancel ? undefined : 'Enable auto-cancel to change this.'}>
                            {numberInput('autoCancelHours', { disabled: !local.autoCancel, min: '1' })}
                        </Field>
                    </Section>
                </div>
            )}

            {/* Sticky save bar */}
            {hasChanges && (
                <div className="sticky bottom-4 mt-6 z-10 animate-toast-in">
                    <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between rounded-card border border-line bg-surface/95 backdrop-blur p-3 sm:pl-5 shadow-overlay">
                        <p className="text-sm font-medium text-ink flex items-center gap-2">
                            <span aria-hidden className="h-2 w-2 rounded-full bg-amber-500" />
                            You have unsaved changes
                        </p>
                        <div className="flex gap-2">
                            <Button variant="secondary" className="flex-1 sm:flex-none" onClick={handleReset} disabled={saveMutation.isPending}>
                                Reset
                            </Button>
                            <Button
                                className="flex-1 sm:flex-none"
                                onClick={() => saveMutation.mutate(local)}
                                loading={saveMutation.isPending}
                                leftIcon={<FaSave className="h-3.5 w-3.5" />}
                            >
                                Save Changes
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Settings;
