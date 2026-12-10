import { Ticket } from 'lucide-react';
import EventCard from './EventCard';

export default function EventList({ events, loading, onBook }) {
  if (loading) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-72 animate-pulse rounded-xl border border-[#E5DDD0] bg-white p-5"
          >
            <div className="h-4 w-24 rounded bg-[#F2EDE4]" />
            <div className="mt-4 h-7 w-3/4 rounded bg-[#F2EDE4]" />
            <div className="mt-4 h-4 w-1/2 rounded bg-[#F2EDE4]" />
            <div className="mt-2 h-4 w-2/3 rounded bg-[#F2EDE4]" />
          </div>
        ))}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#D8CEBE] bg-white px-6 py-14 text-center">
        <Ticket className="mx-auto h-8 w-8 text-[#8C837A]" />
        <h3 className="font-display mt-3 text-xl font-semibold text-[#181615]">
          No upcoming events match your search
        </h3>
        <p className="mt-1 text-sm text-[#5C554E]">
          Try clearing your filters or adjusting your date and price range.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <EventCard key={event._id} event={event} onBook={onBook} />
      ))}
    </div>
  );
}
