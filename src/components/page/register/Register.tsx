'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authService } from '@/lib/authService';
import { passwordSchema, PASSWORD_HINT } from '@/lib/validation/password';
import { getApiErrorMessage } from '@/lib/apiError';
import { Alert, Button, Field, Input, PasswordInput } from '@/components/ui';

// ─── Schema ───────────────────────────────────────────────────────────────────

const registerSchema = z
    .object({
        fullName: z.string().min(3, 'Name must be at least 3 characters'),
        phone: z
            .string()
            .min(10, 'Phone must be at least 10 digits')
            .regex(/^[0-9+\-\s()]+$/, 'Invalid phone number format'),
        email: z
            .string()
            .email('Invalid email address')
            .optional()
            .or(z.literal('')),
        password: passwordSchema,
        confirmPassword: z.string().min(1, 'Please confirm your password'),
    })
    .refine((d) => d.password === d.confirmPassword, {
        message: "Passwords don't match",
        path: ['confirmPassword'],
    });

type RegisterForm = z.infer<typeof registerSchema>;

// ─── Component ────────────────────────────────────────────────────────────────

const Register = () => {
    const router = useRouter();
    const [serverError, setServerError] = useState('');

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<RegisterForm>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            fullName: '',
            phone: '',
            email: '',
            password: '',
            confirmPassword: '',
        },
    });

    const onSubmit = async (data: RegisterForm) => {
        setServerError('');
        try {
            await authService.register(data);
            router.push('/profile');
        } catch (err: any) {
            setServerError(getApiErrorMessage(err, 'Registration failed'));
        }
    };

    return (
        <div className="bg-canvas w-full min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
            <div className="max-w-md w-full animate-page-in">
                <div className="text-center mb-6">
                    <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-ink">Create Account</h1>
                    <p className="mt-1 text-sm text-muted">Save your details and follow your orders in one place.</p>
                </div>

                <div className="bg-surface border border-line rounded-dialog p-6 sm:p-8 shadow-raised">
                    {serverError && <Alert tone="danger" role="alert" className="mb-5">{serverError}</Alert>}

                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
                        <Field label="Full Name" required error={errors.fullName?.message}>
                            {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} type="text" placeholder="Enter your full name" autoComplete="name" {...register('fullName')} />}
                        </Field>

                        <Field label="Phone Number" required error={errors.phone?.message}>
                            {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} type="tel" inputMode="tel" placeholder="Enter your phone number" autoComplete="tel" {...register('phone')} />}
                        </Field>

                        <Field
                            label={<>Email Address <span className="font-normal text-muted">(Optional)</span></>}
                            error={errors.email?.message}
                            hint="Needed to reset your password by email."
                        >
                            {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} type="email" placeholder="Enter your email (optional)" autoComplete="email" {...register('email')} />}
                        </Field>

                        <Field label="Password" required error={errors.password?.message} hint={PASSWORD_HINT}>
                            {(f) => <PasswordInput id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} placeholder="Enter your password" autoComplete="new-password" {...register('password')} />}
                        </Field>

                        <Field label="Confirm Password" required error={errors.confirmPassword?.message}>
                            {(f) => <PasswordInput id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} placeholder="Confirm your password" autoComplete="new-password" {...register('confirmPassword')} />}
                        </Field>

                        <Button type="submit" size="lg" fullWidth loading={isSubmitting} loadingText="Creating Account…" className="mt-1">
                            Create Account
                        </Button>
                    </form>
                </div>

                <p className="mt-6 text-center text-sm text-muted">
                    Already have an account?{' '}
                    <Link href="/login" className="font-semibold text-brand hover:text-brand-strong">Login</Link>
                </p>
            </div>
        </div>
    );
};

export default Register;
