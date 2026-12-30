import React from 'react';
import { BrandMark } from './BrandMark';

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
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed.error) {
        readable = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'op'} on ${parsed.path})` : ''}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error): void {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#13100E] text-[#F5EFE4] flex items-center justify-center p-6">
          <div className="max-w-lg w-full studio-card rounded-2xl p-8 md:p-10 text-center space-y-6">
            <BrandMark size="md" className="mx-auto" />
            <div className="space-y-2">
              <h1 className="font-serif text-2xl font-medium tracking-tight text-[#F5EFE4]">
                Unable to load this view
              </h1>
              <p className="text-sm text-[#B5AA9B] leading-relaxed">
                {this.state.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-xl bg-[#CFA65B] text-[#13100E] text-sm font-medium hover:bg-[#DFBA74] transition-colors whitespace-nowrap"
            >
              Reload Gallery
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
