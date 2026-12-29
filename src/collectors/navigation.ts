import { useMemo } from 'react';
import { useLocation, useNavigate, useSearchParams as useQuery } from 'react-router-dom';

export const usePathname = () => useLocation().pathname;
export const useSearchParams = () => useQuery()[0];
export function notFound(): never {
  throw new Error('Demo item unavailable');
}

export function useRouter() {
  const navigate = useNavigate();
  return useMemo(
    () => ({
      back: () => navigate(-1),
      push: (href: string) => navigate(href),
      replace: (href: string) => navigate(href, { replace: true }),
      prefetch: (_href: string) => {},
    }),
    [navigate],
  );
}
