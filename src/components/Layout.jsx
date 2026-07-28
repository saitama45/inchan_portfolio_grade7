import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { useProfile } from '../hooks/useProfile';
import { Link, NavLink, usePathname } from '../router';

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/profile', label: 'Profile' },
  { to: '/outputs', label: 'Outputs' },
];

export default function Layout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { profile, ready } = useProfile();
  const pathname = usePathname();
  const previousPathname = useRef(pathname);

  useEffect(() => {
    if (!ready) return;
    document.title = `${profile.name}'s Learning Journal`;
  }, [ready, profile.name]);

  useEffect(() => {
    setMenuOpen(false);
    const stayedWithinOutputs =
      previousPathname.current.startsWith('/outputs') && pathname.startsWith('/outputs');

    if (!stayedWithinOutputs) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    previousPathname.current = pathname;
  }, [pathname]);

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Link
            className="brand"
            to="/"
            aria-label={ready ? `${profile.name}'s Learning Journal home` : 'Learning Journal home'}
          >
            <span className="brand-mark">
              <Icon name="book" size={22} />
            </span>
            <span>
              <strong>
                {ready ? `${profile.shortName}'s` : <span className="skeleton-text skeleton-name" />}
              </strong>
              <small>learning journal</small>
            </span>
          </Link>

          <button
            aria-expanded={menuOpen}
            aria-label="Toggle navigation"
            className="menu-button"
            onClick={() => setMenuOpen((value) => !value)}
            type="button"
          >
            <Icon name={menuOpen ? 'close' : 'menu'} />
          </button>

          <nav aria-label="Primary navigation" className={menuOpen ? 'main-nav open' : 'main-nav'}>
            {navItems.map((item) => (
              <NavLink
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                end={item.end}
                key={item.to}
                to={item.to}
              >
                {item.label}
              </NavLink>
            ))}
            <Link className="button button-small button-ink manage-link" target="_blank" to="/manage">
              <Icon name="lock" size={16} />
              Manage
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content">
        {children}
      </main>

      <footer className="site-footer">
        <div>
          <span className="footer-mark">
            <Icon name="spark" size={18} />
          </span>
          <p>
            <strong>
              {ready ? `${profile.name}'s Learning Journal` : 'Learning Journal'}
            </strong>
            <span>A growing collection of ideas, effort, and achievement.</span>
          </p>
        </div>
        <Link to="/manage" target="_blank">
          Student sign in
        </Link>
      </footer>
    </div>
  );
}
