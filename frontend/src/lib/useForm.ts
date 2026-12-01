import { useCallback, useRef, useState } from "react";
import type { Validator } from "./validation";

/**
 * "Reward early, punish late" validation:
 * - an error is first shown when the user LEAVES a field (blur) or submits, never while typing the first characters;
 * - once a field shows an error, it is re-checked on every keystroke, so the message disappears the moment the value is fixed;
 * - server errors stay until that field is edited.
 */
export function useForm<K extends string>(initial: Record<K, string>, rules: Record<K, Validator>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<K, string>>>({});
  const [server, setServer] = useState<Partial<Record<K, string>>>({});
  const refs = useRef<Partial<Record<K, HTMLInputElement | null>>>({});
  const live = useRef(initial);
  live.current = values;

  const set = useCallback((k: K, v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    setServer((s) => (s[k] ? { ...s, [k]: undefined } : s));
    setErrors((s) => (s[k] ? { ...s, [k]: rules[k](v) ?? undefined } : s));
  }, [rules]);

  const blur = useCallback((k: K) => {
    // An empty field is not an error on blur: the user may simply be tabbing through the form (submit still checks it).
    const v = live.current[k];
    const msg = v === "" ? null : rules[k](v);
    setErrors((s) => ({ ...s, [k]: msg ?? undefined }));
  }, [rules]);

  /** Validate everything; returns true when the form can be sent. Focuses the first invalid field. */
  const check = useCallback(() => {
    const next: Partial<Record<K, string>> = {};
    (Object.keys(rules) as K[]).forEach((k) => { const m = rules[k](values[k]); if (m) next[k] = m; });
    setErrors(next);
    const first = (Object.keys(rules) as K[]).find((k) => next[k]);
    if (first) refs.current[first]?.focus();
    return !first;
  }, [rules, values]);

  const error = (k: K) => errors[k] ?? server[k];
  const bind = (k: K) => ({
    value: values[k],
    ref: (el: HTMLInputElement | null) => { refs.current[k] = el; },
    onChange: (e: { target: { value: string } }) => set(k, e.target.value),
    onBlur: () => blur(k),
    "aria-invalid": !!error(k),
  });

  return { values, set, bind, error, check, setServer, focus: (k: K) => refs.current[k]?.focus() };
}
