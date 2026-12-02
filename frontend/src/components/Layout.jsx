import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  ChevronDown,
  LogOut,
  Menu,
  PenLine,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';

function Header() {
  const { user, loading, logout } = useAuth();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const search = (event) => {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/?q=${encodeURIComponent(term)}` : '/');
    setMenuOpen(false);
  };

  const signOut = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="site-header">
      <div className="shell site-header__inner">
        <Link className="brand" to="/" aria-label="Margin home">
          <span className="brand__mark" aria-hidden="true">m.</span>
          <span className="brand__name">margin</span>
        </Link>

        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end onClick={() => setMenuOpen(false)}>
            Explore
          </NavLink>
          <NavLink to="/write" onClick={() => setMenuOpen(false)}>
            Write
          </NavLink>
          <NavLink to="/me?tab=saved" onClick={() => setMenuOpen(false)}>
            <Bookmark size={15} aria-hidden="true" />
            Saved
          </NavLink>
        </nav>

        <form className="header-search" onSubmit={search} role="search">
          <Search size={16} aria-hidden="true" />
          <label className="sr-only" htmlFor="header-search-input">
            Search stories
          </label>
          <input
            id="header-search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search stories…"
          />
        </form>

        <div className="header-account">
          {loading ? (
            <span className="header-account__skeleton" aria-hidden="true" />
          ) : user ? (
            <details className="user-menu">
              <summary>
                <Avatar user={user} size={32} />
                <span className="user-menu__name">{user.name.split(' ')[0]}</span>
                <ChevronDown size={14} aria-hidden="true" />
              </summary>
              <div className="user-menu__panel">
                <Link to="/me">
                  <UserRound size={15} aria-hidden="true" /> My profile
                </Link>
                <Link to="/me?tab=saved">
                  <Bookmark size={15} aria-hidden="true" /> Saved posts
                </Link>
                <Link to="/write">
                  <PenLine size={15} aria-hidden="true" /> Write a story
                </Link>
                <button type="button" onClick={signOut}>
                  <LogOut size={15} aria-hidden="true" /> Log out
                </button>
              </div>
            </details>
          ) : (
            <>
              <Link className="header-login" to="/login">
                Log in
              </Link>
              <Link className="button button--primary button--small" to="/register">
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell site-footer__inner">
        <div>
          <Link className="brand" to="/">
            <span className="brand__mark" aria-hidden="true">m.</span>
            <span className="brand__name">margin</span>
          </Link>
          <p>A quiet place to read, write and keep the ideas that matter.</p>
        </div>
        <nav aria-label="Footer navigation">
          <Link to="/">Explore</Link>
          <Link to="/write">Write</Link>
          <Link to="/me">Your library</Link>
        </nav>
        <small>© {new Date().getFullYear()} Margin. Made for curious minds.</small>
      </div>
    </footer>
  );
}

export default function Layout() {
  return (
    <div className="app-shell">
      <Header />
      <main id="main-content">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
