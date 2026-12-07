'use client';

import React, { ErrorInfo, ReactNode } from 'react';
import { FaExclamationTriangle } from 'react-icons/fa';
import { Button, LinkButton } from '@/components/ui/Button';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = {
            hasError: false,
            message: '',
        };
    }

    static getDerivedStateFromError(error: Error): State {
        return {
            hasError: true,
            message: error.message || 'Something went wrong',
        };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error('[ErrorBoundary]', error, info);
    }

    handleRefresh = () => {
        this.setState({ hasError: false, message: '' });
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            return (
                <div role="alert" className="min-h-screen bg-canvas flex items-center justify-center px-4">
                    <div className="max-w-md w-full text-center rounded-dialog border border-line bg-surface p-8 shadow-raised">
                        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500">
                            <FaExclamationTriangle className="h-6 w-6" aria-hidden />
                        </div>

                        <h1 className="text-2xl font-semibold tracking-tight text-ink mb-2">
                            Something went wrong
                        </h1>

                        <p className="text-ink-soft mb-1 text-sm break-words">
                            {this.state.message}
                        </p>

                        <p className="text-muted mb-7 text-sm">
                            Try refreshing the page or go back home.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                            <Button size="lg" onClick={this.handleRefresh}>
                                Refresh Page
                            </Button>
                            <LinkButton href="/" size="lg" variant="secondary">
                                Go Home
                            </LinkButton>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}