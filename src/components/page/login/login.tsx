'use client';

import { useEffect } from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authService } from '@/lib/authService';
import { useAuthStore } from '@/store/authStore';
import { getApiErrorMessage } from '@/lib/apiError';
import { Alert, Button, Field, Input, PasswordInput, Spinner } from '@/components/ui';

// ─── Schema ───────────────────────────────────────────────────────────────────

const loginSchema = z.object({
    phone: z.string().min(1, 'Phone number is required'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;

// ─── Component ────────────────────────────────────────────────────────────────

const Login = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { setUser, user, isAuthenticated } = useAuthStore();
    const [serverError, setServerError] = useState('');

    const redirectUrl = searchParams.get('redirect') || '/profile';

    useEffect(() => {
        if (isAuthenticated && user) router.replace(redirectUrl);
    }, [isAuthenticated, user, router, redirectUrl]);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginForm>({
        resolver: zodResolver(loginSchema),
        defaultValues: { phone: '', password: '' },
    });

    const onSubmit = async (data: LoginForm) => {
        setServerError('');
        try {
            const response = await authService.login(data);
            if (response.success && response.data.user) {
                setUser(response.data.user);
                await new Promise((r) => setTimeout(r, 100));
                router.replace(redirectUrl);
            } else {
                throw new Error('Login failed');
            }
        } catch (err: any) {
            setServerError(
                getApiErrorMessage(err, 'Login failed. Please try again.')
            );
        }
    };

    if (isAuthenticated && user) {
        return (
            <div className="bg-canvas w-full min-h-screen flex flex-col items-center justify-center gap-3 text-muted">
                <Spinner className="h-6 w-6 text-brand" />
                <p className="text-sm">Redirecting...</p>
            </div>
        );
    }

    return (
        <div className="bg-canvas w-full min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
            <div className="max-w-md w-full animate-page-in">
                <div className="text-center mb-6">
                    <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-ink">Login</h1>
                    <p className="mt-1 text-sm text-muted">Welcome back! Log in to track orders and check out faster.</p>
                </div>

                <div className="bg-surface border border-line rounded-dialog p-6 sm:p-8 shadow-raised">
                    {serverError && <Alert tone="danger" role="alert" className="mb-5">{serverError}</Alert>}

                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
                        <Field label="Phone Number" error={errors.phone?.message}>
                            {(f) => (
                                <Input
                                    id={f.id}
                                    aria-describedby={f.describedBy}
                                    invalid={f.invalid}
                                    type="tel"
                                    inputMode="tel"
                                    placeholder="Enter your phone number"
                                    autoComplete="tel"
                                    {...register('phone')}
                                />
                            )}
                        </Field>

                        <Field label="Password" error={errors.password?.message}>
                            {(f) => (
                                <PasswordInput
                                    id={f.id}
                                    aria-describedby={f.describedBy}
                                    invalid={f.invalid}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    {...register('password')}
                                />
                            )}
                        </Field>

                        <div className="-mt-2 flex justify-end">
                            <Link href="/forgot-password" className="text-sm font-medium text-brand hover:text-brand-strong">
                                Forgot Password?
                            </Link>
                        </div>

                        <Button type="submit" size="lg" fullWidth loading={isSubmitting} loadingText="Logging in…">
                            Login
                        </Button>
                    </form>
                </div>

                <p className="mt-6 text-center text-sm text-muted">
                    Don&apos;t have an account?{' '}
                    <Link href="/register" className="font-semibold text-brand hover:text-brand-strong">Register</Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
