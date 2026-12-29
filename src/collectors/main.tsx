import { Component, lazy, Suspense, useLayoutEffect, type ComponentType, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { Motion } from './components/motion';
import { RouteFade } from './components/shell/route-fade';
import { Toaster } from './components/ui/sonner';
import { TooltipProvider } from './components/ui/tooltip';
import { YoursLoader } from './components/brand/animated-mark';
import { ThemeProvider } from './theme';
import AppLayout from './app/(app)/layout';
import Template from './app/(app)/template';
import MarketLayout from './app/(app)/market/layout';
import Link from './link';
import './app/globals.css';

import { getCollection } from './lib/data/collections';
import { CardSeries } from './components/collectible/collection-back';
import { useApp } from './lib/stores/app-store';
import { setHapticPreference } from './lib/haptic';

setHapticPreference(() => useApp.getState().haptics);

const pages = Object.entries(
  import.meta.glob<{ default: ComponentType<{ params: Readonly<Record<string, string | undefined>> }> }>(
    './app/**/page.tsx',
  ),
).map(([file, load]) => {
  const Page = lazy(load);
  return {
    path: file
      .replace(/^\.\/app(\/\(app\))?/, '')
      .replace('/page.tsx', '')
      .replace(/\[(\w+)\]/g, ':$1'),
    Screen: function Screen() {
      return <Page params={useParams()} />;
    },
  };
});

class DemoError extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div role="alert" className="p-8">
        This preview is unavailable.{' '}
        <Link className="underline" href="/market">
          Back to Catalog
        </Link>
      </div>
    ) : (
      this.props.children
    );
  }
}

function Demo() {
  const location = useLocation();
  useLayoutEffect(() => {
    if (location.state?.scroll !== false) window.scrollTo(0, 0);
  }, [location.pathname]);
  const content = (
    <DemoError key={location.pathname}>
      <Suspense fallback={<YoursLoader />}>
        <Routes>
          {pages.map(({ path, Screen }) => (
            <Route key={path} path={path} element={<Screen />} />
          ))}
          <Route
            path="/restore/*"
            element={
              <div className="p-6 text-center">
                <h1 className="text-xl font-bold">Restore a real wallet</h1>
                <p className="my-4">
                  Leave Demo with the button above to restore a wallet. Never enter recovery words in a demo.
                </p>
                <Link className="text-brand-ink" href="/decks">
                  Back to decks
                </Link>
              </div>
            }
          />
          <Route path="*" element={<Navigate to="/market" replace />} />
        </Routes>
      </Suspense>
    </DemoError>
  );
  if (/^\/(welcome|u\/)/.test(location.pathname)) return content;
  return (
    <AppLayout>
      <Template key={location.pathname}>
        {location.pathname.startsWith('/market') ? <MarketLayout>{content}</MarketLayout> : content}
      </Template>
    </AppLayout>
  );
}

createRoot(document.getElementById('demo')!).render(
  <MemoryRouter initialEntries={[location.hash.startsWith('#/') ? location.hash.slice(1) : '/market']}>
    <ThemeProvider>
      <Motion>
        <TooltipProvider>
          <CardSeries.Provider value={getCollection}>
            <Demo />
          </CardSeries.Provider>
        </TooltipProvider>
        <RouteFade />
      </Motion>
      <Toaster position="top-center" />
    </ThemeProvider>
  </MemoryRouter>,
);
