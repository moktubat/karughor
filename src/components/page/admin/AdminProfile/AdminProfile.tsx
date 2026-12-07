'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FaUser, FaLock, FaStore } from 'react-icons/fa';
import { adminAuthHeaders } from '@/lib/adminAuth';
import api from '@/lib/api';
import { passwordRules, PASSWORD_HINT } from '@/lib/validation/password';
import { useToast } from '@/providers/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import {
    Button, Card, PageHeader, Field, Input, PasswordInput, Textarea, Badge, Skeleton, cn,
} from '@/components/ui';

interface ProfileFormValues {
    fullName: string;
    email: string;
    phone: string;
}

interface StoreFormValues {
    storeName: string;
    storeEmail: string;
    storePhone: string;
    storeAddress: string;
}

interface PasswordFormValues {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

type Tab = 'profile' | 'store' | 'password';
const TABS: { id: Tab; label: string; icon: typeof FaUser }[] = [
    { id: 'profile', label: 'Personal Info', icon: FaUser },
    { id: 'store', label: 'Store Info', icon: FaStore },
    { id: 'password', label: 'Change Password', icon: FaLock },
];

const initials = (name?: string) =>
    (name || 'Admin').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');

const AdminProfile = () => {
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState<Tab>('profile');
    const { showSuccess, showError } = useToast();

    // ── Fetch admin profile ────────────────────────────────────────────────────
    const { data: adminData, isLoading } = useQuery({
        queryKey: ['admin-profile'],
        queryFn: async () => {
            const res = await api.get('/admin/profile', {
                headers: adminAuthHeaders(),
            });
            return res.data.data.admin;
        },
    });

    // ── Profile form ───────────────────────────────────────────────────────────
    const {
        register: registerProfile,
        handleSubmit: handleSubmitProfile,
        reset: resetProfile,
        formState: { errors: profileErrors, isDirty: profileDirty },
    } = useForm<ProfileFormValues>();

    useEffect(() => {
        if (adminData) {
            resetProfile({
                fullName: adminData.fullName || '',
                email: adminData.email || '',
                phone: adminData.phone || '',
            });
        }
    }, [adminData, resetProfile]);

    const updateProfileMutation = useMutation({
        mutationFn: async (data: ProfileFormValues) => {
            const res = await api.put('/admin/profile', {
                fullName: data.fullName,
                phone: data.phone,
            }, {
                headers: adminAuthHeaders(),
            });
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-profile'] });
            showSuccess('Profile updated successfully!');
        },
        onError: (err: any) => {
            showError(getApiErrorMessage(err, 'Failed to update profile'));
        },
    });

    // ── Store form ─────────────────────────────────────────────────────────────
    const {
        register: registerStore,
        handleSubmit: handleSubmitStore,
        reset: resetStore,
    } = useForm<StoreFormValues>();

    useEffect(() => {
        if (adminData?.storeInfo) {
            resetStore({
                storeName: adminData.storeInfo.name || '',
                storeEmail: adminData.storeInfo.email || '',
                storePhone: adminData.storeInfo.phone || '',
                storeAddress: adminData.storeInfo.address || '',
            });
        }
    }, [adminData, resetStore]);

    const updateStoreMutation = useMutation({
        mutationFn: async (data: StoreFormValues) => {
            const res = await api.put('/admin/profile', {
                storeInfo: {
                    name: data.storeName,
                    email: data.storeEmail,
                    phone: data.storePhone,
                    address: data.storeAddress,
                },
            },
                { headers: adminAuthHeaders(), }
            );
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-profile'] });
            showSuccess('Store info updated successfully!');
        },
        onError: (err: any) => {
            showError(getApiErrorMessage(err, 'Failed to update store info'));
        },
    });

    // ── Password form ──────────────────────────────────────────────────────────
    const {
        register: registerPassword,
        handleSubmit: handleSubmitPassword,
        watch,
        reset: resetPassword,
        formState: { errors: passwordErrors },
    } = useForm<PasswordFormValues>();

    const newPassword = watch('newPassword');

    const changePasswordMutation = useMutation({
        mutationFn: async (data: PasswordFormValues) => {
            const res = await api.put('/admin/profile/password', {
                currentPassword: data.currentPassword,
                newPassword: data.newPassword,
            }, {
                headers: adminAuthHeaders(),
            });
            return res.data;
        },
        onSuccess: () => {
            resetPassword();
            showSuccess('Password changed successfully!');
        },
        onError: (err: any) => {
            showError(getApiErrorMessage(err, 'Failed to change password'));
        },
    });

    const roleLabel = adminData?.role === 'super_admin' ? 'Super Admin' : 'Admin';

    return (
        <div>
            <PageHeader title="Admin Profile" description="Manage your account and store settings" />

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
                {/* Summary + section nav */}
                <Card className="lg:col-span-1 p-5 h-fit">
                    {isLoading ? (
                        <div className="flex flex-col items-center gap-3"><Skeleton className="h-20 w-20 rounded-full" /><Skeleton className="h-4 w-32" /></div>
                    ) : (
                        <div className="flex lg:flex-col items-center gap-4 lg:gap-0 lg:text-center">
                            <div className="flex h-16 w-16 lg:h-20 lg:w-20 shrink-0 items-center justify-center rounded-full bg-ink text-white text-xl font-semibold">
                                {initials(adminData?.fullName)}
                            </div>
                            <div className="min-w-0 lg:mt-3">
                                <h2 className="text-base font-semibold text-ink truncate">{adminData?.fullName || 'Admin'}</h2>
                                <p className="text-sm text-muted truncate">{adminData?.email}</p>
                                <Badge tone="brand" className="mt-2">{roleLabel}</Badge>
                            </div>
                        </div>
                    )}

                    <nav aria-label="Profile sections" className="mt-5 pt-4 border-t border-line flex lg:flex-col gap-1 overflow-x-auto scroll-thin">
                        {TABS.map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => setActiveTab(id)}
                                aria-current={activeTab === id ? 'page' : undefined}
                                className={cn(
                                    'flex items-center gap-2.5 rounded-control px-3 h-10 text-sm font-medium whitespace-nowrap transition-colors duration-150',
                                    activeTab === id ? 'bg-brand-soft text-brand-strong' : 'text-ink-soft hover:bg-canvas hover:text-ink',
                                )}
                            >
                                <Icon className="h-3.5 w-3.5 shrink-0" />
                                {label}
                            </button>
                        ))}
                    </nav>
                </Card>

                {/* Main Content */}
                <Card className="lg:col-span-3 p-5 sm:p-6 animate-fade-in" key={activeTab}>
                    {isLoading ? (
                        <div className="space-y-4"><Skeleton className="h-6 w-48" />{[0, 1, 2].map(i => <Skeleton key={i} className="h-11 w-full" />)}</div>
                    ) : activeTab === 'profile' ? (
                        <>
                            <h2 className="text-lg font-semibold text-ink">Personal Information</h2>
                            <p className="mt-1 mb-6 text-sm text-muted">
                                Your login email is <span className="font-medium text-ink">{adminData?.email}</span>.
                            </p>

                            <form onSubmit={handleSubmitProfile((d) => updateProfileMutation.mutate(d))} className="space-y-5 max-w-xl" noValidate>
                                <Field label="Full Name" required error={profileErrors.fullName?.message}>
                                    {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} autoComplete="name" {...registerProfile('fullName', { required: 'Full name is required' })} />}
                                </Field>
                                <Field label="Email" hint="Used for login. Email cannot be changed from here for security reasons.">
                                    {(f) => <Input id={f.id} aria-describedby={f.describedBy} type="email" disabled {...registerProfile('email')} />}
                                </Field>
                                <Field label="Phone">
                                    {(f) => <Input id={f.id} type="tel" autoComplete="tel" {...registerProfile('phone')} />}
                                </Field>
                                <div className="flex gap-2 pt-1">
                                    <Button type="submit" loading={updateProfileMutation.isPending}>Save Changes</Button>
                                    {profileDirty && (
                                        <Button
                                            variant="ghost"
                                            onClick={() => adminData && resetProfile({ fullName: adminData.fullName || '', email: adminData.email || '', phone: adminData.phone || '' })}
                                        >
                                            Discard
                                        </Button>
                                    )}
                                </div>
                            </form>
                        </>
                    ) : activeTab === 'store' ? (
                        <>
                            <h2 className="text-lg font-semibold text-ink">Store Information</h2>
                            <p className="mt-1 mb-6 text-sm text-muted">Contact details for your store.</p>

                            <form onSubmit={handleSubmitStore((d) => updateStoreMutation.mutate(d))} className="space-y-5 max-w-xl">
                                <Field label="Store Name">
                                    {(f) => <Input id={f.id} {...registerStore('storeName')} placeholder="e.g. Karughor" />}
                                </Field>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <Field label="Store Email">
                                        {(f) => <Input id={f.id} type="email" {...registerStore('storeEmail')} placeholder="support@karughor.com" />}
                                    </Field>
                                    <Field label="Store Phone">
                                        {(f) => <Input id={f.id} type="tel" {...registerStore('storePhone')} placeholder="+880 1XXXXXXXXX" />}
                                    </Field>
                                </div>
                                <Field label="Store Address">
                                    {(f) => <Textarea id={f.id} rows={3} {...registerStore('storeAddress')} placeholder="Dhaka, Bangladesh" />}
                                </Field>
                                <Button type="submit" loading={updateStoreMutation.isPending}>Update Store Info</Button>
                            </form>
                        </>
                    ) : (
                        <>
                            <h2 className="text-lg font-semibold text-ink">Change Password</h2>
                            <p className="mt-1 mb-6 text-sm text-muted">
                                Your new password will be used for all future logins at <span className="font-medium text-ink">/admin/login</span>.
                            </p>

                            <form onSubmit={handleSubmitPassword((d) => changePasswordMutation.mutate(d))} className="space-y-5 max-w-xl" noValidate>
                                <Field label="Current Password" required error={passwordErrors.currentPassword?.message}>
                                    {(f) => <PasswordInput id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} autoComplete="current-password" {...registerPassword('currentPassword', { required: 'Current password is required' })} />}
                                </Field>
                                <Field label="New Password" required error={passwordErrors.newPassword?.message} hint={PASSWORD_HINT}>
                                    {(f) => <PasswordInput id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} autoComplete="new-password" {...registerPassword('newPassword', passwordRules)} />}
                                </Field>
                                <Field label="Confirm New Password" required error={passwordErrors.confirmPassword?.message}>
                                    {(f) => (
                                        <PasswordInput
                                            id={f.id}
                                            aria-describedby={f.describedBy}
                                            invalid={f.invalid}
                                            autoComplete="new-password"
                                            {...registerPassword('confirmPassword', {
                                                required: 'Please confirm password',
                                                validate: (v) => v === newPassword || 'Passwords do not match',
                                            })}
                                        />
                                    )}
                                </Field>
                                <Button type="submit" loading={changePasswordMutation.isPending}>Change Password</Button>
                            </form>
                        </>
                    )}
                </Card>
            </div>
        </div>
    );
};

export default AdminProfile;
