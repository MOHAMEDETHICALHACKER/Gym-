import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    let display = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(display) as { error?: string; path?: string };
      if (parsed.error) {
        display = parsed.path ? `${parsed.error} (path: ${parsed.path})` : parsed.error;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: display };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-xl border border-[#262626] bg-[#111111] p-8 text-center">
            <AlertTriangle className="h-10 w-10 text-[#FFD400] mx-auto mb-4" />
            <h1 className="font-display text-3xl font-bold">Something went wrong</h1>
            <p className="mt-3 text-sm text-[#A3A3A3] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="mt-6 rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-semibold text-[#050505] hover:bg-[#E6BF00] transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
