export function WarningToast({ message }: { message?: string | null }) {
  if (!message) return null;
  return <div className="rounded-[1.25rem] border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">{message}</div>;
}

