import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";

export type DropdownOption = { value: string; label: string; hint?: string; icon?: ReactNode; short?: string };

type Props = {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  label: string; // accessible name + panel heading
  testid: string;
  variant?: "header" | "field";
  align?: "start" | "end";
  note?: ReactNode; // small helper text at the bottom of the panel
  prefix?: ReactNode; // visible text before the value (e.g. "Sort by")
};

/** Listbox dropdown (WAI-ARIA "select-only combobox" pattern): keyboard, type-ahead, outside click, Esc. */
export default function Dropdown({ value, options, onChange, label, testid, variant = "field", align = "start", note, prefix }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const id = useId();
  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === value));
  const current = options[selectedIndex];

  useEffect(() => {
    if (!open) return;
    setActive(selectedIndex);
    const onDoc = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", onDoc);
    requestAnimationFrame(() => list.current?.focus());
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const close = (focusButton = true) => { setOpen(false); if (focusButton) btn.current?.focus(); };
  const pick = (i: number) => { const o = options[i]; if (o && o.value !== value) onChange(o.value); close(); };

  const typeAhead = (key: string) => {
    const now = Date.now();
    typed.current = { text: now - typed.current.at > 600 ? key : typed.current.text + key, at: now };
    const q = typed.current.text.toLowerCase();
    const i = options.findIndex((o) => o.label.toLowerCase().startsWith(q) || o.value.toLowerCase().startsWith(q));
    if (i >= 0) setActive(i);
  };

  const onButtonKey = (e: KeyboardEvent) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); setOpen(true); }
  };
  const onListKey = (e: KeyboardEvent) => {
    const last = options.length - 1;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(last, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(last); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(active); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") { setOpen(false); }
    else if (e.key.length === 1 && /\S/.test(e.key)) typeAhead(e.key);
  };

  return (
    <div className={`dd dd--${variant} ${open ? "is-open" : ""}`} ref={root}>
      <button ref={btn} type="button" className="dd__btn" aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`}
        aria-label={`${label}: ${current?.label ?? ""}`} onClick={() => setOpen((o) => !o)} onKeyDown={onButtonKey} data-testid={testid}>
        {prefix && <span className="dd__prefix">{prefix}</span>}
        {current?.icon && <span className="dd__icon">{current.icon}</span>}
        <span className="dd__value">{current?.label}</span>
        {current?.short && <span className="dd__short">{current.short}</span>}
        <ChevronDown size={16} className="dd__chev" aria-hidden="true" />
      </button>
      {open && (
        <div className={`dd__panel dd__panel--${align}`} data-testid={`${testid}-panel`}>
          {variant === "header" && <p className="dd__title" id={`${id}-title`}>{label}</p>}
          <ul ref={list} id={`${id}-list`} className="dd__list" role="listbox" tabIndex={-1} aria-label={label}
            aria-activedescendant={`${id}-opt-${active}`} onKeyDown={onListKey}>
            {options.map((o, i) => {
              const sel = o.value === value;
              return (
                <li key={o.value} id={`${id}-opt-${i}`} data-index={i} role="option" aria-selected={sel}
                  className={`dd__opt ${sel ? "is-selected" : ""} ${i === active ? "is-active" : ""}`}
                  onPointerEnter={() => setActive(i)} onClick={() => pick(i)} data-testid={`${testid}-option-${o.value}`}>
                  {o.icon && <span className="dd__icon">{o.icon}</span>}
                  <span className="dd__opt-text"><span>{o.label}</span>{o.hint && <small>{o.hint}</small>}</span>
                  {sel && <Check size={16} className="dd__check" aria-hidden="true" />}
                </li>
              );
            })}
          </ul>
          {note && <p className="dd__note">{note}</p>}
        </div>
      )}
    </div>
  );
}
