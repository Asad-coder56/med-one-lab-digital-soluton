import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 text-center">
          <h1 className="font-display text-3xl font-bold text-brand-dark">Something went wrong</h1>
          <p className="mt-2 max-w-md text-sm text-ink/70">
            We encountered an unexpected error. Please reload the page or contact Med One Lab at 0321-4790619.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
