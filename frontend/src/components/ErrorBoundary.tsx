import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Something went wrong.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-lg bg-surface-container-low border border-error/50 p-6 flex flex-col gap-4">
            <span className="font-mono text-label-sm text-error">APPLICATION ERROR</span>
            <h1 className="font-headline text-headline-md text-on-surface">
              Unable to load this section
            </h1>
            <p className="font-body text-sm text-on-surface-variant break-words">
              Something went wrong while loading this page. Please reload and try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="self-start min-h-[40px] px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
