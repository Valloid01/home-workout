import { useId, type ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { X } from '@phosphor-icons/react';
/** Bottom sheet with focus handling from Base UI. */
export function Sheet({ open, close, title, children }: { open: boolean; close: () => void; title: string; children: ReactNode }) {
  return <Dialog.Root open={open} onOpenChange={o => { if (!o) close(); }}><Dialog.Portal><Dialog.Backdrop className="back" /><Dialog.Popup className="sheet">
    <header><Dialog.Title>{title}</Dialog.Title><Dialog.Close className="icon" aria-label="Close"><X weight="bold" /></Dialog.Close></header><div className="sheet-body">{children}</div></Dialog.Popup></Dialog.Portal></Dialog.Root>;
}
export function Pick<T extends string | number>({ label, options, value, onChange, many }: { label: string; options: [T, string][]; value: T | T[] | undefined; onChange: (v: T) => void; many?: boolean }) {
  const id = useId(); const on = (v: T) => Array.isArray(value) ? value.includes(v) : value === v;
  return <div className="pick"><p id={id} className="label">{label}</p><div role="group" aria-labelledby={id} className={many ? 'chips' : 'opts'}>{options.map(([v, t]) => <button key={v} aria-pressed={on(v)} onClick={() => onChange(v)}>{t}</button>)}</div></div>;
}
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const dayName = (s: string) => LONG[new Date(s.slice(0, 10) + 'T12:00').getDay()];
export const shortDate = (s: string) => new Date(s.slice(0, 10) + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
