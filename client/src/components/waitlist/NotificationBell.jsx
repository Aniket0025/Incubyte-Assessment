import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Sparkles } from 'lucide-react';
import { useWaitlist } from '../../hooks/useWaitlist';
import { formatShortDate } from '../../utils/formatters';

export default function NotificationBell() {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useWaitlist();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications (${unreadCount} unread)`}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#E5DDD0] bg-white text-[#181615] transition-colors hover:border-[#C84B31] hover:text-[#C84B31]"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="font-mono absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#C84B31] px-1 text-[10px] font-semibold text-white tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed top-16 right-3 left-3 z-50 mt-1 overflow-hidden rounded-xl border border-[#E5DDD0] bg-white shadow-xl sm:absolute sm:top-auto sm:left-auto sm:right-0 sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between border-b border-[#E5DDD0] bg-[#FAF7F2] px-4 py-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#181615]">
                Seat Alerts
              </p>
              <p className="font-mono text-[11px] text-[#5C554E] tabular-nums">
                {unreadCount} unread
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C84B31] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-[#E5DDD0] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#5C554E]">
                No seat alerts yet. Join a waitlist on sold-out shows to be notified first.
              </div>
            ) : (
              notifications.slice(0, 8).map((item) => (
                <div
                  key={item._id}
                  className={`px-4 py-3 transition-colors ${
                    item.read ? 'bg-white' : 'bg-[#FAF7F2]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1E4D3B]" />
                      <div>
                        <p className="text-xs font-semibold text-[#181615]">{item.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#5C554E]">
                          {item.message}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3">
                          <span className="font-mono text-[10px] text-[#8C837A]">
                            {formatShortDate(item.createdAt)}
                          </span>
                          <Link
                            to="/waitlist"
                            onClick={() => {
                              if (!item.read) markNotificationRead(item._id);
                              setOpen(false);
                            }}
                            className="text-[11px] font-semibold text-[#C84B31] hover:underline"
                          >
                            View &amp; Book &rarr;
                          </Link>
                        </div>
                      </div>
                    </div>

                    {!item.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(item._id)}
                        className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold text-[#1E4D3B] hover:bg-[#1E4D3B]/10"
                      >
                        Read
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-[#E5DDD0] bg-[#FAF7F2] px-4 py-2.5 text-center">
            <Link
              to="/waitlist"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-[#181615] hover:text-[#C84B31]"
            >
              Open Waitlist &amp; Alerts &rarr;
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
