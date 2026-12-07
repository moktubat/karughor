import { isAxiosError } from 'axios';

/**
 * MED-13: the ONE place that turns an API error into text for the user.
 *
 * The backend always answers errors as
 *   { success: false, error: { message, statusCode, details?, requestId? } }
 * (MED-06). Several screens read `response.data.message` instead, which is
 * always empty, so users saw generic fallbacks instead of the real reason.
 */
type ApiErrorBody = {
    error?: { message?: string; details?: { field?: string; message?: string }[] };
    message?: string;
};

export function getApiErrorMessage(err: unknown, fallback: string): string {
    if (!isAxiosError<ApiErrorBody>(err)) return fallback;
    if (!err.response) return 'Cannot reach the server. Please check your connection and try again.';

    const body = err.response.data;
    const error = body?.error;
    // For a validation failure, the first field message says what to fix.
    if (error?.message === 'Validation failed' && error.details?.[0]?.message) return error.details[0].message;
    if (error?.message) return error.message;
    // Older shape still used by the "route not found" handler.
    if (typeof body?.message === 'string' && body.message) return body.message;
    return fallback;
}
