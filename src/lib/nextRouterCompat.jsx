'use client';

import NextLink from 'next/link';
import {
  useRouter,
  usePathname,
  useParams as useNextParams,
  useSearchParams as useNextSearchParams,
} from 'next/navigation';
import { useCallback } from 'react';

export function Link({ to, href, replace, ...props }) {
  return <NextLink href={href ?? to ?? '/'} replace={replace} {...props} />;
}

export function NavLink({ to, href, end, className, children, ...props }) {
  const pathname = usePathname() || '/';
  const target = href ?? to ?? '/';
  const isActive = end ? pathname === target : pathname === target || (target !== '/' && pathname.startsWith(target + '/'));
  const resolvedClass = typeof className === 'function' ? className({ isActive }) : className;
  return (
    <NextLink href={target} className={resolvedClass} {...props}>
      {children}
    </NextLink>
  );
}

export function useNavigate() {
  const router = useRouter();
  return useCallback(
    (to, opts = {}) => {
      let url = typeof to === 'string' ? to : '/';
      if (opts?.state?.from && !url.includes('from=')) {
        const sep = url.includes('?') ? '&' : '?';
        url = `${url}${sep}from=${encodeURIComponent(opts.state.from)}`;
      }
      if (opts?.replace) router.replace(url);
      else router.push(url);
    },
    [router]
  );
}

export function useParams() {
  return useNextParams() || {};
}

export function useSearchParams() {
  const sp = useNextSearchParams();
  const router = useRouter();
  const pathname = usePathname() || '/';

  const setSearchParams = useCallback(
    (next) => {
      const params =
        next instanceof URLSearchParams
          ? next
          : new URLSearchParams(next || {});
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname]
  );

  return [sp, setSearchParams];
}

export function useLocation() {
  const pathname = usePathname() || '/';
  const sp = useNextSearchParams();
  const qs = sp ? sp.toString() : '';
  return {
    pathname,
    search: qs ? `?${qs}` : '',
    state: { from: sp?.get('from') || '' },
  };
}
