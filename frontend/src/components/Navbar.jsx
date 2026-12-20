import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <a className="brand" href="/" aria-label="TaskFlow home">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor" opacity=".15" /><path d="M7 12.5l3.2 3.2L17 8.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span>TaskFlow</span>
        </a>
        <nav className="nav-right" aria-label="Account">
          {user && <span className="nav-user" title={user.email}>{user.name}</span>}
          <button type="button" className="btn btn-ghost" onClick={logout}>Log out</button>
        </nav>
      </div>
    </header>
  );
}
