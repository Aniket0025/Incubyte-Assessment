import { useCallback, useEffect, useMemo, useState } from 'react';
import { waitlistApi } from '../api/waitlistApi';
import { notificationApi } from '../api/notificationApi';
import { useAuth } from '../hooks/useAuth';
import { WaitlistContext } from './waitlistContext';

export function WaitlistProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [waitlist, setWaitlist] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const refreshWaitlistAndNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setWaitlist([]);
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    setLoading(true);
    try {
      const [wlData, notifData] = await Promise.all([
        waitlistApi.getMyWaitlist(),
        notificationApi.getNotifications(),
      ]);
      setWaitlist(wlData || []);
      setNotifications(notifData?.notifications || []);
      setUnreadCount(notifData?.unreadCount || 0);
    } catch {
      // Non-fatal background sync error
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshWaitlistAndNotifications();
  }, [refreshWaitlistAndNotifications]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const timer = setInterval(() => {
      refreshWaitlistAndNotifications();
    }, 30000);
    return () => clearInterval(timer);
  }, [isAuthenticated, refreshWaitlistAndNotifications]);

  const waitlistByEventId = useMemo(() => {
    const map = new Map();
    for (const entry of waitlist) {
      const eventId = entry.event?._id || entry.event;
      if (eventId) map.set(eventId, entry);
    }
    return map;
  }, [waitlist]);

  const joinWaitlist = useCallback(
    async (eventId, ticketsRequested = 1) => {
      const result = await waitlistApi.joinWaitlist(eventId, ticketsRequested);
      await refreshWaitlistAndNotifications();
      return result;
    },
    [refreshWaitlistAndNotifications]
  );

  const leaveWaitlist = useCallback(
    async (eventId) => {
      await waitlistApi.leaveWaitlist(eventId);
      await refreshWaitlistAndNotifications();
    },
    [refreshWaitlistAndNotifications]
  );

  const markNotificationRead = useCallback(async (notificationId) => {
    const updated = await notificationApi.markRead(notificationId);
    setNotifications((prev) =>
      prev.map((item) => (item._id === notificationId ? updated : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const data = await notificationApi.markAllRead();
    setNotifications(data?.notifications || []);
    setUnreadCount(data?.unreadCount || 0);
  }, []);

  const value = useMemo(
    () => ({
      waitlist,
      waitlistByEventId,
      notifications,
      unreadCount,
      loading,
      refreshWaitlistAndNotifications,
      joinWaitlist,
      leaveWaitlist,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      waitlist,
      waitlistByEventId,
      notifications,
      unreadCount,
      loading,
      refreshWaitlistAndNotifications,
      joinWaitlist,
      leaveWaitlist,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  );

  return <WaitlistContext.Provider value={value}>{children}</WaitlistContext.Provider>;
}
