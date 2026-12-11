import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  CalendarRange,
  Clock,
  Compass,
  Heart,
  QrCode,
  Tag,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import { useWaitlist } from '../../hooks/useWaitlist';

export default function MobileBottomNav() {
  const { isAuthenticated, isAdmin } = useAuth();
  const { wishlist, favorites } = usePreferences();
  const { waitlist } = useWaitlist();
  const location = useLocation();

  if (!isAuthenticated) {
    return null;
  }

  const savedCount = new Set([
    ...wishlist.map((e) => e._id),
    ...favorites.map((e) => e._id),
  ]).size;
  const currentTab = new URLSearchParams(location.search).get('tab') || 'analytics';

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
    },
    {
      to: '/waitlist',
      label: 'Waitlist',
      icon: Clock,
      active: location.pathname === '/waitlist',
      badge: waitlist.length > 0 ? waitlist.length : null,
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
      label: 'Stats',
      icon: BarChart3,
      active: location.pathname === '/admin' && currentTab === 'analytics',
    },
    {
      to: '/admin?tab=inventory',
      label: 'Shows',
      icon: CalendarRange,
      active: location.pathname === '/admin' && currentTab === 'inventory',
    },
    {
      to: '/admin?tab=verifier',
      label: 'QR Scan',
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
      label: 'Site',
      icon: Compass,
      active: location.pathname === '/' || location.pathname === '/calendar',
    },
  ];

  const items = isAdmin ? adminItems : patronItems;

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#E5DDD0] bg-[#FAF7F2]/95 px-1 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-4px_18px_rgba(24,22,21,0.06)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 gap-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition-colors ${
                item.active
                  ? 'bg-[#181615] text-[#FAF7F2]'
                  : 'text-[#5C554E] active:bg-[#F2EDE4]'
              }`}
            >
              <div className="relative">
                <Icon className="h-4 w-4" />
                {item.badge !== null && item.badge !== undefined && (
                  <span className="font-mono absolute -top-1.5 -right-2.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#C84B31] px-1 text-[9px] font-bold text-white tabular-nums">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </div>
              <span className="truncate leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
