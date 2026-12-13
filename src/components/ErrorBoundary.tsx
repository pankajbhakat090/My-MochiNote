import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
  isPermissionError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '', isPermissionError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    const raw = error?.message || 'An unexpected error occurred.';
    let friendly = raw;
    let isPerm = false;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.error === 'string') {
        friendly = parsed.error;
        isPerm =
          parsed.error.toLowerCase().includes('permission') ||
          parsed.error.toLowerCase().includes('insufficient');
      }
    } catch {
      isPerm = raw.toLowerCase().includes('permission');
    }
    return {
      hasError: true,
      errorMessage: friendly,
      isPermissionError: isPerm,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('MochiNote ErrorBoundary caught:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '', isPermissionError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBF8F4] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-[#E7DFD7] rounded-2xl p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF0F3] text-[#9E4463] flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#2E2624] mb-2">
              {this.state.isPermissionError ? 'Cloud Sync Access Needed' : 'Something went awry'}
            </h1>
            <p className="text-sm text-[#6B5E59] leading-relaxed mb-6">
              {this.state.isPermissionError
                ? 'Please sign in with a verified Google account to read and sync your private notebook.'
                : this.state.errorMessage}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#9E4463] text-white text-sm font-medium hover:bg-[#873853] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-xl border border-[#E0D6CE] text-[#4A3F3B] text-sm font-medium hover:bg-[#F7F2EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
