import React from 'react';
import { MaterialIcon } from './BrandMark';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('PeerBridge ErrorBoundary caught error:', error, info);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      let friendlyDetail = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed?.error) {
          friendlyDetail = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'op'} on ${parsed.path})` : ''}`;
        }
      } catch {
        // Plain error string
      }

      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-surface-container-lowest rounded-card border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-3 text-error">
              <MaterialIcon name="error_outline" className="text-[28px]" />
              <h1 className="font-headline text-headline-sm text-deep-navy">
                Unable to complete that action
              </h1>
            </div>
            <p className="font-body text-body-md text-on-surface-variant">
              PeerBridge encountered a Firebase or session error while syncing your campus data.
            </p>
            <div className="p-3 rounded-DEFAULT bg-surface-container-low border border-outline-variant font-mono text-mono-md text-on-surface break-words">
              {friendlyDetail}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.hash = '#landing';
                  this.handleReset();
                }}
                className="px-4 py-2 rounded-DEFAULT bg-surface-container-low border border-outline-variant text-deep-navy font-label text-label-lg hover:bg-surface-container-high transition-colors cursor-pointer"
              >
                Return Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
