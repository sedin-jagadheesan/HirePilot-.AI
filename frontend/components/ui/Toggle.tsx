import { cn } from "@/lib/cn";

type ToggleProps = {
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
  label?: string;
};

export function Toggle({ checked, onCheckedChange, label }: ToggleProps) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-3">
      {label ? <span className="text-sm font-medium">{label}</span> : null}
      <button
        type="button"
        className={cn(
          "relative h-7 w-12 rounded-full transition",
          checked ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"
        )}
        onClick={() => onCheckedChange(!checked)}
        aria-pressed={checked}
      >
        <span
          className={cn(
            "absolute top-1 h-5 w-5 rounded-full bg-white shadow transition",
            checked ? "left-6" : "left-1"
          )}
        />
      </button>
    </label>
  );
}

