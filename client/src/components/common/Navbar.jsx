import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  CalendarRange,
  Clock,
  Compass,
  Heart,
  LogOut,
  Menu,
  Moon,
  QrCode,
  Sun,
  Tag,
  Ticket,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { usePreferences } from '../../hooks/usePreferences';
import { useWaitlist } from '../../hooks/useWaitlist';
import NotificationBell from '../waitlist/NotificationBell';

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { wishlist, favorites } = usePreferences();
  const { waitlist } = useWaitlist();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderThemeToggle = () => (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5DDD0] bg-white text-[#181615] transition-colors hover:border-[#C84B31] hover:text-[#C84B31]"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );

  const savedCount = new Set([...wishlist.map((e) => e._id), ...favorites.map((e) => e._id)]).size;
  const initials = getInitials(user?.name);
  const currentTab = new URLSearchParams(location.search).get('tab') || 'analytics';

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const patronItems = [
    { to: '/', label: 'Events', icon: Compass, active: location.pathname === '/' },
    {
      to: '/calendar',
      label: 'Calendar',
      icon: CalendarDays,
      active: location.pathname === '/calendar',
    },
    {
      to: '/saved',
      label: 'Saved',
      icon: Heart,
      active: location.pathname === '/saved',
      badge: savedCount > 0 ? savedCount : null,
      badgeTone: 'stone',
    },
    {
      to: '/waitlist',
      label: 'Waitlist',
      icon: Clock,
      active: location.pathname === '/waitlist',
      badge: waitlist.length > 0 ? waitlist.length : null,
      badgeTone: 'amber',
    },
    {
      to: '/bookings',
      label: 'Bookings',
      icon: Ticket,
      active: location.pathname === '/bookings',
    },
  ];

  const adminItems = [
    {
      to: '/admin',
      label: 'Analytics',
      icon: BarChart3,
      active: location.pathname === '/admin' && currentTab === 'analytics',
    },
    {
      to: '/admin?tab=inventory',
      label: 'Inventory',
      icon: CalendarRange,
      active: location.pathname === '/admin' && currentTab === 'inventory',
    },
    {
      to: '/admin?tab=verifier',
      label: 'QR Verifier',
      icon: QrCode,
      active: location.pathname === '/admin' && currentTab === 'verifier',
    },
    {
      to: '/admin?tab=coupons',
      label: 'Coupons',
      icon: Tag,
      active: location.pathname === '/admin' && currentTab === 'coupons',
    },
    {
      to: '/',
      label: 'Live Site',
      icon: Compass,
      active: location.pathname === '/' || location.pathname === '/calendar',
    },
  ];

  const navItems = isAdmin ? adminItems : patronItems;

  const desktopPillClass = (active) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
      active
        ? 'bg-[#181615] text-[#FAF7F2] shadow-xs'
        : 'text-[#5C554E] hover:bg-white/80 hover:text-[#181615]'
    }`;

  const mobileLinkClass = (active) =>
    `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
      active
        ? 'bg-[#181615] text-[#FAF7F2]'
        : 'text-[#5C554E] hover:bg-[#F2EDE4] hover:text-[#181615]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DDD0] bg-[#FAF7F2]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        {/* Brand */}
        <Link
          to={isAuthenticated && isAdmin ? '/admin' : '/'}
          onClick={() => setMobileOpen(false)}
          className="group flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#181615] text-[#FAF7F2] shadow-xs transition-colors group-hover:bg-[#C84B31]">
            <Ticket className="h-4.5 w-4.5" />
          </span>
          <div className="leading-tight">
            <span className="font-display block text-lg font-semibold tracking-tight text-[#181615]">
              Marquee
            </span>
            <span className="font-mono block text-[10px] uppercase tracking-[0.2em] text-[#5C554E]">
              {isAuthenticated && isAdmin ? 'Admin Studio' : 'Box Office'}
            </span>
          </div>
        </Link>

        {isAuthenticated ? (
          <>
            {/* Center Desktop Pill Navigation */}
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 rounded-full border border-[#E5DDD0] bg-[#F2EDE4]/80 p-1 lg:flex"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={desktopPillClass(item.active)}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                    {item.badge !== null && item.badge !== undefined && (
                      <span
                        className={`font-mono rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums ${
                          item.active
                            ? 'bg-[#C84B31] text-white'
                            : item.badgeTone === 'amber'
                              ? 'bg-[#B87314]/15 text-[#965B0A]'
                              : 'bg-white text-[#181615]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right Desktop Account & Utility Controls */}
            <div className="hidden shrink-0 items-center gap-2 lg:flex">
              {renderThemeToggle()}
              {!isAdmin && <NotificationBell />}

              <div
                title={user?.name}
                className="flex h-9 items-center gap-2 rounded-full border border-[#E5DDD0] bg-white pl-1.5 pr-2.5 shadow-2xs"
              >
                <span className="font-mono flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F2EDE4] text-[10px] font-bold text-[#181615]">
                  {initials}
                </span>
                <span className="max-w-[125px] truncate text-xs font-semibold text-[#181615] xl:max-w-[170px]">
                  {user?.name}
                </span>
                <span className="font-mono shrink-0 rounded-full bg-[#181615] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#FAF7F2]">
                  {user?.role}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#D8CEBE] bg-white px-3.5 text-xs font-semibold text-[#181615] transition-colors hover:border-[#C84B31] hover:text-[#C84B31]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>

            {/* Mobile & Tablet Menu Trigger */}
            <div className="flex items-center gap-2 lg:hidden">
              {renderThemeToggle()}
              {!isAdmin && <NotificationBell />}
              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5DDD0] bg-white text-[#181615] transition-colors hover:bg-[#F2EDE4]"
                aria-label="Toggle navigation"
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2.5 sm:gap-3">
            {renderThemeToggle()}
            <Link
              to="/login"
              className="rounded-full px-3 py-1.5 text-sm font-medium text-[#5C554E] transition-colors hover:text-[#181615]"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-full bg-[#C84B31] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A83B24] sm:px-4 sm:text-sm"
            >
              Create Account
            </Link>
          </div>
        )}
      </div>

      {/* Mobile & Tablet Drawer */}
      {isAuthenticated && mobileOpen && (
        <div className="border-t border-[#E5DDD0] bg-[#FAF7F2] px-4 py-4 shadow-lg lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={mobileLinkClass(item.active)}
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge !== null && item.badge !== undefined && (
                    <span className="font-mono rounded-full bg-[#C84B31] px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#E5DDD0] bg-white px-3.5 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="font-mono flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F2EDE4] text-xs font-bold text-[#181615]">
                {initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#181615]">{user?.name}</p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#5C554E]">
                  {user?.role} account
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D8CEBE] px-3 py-1.5 text-xs font-semibold text-[#C84B31] hover:bg-[#FFF4F1]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
