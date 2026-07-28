import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const RouterContext = createContext(null);

export function RouterProvider({ children }) {
  const [pathname, setPathname] = useState(window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const value = useMemo(
    () => ({
      pathname,
      navigate(to) {
        if (to === pathname) return;
        window.history.pushState({}, '', to);
        setPathname(to);
      },
    }),
    [pathname],
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function usePathname() {
  return useContext(RouterContext).pathname;
}

export function Link({ to, target, onClick, children, ...props }) {
  const router = useContext(RouterContext);

  const handleClick = (event) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      target === '_blank' ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    router.navigate(to);
  };

  return (
    <a {...props} href={to} onClick={handleClick} target={target}>
      {children}
    </a>
  );
}

export function NavLink({ to, end = false, className = '', children, ...props }) {
  const pathname = usePathname();
  const isActive = end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
  const resolvedClassName =
    typeof className === 'function' ? className({ isActive }) : `${className}${isActive ? ' active' : ''}`;

  return (
    <Link {...props} className={resolvedClassName.trim()} to={to}>
      {children}
    </Link>
  );
}
