import { z } from 'zod';

/**
 * MED-04: the one password policy, shared by every form that sets a password.
 * Mirrors karughor-backend/src/middleware/password.policy.ts — keep them equal.
 */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
const STRENGTH = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
export const PASSWORD_HINT = `At least ${PASSWORD_MIN} characters, with uppercase, lowercase and a number`;

/** For zod (zodResolver) forms. */
export const passwordSchema = z
    .string()
    .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters`)
    .max(PASSWORD_MAX, `Password must be at most ${PASSWORD_MAX} characters`)
    .regex(STRENGTH, 'Must contain uppercase, lowercase, and a number');

/** For react-hook-form `register(name, rules)` forms. */
export const passwordRules = {
    required: 'New password is required',
    validate: (value: string) => {
        const result = passwordSchema.safeParse(value);
        return result.success || result.error.issues[0].message;
    },
};
