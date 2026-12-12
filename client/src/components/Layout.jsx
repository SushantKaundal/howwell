import { useEffect } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { BRAND } from '../config/brand.js';
import { trackPageView } from '../lib/analytics.js';

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => trackPageView(pathname), [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-4">
        <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-violet-deep">
          <img src="/favicon.svg" alt="" className="size-8" width="32" height="32" />
          {BRAND.name}
        </Link>
        {pathname !== '/create' && (
          <Link to="/create" className="rounded-full bg-violet-soft px-4 py-2 text-sm font-semibold text-violet-deep hover:bg-violet-brand hover:text-white">
            Create quiz
          </Link>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-4 pb-12">
        <Outlet />
      </main>
      <footer className="mx-auto w-full max-w-2xl px-4 py-6 text-center text-sm text-ink-soft">
        <nav className="flex justify-center gap-5" aria-label="Legal">
          <Link to="/privacy" className="hover:text-violet-deep hover:underline">Privacy</Link>
          <Link to="/terms" className="hover:text-violet-deep hover:underline">Terms</Link>
        </nav>
        <p className="mt-2">
          © {new Date().getFullYear()} {BRAND.name}. Just for fun.
        </p>
      </footer>
      <ScrollRestoration />
    </div>
  );
}
