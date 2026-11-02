import React from "react";
import { Logo } from "./ui";

class ErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center bg-bg px-6 text-center">
        <div className="max-w-sm">
          <div className="mx-auto mb-5 w-fit">
            <Logo size={48} />
          </div>
          <h1 className="display text-[34px]">Something went wrong</h1>
          <p className="mt-2 text-[15px] text-dim">Reload the page and try again.</p>
          {import.meta.env.DEV && (
            <pre className="mt-4 overflow-auto rounded-xl bg-paper p-3 text-left text-[11px] text-danger">
              {String(this.state.error?.stack || this.state.error)}
            </pre>
          )}
          <button onClick={() => window.location.reload()} className="btn btn-ink mt-6">
            Reload
          </button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
