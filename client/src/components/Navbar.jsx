
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const AI_HELPER_EVENT = 'ai-helper:toggle';

const LINKS_BY_ROLE = {
  PATIENT: [{ to: '/dashboard', label: 'My dashboard' }],
  DOCTOR: [{ to: '/doctor/queue', label: 'Patient queue' }],
  ADMIN: [
    { to: '/admin/doctors', label: 'Doctors' },
    { to: '/admin/departments', label: 'Departments' },
    { to: '/admin/payments', label: 'Payments' },
  ],
};

const sparkleIcon = (
  <path
    strokeLinecap="round"
    strokeLinejoin="round"
    d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 00-3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
  />
);

function BrandMark() {
  return (
    <span className="premium-brand-mark" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M12 4v16M4 12h16" />
      </svg>
    </span>
  );
}

function ChevronIcon({ open = false }) {
  return (
    <svg
      className={`h-4 w-4 transition-transform duration-200 ${
        open ? 'rotate-180' : ''
      }`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 17l5-5-5-5M15 12H3" />
      <path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {sparkleIcon}
    </svg>
  );
}

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const userMenuRef = useRef(null);

  const isAuthenticated = !!user;
  const showAiHelper = user?.role === 'PATIENT';

  const navLinks = [
    { to: '/', label: 'Home', end: true },
    { to: '/prescriptions/verify', label: 'Verify prescription' },
    ...(user ? LINKS_BY_ROLE[user.role] ?? [] : []),
  ];

  // Close menus whenever the user navigates to another page.
  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  // Close the desktop account menu when clicking outside or pressing Escape.
  useEffect(() => {
    if (!userMenuOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target)
      ) {
        setUserMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [userMenuOpen]);

  const handleLogout = () => {
    setUserMenuOpen(false);
    setMobileOpen(false);
    logout();
  };

  const openAiHelper = () => {
    window.dispatchEvent(new Event(AI_HELPER_EVENT));
  };

  const initials = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U';

  return (
    <header className="premium-navbar print:hidden">
      <div className="premium-navbar-inner">
        {/* Brand */}
        <Link to="/" className="premium-brand" aria-label="MedConnect Hospital home">
          <BrandMark />
          <span className="premium-brand-copy">
            <strong>MedConnect Hospital</strong>
            <small>Online healthcare services</small>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className="premium-nav-links" aria-label="Main">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `premium-nav-link ${isActive ? 'active' : ''}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="premium-navbar-actions">
          {showAiHelper && (
            <button
              type="button"
              onClick={openAiHelper}
              className="premium-ai-button"
              aria-label="Open AI assistant"
            >
              <SparkleIcon />
              <span>AI Helper</span>
            </button>
          )}

          {loading ? (
            <div className="navbar-loading-placeholder" aria-label="Loading account" />
          ) : isAuthenticated ? (
            <div className="premium-user-menu" ref={userMenuRef}>
              <button
                type="button"
                className={`premium-user-trigger ${
                  userMenuOpen ? 'is-open' : ''
                }`}
                onClick={() => setUserMenuOpen((open) => !open)}
                aria-expanded={userMenuOpen}
                aria-haspopup="true"
              >
                <span className="premium-avatar">{initials}</span>

                <span className="premium-user-summary">
                  <strong>{user.name}</strong>
                  <small>{user.role?.toLowerCase()}</small>
                </span>

                <ChevronIcon open={userMenuOpen} />
              </button>

              {userMenuOpen && (
                <div className="premium-user-dropdown">
                  <div className="premium-dropdown-profile">
                    <span className="premium-avatar premium-avatar-large">
                      {initials}
                    </span>
                    <span>
                      <strong>{user.name}</strong>
                      <small>{user.email}</small>
                    </span>
                  </div>

                  <div className="premium-dropdown-role">
                    {user.role?.toLowerCase()} account
                  </div>

                  <button
                    type="button"
                    className="premium-logout-button"
                    onClick={handleLogout}
                  >
                    <LogoutIcon />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="premium-auth-actions">
              <Link to="/login" className="premium-login-link">
                Sign in
              </Link>

              <Link to="/register" className="premium-register-link">
                Get started
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </Link>
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            className="premium-mobile-toggle"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="premium-mobile-menu"
          >
            {mobileOpen ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      <div
        id="premium-mobile-menu"
        className={`premium-mobile-menu ${
          mobileOpen ? 'is-open' : ''
        }`}
        aria-hidden={!mobileOpen}
      >
        <nav className="premium-mobile-nav" aria-label="Mobile">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `premium-mobile-link ${isActive ? 'active' : ''}`
              }
            >
              {link.label}
            </NavLink>
          ))}

          {showAiHelper && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openAiHelper();
              }}
              className="premium-mobile-ai-button"
            >
              <SparkleIcon />
              Open AI Helper
            </button>
          )}

          {!loading && (
            <div className="premium-mobile-account">
              {isAuthenticated ? (
                <>
                  <div className="premium-mobile-profile">
                    <span className="premium-avatar">{initials}</span>
                    <span>
                      <strong>{user.name}</strong>
                      <small>{user.email}</small>
                    </span>
                  </div>

                  <button
                    type="button"
                    className="premium-mobile-logout"
                    onClick={handleLogout}
                  >
                    <LogoutIcon />
                    Sign out
                  </button>
                </>
              ) : (
                <div className="premium-mobile-auth">
                  <Link
                    to="/login"
                    className="premium-mobile-login"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="premium-mobile-register"
                  >
                    Create account
                  </Link>
                </div>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
