'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { FaCheck, FaArrowLeft } from 'react-icons/fa';
import api from '@/lib/api';
import { PASSWORD_HINT, passwordRules } from '@/lib/validation/password';
import { useToast } from '@/providers/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import { Alert, Breadcrumbs, Button, Field, Input, LinkButton, PasswordInput, cn } from '@/components/ui';

type Step = 'phone' | 'otp' | 'done';
type PhoneForm = { phone: string };
type ResetForm = { otp: string; newPassword: string; confirmPassword: string };

const STEPS: { id: Step; label: string }[] = [
    { id: 'phone', label: 'Phone' },
    { id: 'otp', label: 'Verify' },
    { id: 'done', label: 'Done' },
];

/** 1 — 2 — 3 progress for the reset flow. */
const StepIndicator = ({ step }: { step: Step }) => {
    const current = STEPS.findIndex((s) => s.id === step);
    return (
        <ol className="flex items-center justify-center gap-2 mb-6" aria-label="Progress">
            {STEPS.map((s, i) => (
                <li key={s.id} className="flex items-center gap-2">
                    <span
                        aria-current={i === current ? 'step' : undefined}
                        className={cn(
                            'flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-200',
                            i < current ? 'bg-brand text-white' : i === current ? 'bg-brand-soft text-brand-strong ring-1 ring-brand/40' : 'bg-canvas text-muted ring-1 ring-line',
                        )}
                    >
                        {i < current ? <FaCheck className="h-3 w-3" /> : i + 1}
                    </span>
                    <span className={cn('text-xs font-medium', i === current ? 'text-ink' : 'text-muted')}>{s.label}</span>
                    {i < STEPS.length - 1 && <span aria-hidden className={cn('h-px w-6 sm:w-10', i < current ? 'bg-brand' : 'bg-line')} />}
                </li>
            ))}
        </ol>
    );
};

