import BookTicketModal from './BookTicketModal';
import JoinWaitlistModal from '../waitlist/JoinWaitlistModal';
import EventReviewsModal from '../reviews/EventReviewsModal';
import ShareEventModal from './ShareEventModal';
import Toast from '../common/Toast';

export default function EventActionModals({ actions }) {
  return (
    <>
      <BookTicketModal
        key={actions.selectedEvent?._id || 'closed'}
        event={actions.selectedEvent}
        isOpen={Boolean(actions.selectedEvent)}
        onClose={() => actions.setSelectedEvent(null)}
        onConfirm={actions.handleConfirmBooking}
        isSubmitting={actions.bookingSubmitting}
        error={actions.bookingError}
        enablePayment
        onShare={(evt) => {
          actions.setSelectedEvent(null);
          actions.setShareTarget(evt);
        }}
      />

      <JoinWaitlistModal
        key={actions.waitlistTarget?._id || 'waitlist-closed'}
        event={actions.waitlistTarget}
        isOpen={Boolean(actions.waitlistTarget)}
        onClose={() => actions.setWaitlistTarget(null)}
        onConfirm={actions.handleConfirmWaitlist}
        isSubmitting={actions.waitlistSubmitting}
        error={actions.waitlistError}
      />

      <EventReviewsModal
        key={actions.reviewTarget?._id || 'reviews-closed'}
        event={actions.reviewTarget}
        isOpen={Boolean(actions.reviewTarget)}
        onClose={() => actions.setReviewTarget(null)}
        onRatingUpdated={actions.handleRatingUpdated}
      />

      <ShareEventModal
        key={actions.shareTarget?._id || 'share-closed'}
        event={actions.shareTarget}
        isOpen={Boolean(actions.shareTarget)}
        onClose={() => actions.setShareTarget(null)}
      />

      <Toast toast={actions.toast} onDismiss={() => actions.setToast(null)} />
    </>
  );
}
