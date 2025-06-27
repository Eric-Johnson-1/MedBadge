"use client";

import { Component, type PropsWithChildren, type ReactNode } from "react";

interface ErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
}

interface ErrorBoundaryProps extends PropsWithChildren {
    /** Optional custom fallback UI */
    fallback?: ReactNode;
}

/**
 * React Error Boundary — catches unhandled errors in the component tree
 * and displays a fallback UI instead of crashing the entire page.
 *
 * Wraps critical sections (wallet interactions, on-chain reads, API calls)
 * to gracefully handle failures.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
        // Log error for monitoring — replace with structured logging in production
        console.error("[ErrorBoundary] Caught error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            // Custom fallback or default error UI
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <div
                    style={{
                        padding: "2rem",
                        textAlign: "center",
                        background: "rgba(255, 59, 48, 0.08)",
                        borderRadius: "12px",
                        border: "1px solid rgba(255, 59, 48, 0.2)",
                        margin: "1rem",
                    }}
                >
                    <h2 style={{ color: "#ff3b30", fontSize: "1.25rem", marginBottom: "0.5rem" }}>
                        Something went wrong
                    </h2>
                    <p style={{ color: "#888", fontSize: "0.9rem", marginBottom: "1rem" }}>
                        {this.state.error?.message || "An unexpected error occurred"}
                    </p>
                    <button
                        onClick={() => this.setState({ hasError: false, error: null })}
                        style={{
                            padding: "0.5rem 1.5rem",
                            borderRadius: "8px",
                            border: "1px solid rgba(255, 255, 255, 0.1)",
                            background: "rgba(255, 255, 255, 0.05)",
                            color: "#fff",
                            cursor: "pointer",
                            fontSize: "0.9rem",
                        }}
                    >
                        Try Again
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
