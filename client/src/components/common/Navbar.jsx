import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Ticket, LogOut, ShieldCheck, Calendar, CalendarDays, Heart, Clock, Menu, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import { useWaitlist } from '../../hooks/useWaitlist';
import NotificationBell from '../waitlist/NotificationBell';

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { wishlist, favorites } = usePreferences();
  const { waitlist } = useWaitlist();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const savedCount = new Set([...wishlist.map((e) => e._id), ...favorites.map((e) => e._id)]).size;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
      isActive ? 'text-[#C84B31]' : 'text-[#5C554E] hover:text-[#181615]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DDD0] bg-[#FAF7F2]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="group flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#181615] text-[#FAF7F2] transition-colors group-hover:bg-[#C84B31]">
            <Ticket className="h-4.5 w-4.5" />
          </span>
          <div className="leading-tight">
            <span className="font-display block text-lg font-semibold tracking-tight text-[#181615]">
              Marquee
            </span>
            <span className="font-mono block text-[10px] uppercase tracking-[0.18em] text-[#5C554E]">
              Box Office
            </span>
          </div>
        </Link>

        {isAuthenticated ? (
          <>
            <nav className="hidden items-center gap-6 md:flex">
              <NavLink to="/" end className={navLinkClass}>
                <Calendar className="h-4 w-4" />
                Upcoming Events
              </NavLink>
              <NavLink to="/calendar" className={navLinkClass}>
                <CalendarDays className="h-4 w-4" />
                Calendar
              </NavLink>
              <NavLink to="/saved" className={navLinkClass}>
                <Heart className="h-4 w-4" />
                Saved
                {savedCount > 0 && (
                  <span className="font-mono rounded-full bg-[#F2EDE4] px-1.5 py-0.5 text-[10px] font-semibold text-[#181615] tabular-nums">
                    {savedCount}
                  </span>
                )}
              </NavLink>
              <NavLink to="/waitlist" className={navLinkClass}>
                <Clock className="h-4 w-4" />
                Waitlist
                {waitlist.length > 0 && (
                  <span className="font-mono rounded-full bg-[#B87314]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#965B0A] tabular-nums">
                    {waitlist.length}
                  </span>
                )}
              </NavLink>
              <NavLink to="/bookings" className={navLinkClass}>
                <Ticket className="h-4 w-4" />
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  <ShieldCheck className="h-4 w-4" />
                  Admin Studio
                </NavLink>
              )}
            </nav>

            <div className="hidden items-center gap-3 md:flex">
              <NotificationBell />
              <div className="flex items-center gap-2 rounded-full border border-[#E5DDD0] bg-[#F2EDE4] px-3 py-1">
                <span className="text-xs font-medium text-[#181615]">{user?.name}</span>
                <span className="font-mono rounded bg-[#181615] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[#FAF7F2]">
                  {user?.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E5DDD0] bg-white px-3 py-1.5 text-xs font-semibold text-[#181615] transition-colors hover:border-[#C84B31] hover:text-[#C84B31]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>

            <div className="flex items-center gap-2 md:hidden">
              <NotificationBell />
              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                className="rounded-md border border-[#E5DDD0] p-2 text-[#181615]"
                aria-label="Toggle navigation"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-medium text-[#5C554E] transition-colors hover:text-[#181615]"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-md bg-[#C84B31] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24]"
            >
              Create Account
            </Link>
          </div>
        )}
      </div>

      {isAuthenticated && mobileOpen && (
        <div className="border-t border-[#E5DDD0] bg-[#FAF7F2] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Upcoming Events
            </NavLink>
            <NavLink to="/calendar" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Calendar
            </NavLink>
            <NavLink to="/saved" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Saved ({savedCount})
            </NavLink>
            <NavLink to="/waitlist" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Waitlist ({waitlist.length})
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Admin Studio
              </NavLink>
            )}
            <div className="mt-2 flex items-center justify-between border-t border-[#E5DDD0] pt-3">
              <span className="text-xs text-[#5C554E]">
                {user?.name} ({user?.role})
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs font-semibold text-[#C84B31]"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
