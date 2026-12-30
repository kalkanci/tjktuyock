import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Beklenmeyen bir arayüz hatası oluştu.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('TJK AI ErrorBoundary:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B1310] text-[#E2EFE8] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-[32px] bg-[#16221D] border border-red-400/25 p-8 shadow-2xl animate-m3-pop text-center">
            <div className="w-16 h-16 mx-auto mb-5 rounded-[22px] bg-red-500/15 border border-red-400/30 flex items-center justify-center text-red-300">
              <AlertTriangle size={30} />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight mb-2">
              Uygulama Beklenmeyen Bir Hata Aldı
            </h1>
            <p className="text-sm text-[#A7BDB1] mb-6 leading-relaxed">
              {this.state.errorMessage}
            </p>
            <button
              onClick={this.handleReload}
              className="m3-pill-press inline-flex items-center justify-center gap-2 w-full py-3.5 px-6 rounded-full bg-emerald-400 text-[#003824] font-bold text-sm shadow-lg shadow-emerald-500/25"
            >
              <RotateCcw size={16} />
              Uygulamayı Yenile
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
