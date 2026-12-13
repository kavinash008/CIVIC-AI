import React from "react";

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  onReset?: () => void;
}

export interface ErrorBoundaryState {
  hasError: boolean;
  retryCount: number;
}

/**
 * Reusable React Error Boundary that catches render and lazy-chunk errors
 * without exposing stack traces or sensitive data to end users.
 */
export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      retryCount: 0,
    };
  }

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    // Log only the error name/message safely without rendering stack traces in UI
    console.error("CIVIC AI UI ErrorBoundary caught an error:", error?.name || "Error");
  }

  handleRetry = (): void => {
    this.setState((prev) => ({
      hasError: false,
      retryCount: prev.retryCount + 1,
    }));
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      const title =
        this.props.fallbackTitle || "Unable to Load This View";
      const message =
        this.props.fallbackMessage ||
        "A display or network loading error occurred. Your locally saved complaints remain safe on this device.";

      return (
        <div
          role="alert"
          className="flex-1 flex items-center justify-center p-6 bg-[#080c14] text-white"
        >
          <div className="max-w-md w-full rounded-2xl border border-white/15 bg-slate-900/90 p-6 text-center shadow-xl space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-orange-500/15 border border-orange-500/40 flex items-center justify-center text-orange-400">
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                error_outline
              </span>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-white">{title}</h2>
              <p className="text-xs text-white/70 leading-relaxed">{message}</p>
            </div>
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-base" aria-hidden="true">
                refresh
              </span>
              Retry
            </button>
          </div>
        </div>
      );
    }

    return <React.Fragment key={this.state.retryCount}>{this.props.children}</React.Fragment>;
  }
}
