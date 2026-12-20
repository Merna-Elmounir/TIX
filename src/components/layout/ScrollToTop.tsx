'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from '@/i18n/navigation';

export function ScrollToTop() {
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;

      if (!window.location.hash) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;

        const timer = setTimeout(() => {
          if (!window.location.hash && (window.scrollY > 0 || document.documentElement.scrollTop > 0)) {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
            document.documentElement.scrollTop = 0;
            document.body.scrollTop = 0;
          }
        }, 50);

        return () => clearTimeout(timer);
      }
    }
  }, [pathname]);

  return null;
}
