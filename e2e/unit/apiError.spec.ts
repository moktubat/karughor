/**
 * MED-13 unit test for getApiErrorMessage (no browser needed; runs with the
 * Playwright test runner so no extra test tool is installed).
 */
import { test, expect } from '@playwright/test';
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { getApiErrorMessage } from '../../src/lib/apiError';

const response = (status: number, data: unknown): AxiosResponse =>
    ({ status, statusText: '', headers: {}, config: { headers: new AxiosHeaders() }, data }) as AxiosResponse;
const axiosError = (res?: AxiosResponse) => new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, res);

test.describe('getApiErrorMessage', () => {
    test('reads the backend error shape', () => {
        const err = axiosError(response(400, { success: false, error: { message: 'Current password is incorrect', statusCode: 400 } }));
        expect(getApiErrorMessage(err, 'fallback')).toBe('Current password is incorrect');
    });

    test('shows the first field message for a validation failure', () => {
        const err = axiosError(response(400, {
            success: false,
            error: { message: 'Validation failed', statusCode: 400, details: [{ field: 'newPassword', message: 'Password must be at least 8 characters' }] },
        }));
        expect(getApiErrorMessage(err, 'fallback')).toBe('Password must be at least 8 characters');
    });

    test('rate-limit messages come through', () => {
        const err = axiosError(response(429, { success: false, error: { message: 'Too many login attempts. Please try again in 15 minutes.', statusCode: 429 } }));
        expect(getApiErrorMessage(err, 'fallback')).toContain('Too many login attempts');
    });

    test('falls back to the older top-level message, then to the fallback', () => {
        expect(getApiErrorMessage(axiosError(response(404, { success: false, message: 'Route not found' })), 'fb')).toBe('Route not found');
        expect(getApiErrorMessage(axiosError(response(500, {})), 'fb')).toBe('fb');
        expect(getApiErrorMessage(axiosError(response(500, 'plain text')), 'fb')).toBe('fb');
    });

    test('network failure and non-API errors', () => {
        expect(getApiErrorMessage(axiosError(undefined), 'fb')).toMatch(/Cannot reach the server/);
        expect(getApiErrorMessage(new Error('boom'), 'fb')).toBe('fb');
        expect(getApiErrorMessage(undefined, 'fb')).toBe('fb');
    });
});
