import type { InputHTMLAttributes } from "react";

type Props = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  multiline?: boolean;
} & Omit<InputHTMLAttributes<HTMLInputElement & HTMLTextAreaElement>, "id">;

// One labelled input of the booking form, with its hint and its error read out with it.
export function BookingField({ id, label, hint, error, multiline = false, className = "", ...input }: Props) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const control =
    "w-full rounded-button border bg-white px-3.5 py-2.5 text-body text-umber transition-colors duration-200 ease-refined placeholder:text-umber-soft/70 hover:border-brass focus-visible:border-cinnabar focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cinnabar/40 " +
    (error ? "border-cinnabar" : "border-brass/60");

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-body font-medium text-umber">
        {label}
      </label>
      {multiline ? (
        <textarea id={id} rows={3} aria-invalid={Boolean(error)} aria-describedby={describedBy} className={`${control} resize-y`} {...input} />
      ) : (
        <input id={id} aria-invalid={Boolean(error)} aria-describedby={describedBy} className={`${control} min-h-11`} {...input} />
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-kicker text-umber-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-kicker font-medium text-cinnabar">
          {error}
        </p>
      )}
    </div>
  );
}
