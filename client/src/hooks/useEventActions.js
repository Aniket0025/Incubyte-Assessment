import { useState } from 'react';
import { bookingApi } from '../api/bookingApi';
import { extractErrorMessage } from '../api/axiosClient';
import { usePreferences } from './usePreferences';
import { useWaitlist } from './useWaitlist';

/**
 * Shared stateful handlers for booking, waitlist, wishlist, favorites, and review updates
 * across Upcoming Events grid and Season Calendar views.
 */
export function useEventActions(setEvents) {
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');

  const [waitlistTarget, setWaitlistTarget] = useState(null);
  const [waitlistSubmitting, setWaitlistSubmitting] = useState(false);
  const [waitlistError, setWaitlistError] = useState('');

  const [reviewTarget, setReviewTarget] = useState(null);
  const [shareTarget, setShareTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const {
    favoriteIds,
    wishlistIds,
    toggleFavorite,
    toggleWishlist,
    decrementSavedEventSeats,
    updateSavedEventRating,
  } = usePreferences();

  const {
    waitlistByEventId,
    joinWaitlist,
    leaveWaitlist,
    refreshWaitlistAndNotifications,
  } = useWaitlist();

  const openBookingModal = (event) => {
    setBookingError('');
    setSelectedEvent(event);
  };

  const openWaitlistModal = (event) => {
    setWaitlistError('');
    setWaitlistTarget(event);
  };

  const handleToggleFavorite = async (event) => {
    try {
      const added = await toggleFavorite(event);
      setToast({
        type: 'success',
        message: added
          ? `Added "${event.name}" to Favorites.`
          : `Removed "${event.name}" from Favorites.`,
      });
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Could not update favorites') });
    }
  };

  const handleToggleWishlist = async (event) => {
    try {
      const added = await toggleWishlist(event);
      setToast({
        type: 'success',
        message: added
          ? `Saved "${event.name}" to your Wishlist.`
          : `Removed "${event.name}" from your Wishlist.`,
      });
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Could not update wishlist') });
    }
  };

  const handleConfirmBooking = async (
    eventId,
    tickets,
    seatNumbers,
    paymentId,
    payment,
    couponCode
  ) => {
    setBookingError('');
    setBookingSubmitting(true);
    try {
      await bookingApi.bookTickets(eventId, tickets, seatNumbers, paymentId, couponCode);
      setEvents((prev) =>
        prev.map((evt) =>
          evt._id === eventId
            ? { ...evt, seatsAvailable: Math.max(0, evt.seatsAvailable - tickets) }
            : evt
        )
      );
      decrementSavedEventSeats(eventId, tickets);
      await refreshWaitlistAndNotifications();
      setSelectedEvent(null);
      setToast({
        type: 'success',
        message: payment?.transactionId
          ? `Payment ${payment.transactionId} approved & ${tickets} ticket${tickets > 1 ? 's' : ''} confirmed!`
          : `Confirmed ${tickets} ticket${tickets > 1 ? 's' : ''}! View details in My Bookings.`,
      });
    } catch (error) {
      setBookingError(extractErrorMessage(error, 'Could not complete booking'));
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleConfirmWaitlist = async (eventId, ticketsRequested) => {
    setWaitlistError('');
    setWaitlistSubmitting(true);
    try {
      const data = await joinWaitlist(eventId, ticketsRequested);
      setWaitlistTarget(null);
      setToast({
        type: 'success',
        message: `Joined waitlist at queue #${data.position}. We will alert you when seats open!`,
      });
    } catch (error) {
      setWaitlistError(extractErrorMessage(error, 'Could not join waitlist'));
    } finally {
      setWaitlistSubmitting(false);
    }
  };

  const handleLeaveWaitlist = async (event) => {
    try {
      await leaveWaitlist(event._id);
      setToast({
        type: 'success',
        message: `Removed from waitlist for "${event.name}".`,
      });
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Could not leave waitlist') });
    }
  };

  const handleRatingUpdated = (eventId, stats) => {
    setEvents((prev) =>
      prev.map((evt) => (evt._id === eventId ? { ...evt, ...stats } : evt))
    );
    updateSavedEventRating(eventId, stats);
  };

  return {
    favoriteIds,
    wishlistIds,
    waitlistByEventId,
    selectedEvent,
    setSelectedEvent,
    openBookingModal,
    bookingSubmitting,
    bookingError,
    waitlistTarget,
    setWaitlistTarget,
    openWaitlistModal,
    waitlistSubmitting,
    waitlistError,
    reviewTarget,
    setReviewTarget,
    shareTarget,
    setShareTarget,
    toast,
    setToast,
    handleToggleFavorite,
    handleToggleWishlist,
    handleConfirmBooking,
    handleConfirmWaitlist,
    handleLeaveWaitlist,
    handleRatingUpdated,
  };
}
