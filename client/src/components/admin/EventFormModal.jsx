import { useState } from 'react';
import { AlertCircle, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import Modal from '../common/Modal';
import EventBanner from '../events/EventBanner';
import { eventApi } from '../../api/eventApi';
import { extractErrorMessage } from '../../api/axiosClient';
import { EVENT_CATEGORIES, toDateTimeLocalInput } from '../../utils/formatters';

const buildInitialForm = (initialEvent) => {
  if (!initialEvent) {
    return {
      eventCode: '',
      name: '',
      venue: '',
      category: 'concert',
      dateTime: '',
      ticketPrice: '',
      seatsAvailable: '',
      bannerImage: '',
      bannerPublicId: '',
    };
  }
  return {
    eventCode: initialEvent.eventCode || '',
    name: initialEvent.name || '',
    venue: initialEvent.venue || '',
    category: initialEvent.category || 'concert',
    dateTime: toDateTimeLocalInput(initialEvent.dateTime),
    ticketPrice: String(initialEvent.ticketPrice ?? ''),
    seatsAvailable: String(initialEvent.seatsAvailable ?? ''),
    bannerImage: initialEvent.bannerImage || '',
    bannerPublicId: initialEvent.bannerPublicId || '',
  };
};

export default function EventFormModal({
  isOpen,
  onClose,
  initialEvent,
  onSubmit,
  isSubmitting,
  error,
}) {
  const isEditing = Boolean(initialEvent);
  const [form, setForm] = useState(() => buildInitialForm(initialEvent));
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [bannerError, setBannerError] = useState('');

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setBannerError('Please select an image smaller than 4 MB.');
      return;
    }

    setBannerError('');
    setUploadingBanner(true);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const uploaded = await eventApi.uploadBanner(reader.result);
        setForm((prev) => ({
          ...prev,
          bannerImage: uploaded.url,
          bannerPublicId: uploaded.publicId || '',
        }));
      } catch (err) {
        setBannerError(
          extractErrorMessage(err, 'Banner upload failed. Ensure Cloudinary credentials are set in server/.env.')
        );
      } finally {
        setUploadingBanner(false);
      }
    };
    reader.onerror = () => {
      setBannerError('Could not read the selected image file.');
      setUploadingBanner(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
      bannerImage: form.bannerImage.trim(),
      bannerPublicId: form.bannerPublicId.trim(),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Update Event' : 'Create New Event'}
      subtitle={isEditing ? `Editing ${initialEvent.eventCode}` : 'Add a new listing to the box office'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2 text-sm text-[#9E2A2B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Event Banner Upload (Cloudinary) + URL */}
        <div className="space-y-2 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
              Event Banner Image (Cloudinary)
            </span>
            {form.bannerImage && (
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, bannerImage: '', bannerPublicId: '' }))}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9E2A2B] hover:underline"
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>

          <EventBanner
            event={{
              name: form.name || 'Preview Banner',
              category: form.category,
              eventCode: form.eventCode || 'NEW',
              bannerImage: form.bannerImage,
            }}
            heightClass="h-28"
            roundedClass="rounded-lg"
            showCategoryOverlay={false}
          />

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#D8CEBE] bg-white px-3 py-2 text-xs font-semibold text-[#181615] transition-colors hover:border-[#C84B31] hover:text-[#C84B31]">
              {uploadingBanner ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Uploading to Cloudinary...
                </>
              ) : (
                <>
                  <ImagePlus className="h-3.5 w-3.5" />
                  Upload Image
                </>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                disabled={uploadingBanner}
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>

            <input
              id="evt-banner-url"
              type="url"
              value={form.bannerImage}
              onChange={(e) => setForm((prev) => ({ ...prev, bannerImage: e.target.value, bannerPublicId: '' }))}
              placeholder="Or paste https://res.cloudinary.com/... banner URL"
              className="min-w-0 flex-1 rounded-lg border border-[#D8CEBE] bg-white px-3 py-2 text-xs text-[#181615] placeholder-[#9B9186] focus:border-[#C84B31] focus:outline-none"
            />
          </div>

          {bannerError && (
            <p role="alert" className="text-xs font-medium text-[#9E2A2B]">
              {bannerError}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="evt-code" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
              Event Code
            </label>
            <input
              id="evt-code"
              type="text"
              required
              value={form.eventCode}
              onChange={handleChange('eventCode')}
              placeholder="CON-2026-01"
              className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm uppercase text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="evt-category" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
              Category
            </label>
            <select
              id="evt-category"
              value={form.category}
              onChange={handleChange('category')}
              className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm capitalize text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
            >
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category} className="capitalize">
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="evt-name" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            Event Name
          </label>
          <input
            id="evt-name"
            type="text"
            required
            value={form.name}
            onChange={handleChange('name')}
            placeholder="Midnight Brass & Strings Ensemble"
            className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="evt-venue" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            Venue
          </label>
          <input
            id="evt-venue"
            type="text"
            required
            value={form.venue}
            onChange={handleChange('venue')}
            placeholder="Royal Opera Conservatory"
            className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label htmlFor="evt-dateTime" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
              Date &amp; Time
            </label>
            <input
              id="evt-dateTime"
              type="datetime-local"
              required
              value={form.dateTime}
              onChange={handleChange('dateTime')}
              className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-1">
            <label htmlFor="evt-price" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
              Price (&#8377;)
            </label>
            <input
              id="evt-price"
              type="number"
              required
              min="0"
              step="0.01"
              value={form.ticketPrice}
              onChange={handleChange('ticketPrice')}
              className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm tabular-nums text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="evt-seats" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
              Seats Available
            </label>
            <input
              id="evt-seats"
              type="number"
              required
              min="0"
              step="1"
              value={form.seatsAvailable}
              onChange={handleChange('seatsAvailable')}
              className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm tabular-nums text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-[#E5DDD0] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#D8CEBE] px-4 py-2 text-sm font-semibold text-[#5C554E] hover:bg-[#F2EDE4]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || uploadingBanner}
            className="rounded-lg bg-[#C84B31] px-5 py-2 text-sm font-semibold text-white hover:bg-[#A83B24] disabled:opacity-60"
          >
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
