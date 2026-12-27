import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let msg = error.message || 'অপ্রত্যাশিত সমস্যা হয়েছে।';
    try {
      const parsed = JSON.parse(msg);
      if (parsed && parsed.error) {
        msg = String(parsed.error);
      }
    } catch {
      // plain error message
    }
    return { hasError: true, message: msg };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F8F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DCE4DA] rounded-2xl p-8 text-center">
            <h2 className="text-xl font-bold text-[#112217] mb-2">
              সাময়িক সমস্যা হয়েছে
            </h2>
            <p className="text-sm text-[#4A5F52] mb-6 leading-relaxed">
              {this.state.message.includes('Missing or insufficient permissions')
                ? 'এই কাজটি করার জন্য অনুগ্রহ করে আবার সাইন ইন করুন অথবা অনুমতি যাচাই করুন।'
                : 'পেজটি লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে রিলোড দিন।'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#0F7A2E] text-white text-sm font-semibold hover:bg-[#0A5820] transition-colors cursor-pointer"
            >
              পেজ রিলোড করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
