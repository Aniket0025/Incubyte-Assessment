import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, RotateCcw, AlertCircle } from 'lucide-react';

export default function QrCameraScanner({ onDetected, isActive, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const lastScanRef = useRef({ code: '', time: 0 });

  const [facingMode, setFacingMode] = useState('environment');
  const [streamState, setStreamState] = useState({ mode: '', ready: false, error: '' });

  const cameraSupported =
    typeof navigator !== 'undefined' && Boolean(navigator?.mediaDevices?.getUserMedia);

  const stopStream = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isActive || !cameraSupported) {
      stopStream();
      return undefined;
    }

    let cancelled = false;

    import('jsqr').then(({ default: jsQR }) => {
      if (cancelled) return;

      const scanLoop = () => {
        if (cancelled) return;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx && canvas.width > 0 && canvas.height > 0) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const result = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (result?.data) {
              const now = Date.now();
              const isSameRecent =
                result.data === lastScanRef.current.code &&
                now - lastScanRef.current.time < 2200;
              if (!isSameRecent) {
                lastScanRef.current = { code: result.data, time: now };
                onDetected(result.data);
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanLoop);
      };

      navigator.mediaDevices
        .getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 720 }, height: { ideal: 540 } },
          audio: false,
        })
        .then((stream) => {
          if (cancelled) {
            for (const track of stream.getTracks()) track.stop();
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(() => {});
          }
          setStreamState({ mode: facingMode, ready: true, error: '' });
          rafRef.current = requestAnimationFrame(scanLoop);
        })
        .catch(() => {
          if (!cancelled) {
            setStreamState({
              mode: facingMode,
              ready: false,
              error:
                'Camera permission denied or no webcam found. You can still upload a QR photo or enter pass codes manually.',
            });
          }
        });
    });

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isActive, facingMode, cameraSupported, onDetected, stopStream]);

  if (!isActive) return null;

  const cameraError = !cameraSupported
    ? 'Live camera API is unavailable in this browser/context. Use "Upload QR Photo" or paste code manually.'
    : streamState.mode === facingMode
      ? streamState.error
      : '';
  const starting = cameraSupported && streamState.mode !== facingMode;

  return (
    <div className="overflow-hidden rounded-xl border border-[#D8CEBE] bg-[#141210] p-3 text-[#FAF7F2]">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#E5DDD0]">
          <Camera className="h-3.5 w-3.5 text-[#C84B31]" />
          Live Gate Camera Scanner
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
            className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
          >
            <RotateCcw className="h-3 w-3" />
            Flip Cam
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#9E2A2B]"
          >
            <CameraOff className="h-3 w-3" />
            Stop
          </button>
        </div>
      </div>

      {cameraError ? (
        <div className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/40 bg-[#9E2A2B]/20 p-3 text-xs text-[#FCA5A5]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{cameraError}</span>
        </div>
      ) : (
        <div className="relative mx-auto aspect-video max-h-64 w-full overflow-hidden rounded-lg bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            className="h-full w-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />

          {/* Viewfinder Reticle */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-40 w-40 rounded-xl border border-white/30 shadow-[0_0_0_9999px_rgba(12,10,9,0.45)]">
              <span className="absolute -top-0.5 -left-0.5 h-5 w-5 rounded-tl-lg border-t-2 border-l-2 border-[#C84B31]" />
              <span className="absolute -top-0.5 -right-0.5 h-5 w-5 rounded-tr-lg border-t-2 border-r-2 border-[#C84B31]" />
              <span className="absolute -bottom-0.5 -left-0.5 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-[#C84B31]" />
              <span className="absolute -right-0.5 -bottom-0.5 h-5 w-5 rounded-br-lg border-r-2 border-b-2 border-[#C84B31]" />
            </div>
          </div>

          {starting && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-xs font-medium text-white">
              Starting camera feed...
            </div>
          )}
        </div>
      )}

      <p className="font-mono mt-2 text-center text-[10px] uppercase tracking-wider text-[#B6ADA2]">
        Point patron QR pass inside reticle &mdash; auto-verifies instantly
      </p>
    </div>
  );
}
