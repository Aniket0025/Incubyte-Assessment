import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import BookingCard from './BookingCard';

export default function BookingList({
  bookings,
  loading,
  onRequestCancel,
  onOpenReviews,
  onOpenTickets,
  onShare,
  cancellingId,
}) {
  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((item) => (
          <div
            key={item}
            className="h-36 animate-pulse rounded-xl border border-[#E5DDD0] bg-white p-5"
          />
        ))}
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#D8CEBE] bg-white px-6 py-14 text-center">
        <Ticket className="mx-auto h-8 w-8 text-[#8C837A]" />
        <h3 className="font-display mt-3 text-xl font-semibold text-[#181615]">
          No bookings yet
        </h3>
        <p className="mt-1 text-sm text-[#5C554E]">
          Explore upcoming performances and reserve your first seat.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center rounded-lg bg-[#C84B31] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A83B24]"
        >
          Browse Upcoming Events
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => (
        <BookingCard
          key={booking._id}
          booking={booking}
          onRequestCancel={onRequestCancel}
          onOpenReviews={onOpenReviews}
          onOpenTickets={onOpenTickets}
          onShare={onShare}
          isCancelling={cancellingId === booking._id}
        />
      ))}
    </div>
  );
}
