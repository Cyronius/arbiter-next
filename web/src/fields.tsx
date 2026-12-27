// Small form parts (2026-12-27)
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Icon } from './look.tsx';
import type { IconName } from './look.tsx';

export const Field = ({ label, id, children }: { label: string; id: string; children: ReactNode }) => <><label htmlFor={id}>{label}</label>{children}</>;
export const Options = ({ list }: { list: [string, string][] }) => list.map(([v, n]) => <option key={v} value={v}>{n}</option>);
export const Tool = ({ id, icon, label, onClick }: { id: string; icon: IconName; label: string; onClick: () => void }) => <button className="tool" id={id} onClick={onClick} aria-label={label} title={label}><Icon name={icon} /></button>;

// Saves a short time after the last key, and immediately when the user leaves the field.
export function Draft({ id, value, save, blank, area, ...more }: { id: string; value: string; save: (v: string) => Promise<unknown>; blank?: () => void; area?: number; maxLength?: number; type?: string }) {
  const [text, setText] = useState<string | null>(null), open = useRef<string | null>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined), latest = useRef(save);
  latest.current = save;
  const send = async () => { clearTimeout(timer.current); const v = open.current; open.current = null; if (v !== null) await latest.current(v); };
  useEffect(() => () => { send(); }, []);
  const props = {
    id, value: text ?? value, ...more,
    onChange: (e: { target: { value: string } }) => { const v = e.target.value; setText(v); clearTimeout(timer.current); open.current = blank && !v.trim() ? null : v; timer.current = setTimeout(send, 250); },
    onBlur: async () => { if (blank && text !== null && !text.trim()) blank(); await send(); setText(null); }
  };
  return area ? <textarea rows={area} {...props} /> : <input {...props} />;
}
