"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "./Button";

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error in component:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center p-8 bg-[var(--bg-surface)] border border-red-500/25 rounded-xl text-center shadow-xs">
          <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center mb-3">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
            {this.props.fallbackTitle || "An unexpected error occurred in this workbench view"}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mb-4 font-mono leading-relaxed">
            {this.state.error?.message || "The 3D component encountered an issue. Your file remains safe in browser memory."}
          </p>
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={() => this.setState({ hasError: false, error: undefined })}
          >
            Reset Workbench View
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