const ForgotPassword = () => {
    const [step, setStep] = useState<Step>('phone');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const { showSuccess, showError } = useToast();

    const {
        register: rPhone,
        handleSubmit: handlePhone,
        formState: { errors: ePhone },
    } = useForm<PhoneForm>({ defaultValues: { phone: '' } });

    const {
        register: rReset,
        handleSubmit: handleReset,
        watch,
        formState: { errors: eReset },
    } = useForm<ResetForm>();

    const onPhoneSubmit = async (data: PhoneForm) => {
        setLoading(true);
        setError('');

        try {
            await api.post('/auth/forgot-password', { phone: data.phone });

            setPhone(data.phone);
            setStep('otp');

            // The server answers the same way for every phone (MED-03), so do not
            // claim that a code was definitely sent.
            showSuccess('Request received. Check your email for the code.');
        } catch (err: any) {
            const message =
                getApiErrorMessage(err, 'Something went wrong. Please try again.');

            setError(message);

            showError(message);
        } finally {
            setLoading(false);
        }
    };

    const onResetSubmit = async (data: ResetForm) => {
        setLoading(true);
        setError('');

        try {
            await api.post('/auth/reset-password', {
                phone,
                otp: data.otp,
                newPassword: data.newPassword,
            });

            setStep('done');

            showSuccess('Password reset successfully!');
        } catch (err: any) {
            const message =
                getApiErrorMessage(err, 'Invalid or expired OTP. Please try again.');
            setError(message);

            showError(message);
        } finally {
            setLoading(false);
        }
    };

    const card = 'bg-surface border border-line rounded-dialog p-6 sm:p-8 shadow-raised animate-fade-in';

    return (
        <div className="bg-canvas w-full min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
            <div className="max-w-md w-full">
                <Breadcrumbs className="mb-6" items={[{ label: 'Home', href: '/' }, { label: 'Login', href: '/login' }, { label: 'Forgot Password' }]} />

                <StepIndicator step={step} />

                {/* ── Step 1: Enter phone ── */}
                {step === 'phone' && (
                    <div className={card}>
                        <h1 className="text-2xl font-semibold tracking-tight text-ink text-center">Forgot Password?</h1>
                        <p className="mt-2 mb-6 text-center text-sm text-muted">
                            Enter your registered phone number. We&apos;ll send a 6-digit OTP to your registered email address.
                        </p>

                        {error && <Alert tone="danger" role="alert" className="mb-5">{error}</Alert>}

                        <form onSubmit={handlePhone(onPhoneSubmit)} className="flex flex-col gap-5">
                            <Field label="Phone Number" error={ePhone.phone?.message}>
                                {(f) => (
                                    <Input
                                        id={f.id}
                                        aria-describedby={f.describedBy}
                                        invalid={f.invalid}
                                        type="tel"
                                        inputMode="tel"
                                        autoComplete="tel"
                                        placeholder="01XXXXXXXXX"
                                        {...rPhone('phone', {
                                            required: 'Phone number is required',
                                            pattern: { value: /^[0-9+\-\s()]+$/, message: 'Invalid phone format' },
                                            minLength: { value: 10, message: 'Must be at least 10 digits' },
                                        })}
                                    />
                                )}
                            </Field>

                            <Alert tone="info">
                                OTP will be sent to the email address linked to your account. Make sure you added an email during registration.
                            </Alert>

                            <Button type="submit" size="lg" fullWidth loading={loading} loadingText="Sending OTP...">
                                Send OTP
                            </Button>

                            <Link href="/login" className="inline-flex items-center justify-center gap-2 h-10 text-sm text-muted hover:text-brand transition-colors">
                                <FaArrowLeft className="h-3 w-3" /> Back to Login
                            </Link>
                        </form>
                    </div>
                )}

                {/* ── Step 2: Enter OTP + new password ── */}
                {step === 'otp' && (
                    <div className={card}>
                        <h1 className="text-2xl font-semibold tracking-tight text-ink text-center">Enter OTP</h1>

                        <p className="mt-2 text-center text-sm text-muted">
                            If this phone number belongs to an account with an email address, we&apos;ve sent a 6-digit code to that email.
                        </p>

                        <p className="mt-1 mb-6 text-center text-xs text-muted">
                            Check your inbox and spam folder. The code expires in 10 minutes. No email? Contact support.
                        </p>

                        {error && <Alert tone="danger" role="alert" className="mb-5">{error}</Alert>}

                        <form onSubmit={handleReset(onResetSubmit)} className="flex flex-col gap-5">
                            <Field label="6-Digit OTP" error={eReset.otp?.message}>
                                {(f) => (
                                    <Input
                                        id={f.id}
                                        aria-describedby={f.describedBy}
                                        invalid={f.invalid}
                                        type="text"
                                        placeholder="123456"
                                        maxLength={6}
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        className="text-center tracking-[0.5em] font-mono text-xl"
                                        {...rReset('otp', {
                                            required: 'OTP is required',
                                            pattern: { value: /^\d{6}$/, message: 'OTP must be exactly 6 digits' },
                                        })}
                                    />
                                )}
                            </Field>

                            <Field label="New Password" error={eReset.newPassword?.message} hint={PASSWORD_HINT}>
                                {(f) => (
                                    <PasswordInput
                                        id={f.id}
                                        aria-describedby={f.describedBy}
                                        invalid={f.invalid}
                                        autoComplete="new-password"
                                        placeholder={PASSWORD_HINT}
                                        {...rReset('newPassword', passwordRules)}
                                    />
                                )}
                            </Field>

                            <Field label="Confirm Password" error={eReset.confirmPassword?.message}>
                                {(f) => (
                                    <PasswordInput
                                        id={f.id}
                                        aria-describedby={f.describedBy}
                                        invalid={f.invalid}
                                        autoComplete="new-password"
                                        placeholder="Re-enter new password"
                                        {...rReset('confirmPassword', {
                                            required: 'Please confirm your password',
                                            validate: (val) =>
                                                val === watch('newPassword') || 'Passwords do not match',
                                        })}
                                    />
                                )}
                            </Field>

                            <Button type="submit" size="lg" fullWidth loading={loading} loadingText="Resetting...">
                                Reset Password
                            </Button>

                            <Button variant="ghost" fullWidth onClick={() => { setStep('phone'); setError(''); }} leftIcon={<FaArrowLeft className="h-3 w-3" />}>
                                Wrong number? Go back
                            </Button>
                        </form>
                    </div>
                )}

                {/* ── Step 3: Done ── */}
                {step === 'done' && (
                    <div className={cn(card, 'text-center')}>
                        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
                            <FaCheck className="h-7 w-7 text-emerald-600" />
                        </div>
                        <h1 className="text-2xl font-semibold tracking-tight text-ink">Password Reset!</h1>
                        <p className="mt-2 mb-6 text-sm text-muted">
                            Your password has been reset successfully. You can now log in with your new password.
                        </p>
                        <LinkButton href="/login" size="lg" fullWidth>Back to Login</LinkButton>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ForgotPassword;
