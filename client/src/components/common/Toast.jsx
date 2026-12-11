import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div className="fixed right-3 bottom-4 left-3 z-50 sm:left-auto sm:right-5 sm:bottom-5 sm:max-w-sm">
      <div
        className={`flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg ${
          isError
            ? 'border-[#9E2A2B]/30 bg-[#FFF8F8] text-[#9E2A2B]'
            : 'border-[#1E4D3B]/30 bg-[#F4FAF7] text-[#1E4D3B]'
        }`}
      >
        {isError ? (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        <p className="text-sm font-medium">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="ml-2 rounded p-0.5 opacity-70 hover:opacity-100"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
