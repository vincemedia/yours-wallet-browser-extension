import { useMemo } from 'react';
import { useLocation, useNavigate, useSearchParams as useQuery } from 'react-router-dom';

export const usePathname = () => useLocation().pathname;
export const useSearchParams = () => useQuery()[0];
export function notFound(): never {
  throw new Error('Demo item unavailable');
}

export function useRouter() {
  const navigate = useNavigate();
  // The host tab's history is unrelated to the sandbox's MemoryRouter.
  const canGoBack = useLocation().state?.fromDemo === true;
  return useMemo(
    () => ({
      back: (fallback = '/market') => (canGoBack ? navigate(-1) : navigate(fallback, { replace: true })),
      push: (href: string) => navigate(href, { state: { fromDemo: true } }),
      replace: (href: string) => navigate(href, { replace: true, state: { fromDemo: canGoBack } }),
      prefetch: (_href: string) => {},
    }),
    [navigate, canGoBack],
  );
}
