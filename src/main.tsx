import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if ('serviceWorker' in navigator) {
  registerSW({ immediate: true });
  if (import.meta.env.DEV) {
    const warmDevCache = async () => {
      if (!navigator.onLine || !navigator.serviceWorker.controller) return;
      const origin = window.location.origin;
      const entries = performance
        .getEntriesByType('resource')
        .map((e) => e.name)
        .filter(
          (u) =>
            u.startsWith(origin) &&
            !u.includes('/api/') &&
            !u.includes('dev-sw.js'),
        );
      const uniqueUrls = Array.from(
        new Set([
          ...entries,
          `${origin}/@vite/client`,
          `${origin}/@vite-plugin-pwa/pwa-entry-point-loaded`,
        ]),
      );
      await Promise.allSettled(
        uniqueUrls.map((u) =>
          fetch(u, { mode: 'cors', credentials: 'same-origin' }),
        ),
      );
    };

    window.addEventListener('load', () => {
      void navigator.serviceWorker.ready.then(() => {
        window.setTimeout(() => {
          if (navigator.serviceWorker.controller) {
            void warmDevCache();
          } else {
            navigator.serviceWorker.addEventListener(
              'controllerchange',
              () => {
                void warmDevCache();
              },
              { once: true },
            );
          }
        }, 300);
      });
    });
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#090a0e] text-[#f3e9d6]">
          <h1 className="font-display-horror text-3xl font-bold mb-2">
            حدث خطأ غير متوقع
          </h1>
          <p className="text-sm text-[#bba98e] mb-4">
            يرجى إعادة تحميل الصفحة للمتابعة في لعبة بيت الجدة.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded border text-sm font-extrabold cursor-pointer bg-[#8a1c1c] border-[#d4a24c] text-[#fdf6ea]"
          >
            إعادة التحميل
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
