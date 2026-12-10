import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#C84B31]">404</p>
      <h1 className="font-display mt-2 text-3xl font-semibold text-[#181615]">
        Stage not found
      </h1>
      <p className="mt-2 text-sm text-[#5C554E]">
        The page you requested does not exist on this box office schedule.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-lg bg-[#181615] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#C84B31]"
      >
        Return to Upcoming Events
      </Link>
    </div>
  );
}
