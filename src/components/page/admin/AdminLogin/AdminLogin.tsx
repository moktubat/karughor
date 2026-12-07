'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { FaShieldAlt, FaArrowLeft } from 'react-icons/fa';
import { authService, type AdminLoginData } from '@/lib/authService';
import { useRouter } from 'next/navigation';
import { getApiErrorMessage } from '@/lib/apiError';
import { Button, Field, Input, PasswordInput, Alert } from '@/components/ui';

const AdminLogin = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const router = useRouter();

    const { register, handleSubmit, formState: { errors } } = useForm<AdminLoginData>({
        defaultValues: { email: '', password: '' },
    });

    const onSubmit = async (data: AdminLoginData) => {
        try {
            setLoading(true);
            setError('');
            const response = await authService.adminLogin(data);
            if (response.success) {
                router.push('/admin/dashboard');
            } else {
                throw new Error('Login failed');
            }
        } catch (err: any) {
            setError(getApiErrorMessage(err, 'Login failed. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-canvas w-full min-h-screen flex items-center justify-center py-12 px-4">
            <div className="max-w-md w-full animate-page-in">
                <div className="flex flex-col items-center mb-6 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-card bg-brand text-white shadow-raised">
                        <FaShieldAlt className="w-5 h-5" />
                    </span>
                    <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">Admin Login</h1>
                    <p className="mt-1 text-sm text-muted">Access your Karughor admin dashboard</p>
                </div>

                <div className="bg-surface border border-line rounded-dialog p-6 sm:p-8 shadow-raised">
                    {error && <Alert tone="danger" role="alert" className="mb-5">{error}</Alert>}

                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
                        <Field label="Email Address" error={errors.email?.message}>
                            {(f) => (
                                <Input
                                    id={f.id}
                                    aria-describedby={f.describedBy}
                                    invalid={f.invalid}
                                    type="email"
                                    autoComplete="username"
                                    placeholder="admin@karughor.com"
                                    {...register('email', {
                                        required: 'Email is required',
                                        pattern: { value: /^\S+@\S+$/i, message: 'Invalid email address' },
                                    })}
                                />
                            )}
                        </Field>

                        <Field label="Password" error={errors.password?.message}>
                            {(f) => (
                                <PasswordInput
                                    id={f.id}
                                    aria-describedby={f.describedBy}
                                    invalid={f.invalid}
                                    autoComplete="current-password"
                                    placeholder="Enter your password"
                                    {...register('password', { required: 'Password is required' })}
                                />
                            )}
                        </Field>

                        <Button type="submit" size="lg" fullWidth loading={loading} loadingText="Logging in..." className="mt-1">
                            Login to Dashboard
                        </Button>
                    </form>
                </div>

                <div className="text-center mt-6">
                    <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted hover:text-brand transition-colors">
                        <FaArrowLeft className="h-3 w-3" /> Back to Store
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default AdminLogin;
