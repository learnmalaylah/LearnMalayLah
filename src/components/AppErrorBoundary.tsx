import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected application error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('LearnMalayLah UI error boundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="container-narrow" style={{ padding: '48px 20px' }}>
          <div className="card-elevated card-padded">
            <h1 style={{ fontSize: '1.5rem', marginBottom: '10px' }}>Something went wrong</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
              LearnMalayLah hit an unexpected display error: {this.state.message}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.assign('/')}
            >
              Reload LearnMalayLah
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
