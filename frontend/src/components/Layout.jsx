import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LayoutDashboard, ClipboardList, FileBarChart2, Network, SlidersHorizontal, Activity, Menu, X } from 'lucide-react';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/assessments', label: 'Assessments', icon: ClipboardList },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/map', label: 'Compression Map', icon: Network },
  { to: '/rules', label: 'Rules Config', icon: SlidersHorizontal },
];

function NavItems({ onClick }) {
  return (
    <>
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onClick}
          className={({ isActive }) =>
            `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
              isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            }`
          }
        >
          <item.icon className="w-4 h-4" />
          {item.label}
        </NavLink>
      ))}
    </>
  );
}

export default function Layout({ children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <span className="text-base font-bold text-gray-900 hidden sm:block">Compression Engine</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <NavItems />
            </nav>

            <button
              className="md:hidden rounded-lg p-2 text-gray-600 hover:bg-gray-100 transition-colors"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="md:hidden border-t border-gray-200 bg-white px-4 py-3">
            <div className="flex flex-col gap-1">
              <NavItems onClick={() => setOpen(false)} />
            </div>
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>
    </div>
  );
}
