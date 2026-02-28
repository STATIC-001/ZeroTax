import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';

export default function Layout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `nav-link ${isActive ? 'active' : ''}`;

  return (
    <div className="layout">
      <header className="header">
        <div className="header-inner">
          <NavLink to="/" className="logo">
            <span className="logo-text">ZeroTax</span>
          </NavLink>
          <nav className="nav">
            <NavLink to="/" end className={navClass}>Dashboard</NavLink>
            <NavLink to="/crypto" className={navClass}>Crypto</NavLink>
            <NavLink to="/stocks" className={navClass}>Stocks</NavLink>
            <NavLink to="/tax" className={navClass}>Tax</NavLink>
            <span className="pro-badge" title="Pro features coming soon">Pro</span>
          </nav>
          <div className="header-actions">
            <span className="user-email">{user?.email}</span>
            <button type="button" className="btn btn-ghost" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="main">
        <motion.div
          className="main-inner"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          <Outlet />
        </motion.div>
      </main>
      <style>{`
        .layout { min-height: 100vh; display: flex; flex-direction: column; }
        .header {
          background: var(--bg-elevated);
          border-bottom: 1px solid var(--border);
          position: sticky; top: 0; z-index: 50;
        }
        .header-inner {
          max-width: 1200px; margin: 0 auto; padding: 0.75rem 1rem;
          display: flex; align-items: center; gap: 1rem; flex-wrap: wrap;
        }
        .logo { color: var(--text); font-weight: 700; font-size: 1.25rem; }
        .logo-text { color: var(--accent); }
        .nav {
          display: flex; align-items: center; gap: 0.25rem; flex: 1;
          justify-content: center;
        }
        .nav-link {
          padding: 0.5rem 0.75rem; border-radius: var(--radius-sm);
          color: var(--text-muted); font-weight: 500; font-size: 0.9rem;
          transition: color 0.15s, background 0.15s;
        }
        .nav-link:hover { color: var(--text); background: var(--bg-card); }
        .nav-link.active { color: var(--accent); background: rgba(34, 197, 94, 0.1); }
        .pro-badge {
          background: linear-gradient(135deg, var(--pro), #7c3aed);
          color: #fff; font-size: 0.7rem; font-weight: 600;
          padding: 0.2rem 0.5rem; border-radius: 6px;
          text-transform: uppercase; letter-spacing: 0.05em;
        }
        .header-actions {
          display: flex; align-items: center; gap: 0.75rem;
        }
        .user-email { font-size: 0.8rem; color: var(--text-muted); max-width: 160px; overflow: hidden; text-overflow: ellipsis; }
        .btn { border: none; padding: 0.5rem 0.75rem; border-radius: var(--radius-sm); font-weight: 500; }
        .btn-ghost { background: transparent; color: var(--text-muted); }
        .btn-ghost:hover { background: var(--bg-card); color: var(--text); }
        .main { flex: 1; padding: 1rem; }
        .main-inner { max-width: 1200px; margin: 0 auto; }
        @media (max-width: 640px) {
          .nav { order: 3; width: 100%; justify-content: flex-start; overflow-x: auto; padding-bottom: 4px; }
          .user-email { display: none; }
        }
      `}</style>
    </div>
  );
}
