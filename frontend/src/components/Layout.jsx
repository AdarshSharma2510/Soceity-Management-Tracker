import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../state/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const isAdmin = user?.role === 'admin';

  const residentLinks = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/complaints', label: 'My Complaints' },
    { to: '/complaints/new', label: 'New Complaint' },
    { to: '/notices', label: 'Notices' },
  ];

  const adminLinks = [
    { to: '/admin/dashboard', label: 'Dashboard' },
    { to: '/admin/complaints', label: 'Complaints' },
    { to: '/admin/notices', label: 'Notices' },
    { to: '/admin/settings', label: 'Settings' },
  ];

  const links = isAdmin ? adminLinks : residentLinks;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-slate-900 text-white">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to={isAdmin ? '/admin/dashboard' : '/dashboard'} className="font-semibold text-lg">
              Society Maintenance Tracker
            </Link>
            <nav className="hidden md:flex gap-4 text-sm">
              {links.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className={`px-2 py-1 rounded ${
                    loc.pathname === l.to ? 'bg-slate-700' : 'hover:bg-slate-800'
                  }`}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline">{user?.name}</span>
            <button
              onClick={() => {
                logout();
                nav('/login');
              }}
              className="bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded"
            >
              Logout
            </button>
          </div>
        </div>
        <div className="md:hidden border-t border-slate-800">
          <div className="max-w-6xl mx-auto px-4 py-2 flex flex-wrap gap-2 text-sm">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={`px-2 py-1 rounded ${
                  loc.pathname === l.to ? 'bg-slate-700' : 'hover:bg-slate-800'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>

      <footer className="text-center text-xs text-slate-500 py-4">
        © {new Date().getFullYear()} Society Maintenance Tracker
      </footer>
    </div>
  );
}
