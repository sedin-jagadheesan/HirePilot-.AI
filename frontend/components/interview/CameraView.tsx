import type { RefObject } from "react";
import { AlertTriangle } from "lucide-react";

export function CameraView({
  videoRef,
  enabled,
  error
}: {
  videoRef: RefObject<HTMLVideoElement>;
  enabled: boolean;
  error?: string | null;
}) {
  return (
    <div className="rounded-[1.5rem] border border-border/60 bg-slate-950 p-4 text-white">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-200">Camera Active - No Recording</p>
      </div>
      {enabled ? (
        <video ref={videoRef} autoPlay muted playsInline className="aspect-video w-full rounded-[1.25rem] bg-slate-900 object-cover" />
      ) : (
        <div className="flex aspect-video items-center justify-center rounded-[1.25rem] bg-slate-900 text-sm text-slate-300">
          Camera skipped for this session
        </div>
      )}
      {error ? (
        <div className="mt-3 flex items-center gap-2 text-sm text-amber-300">
          <AlertTriangle className="h-4 w-4" />
          {error}
        </div>
      ) : null}
    </div>
  );
}
