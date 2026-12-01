import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, AlertTriangle, Check, Circle, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { ApiError } from "@/lib/api";
import { useAuthActions, useMeta } from "@/lib/store";
import { useForm } from "@/lib/useForm";
import { passwordRules, validateEmail, validateLoginPassword, validateName, validateNewPassword } from "@/lib/validation";
import { Logo } from "@/components/ui";

const REASONS: Record<string, string> = {
  auth: "Sign in to see this page.",
  checkout: "Sign in to check out. Your cart stays as it is.",
  expired: "Your session expired. Sign in again to continue.",
  google_not_configured: "Google sign-in isn't switched on for this deployment yet. Use email and password.",
  google_failed: "Google sign-in didn't complete. Try again or use email and password.",
};
const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/");

type Bound = ReturnType<ReturnType<typeof useForm>["bind"]>;

function FieldError({ id, msg, testid }: { id: string; msg?: string; testid: string }) {
  return (
    <div id={id} aria-live="polite">
      {msg && <p className="field__error" data-testid={testid}><AlertCircle size={14} aria-hidden="true" /> {msg}</p>}
    </div>
  );
}

function TextField({ id, label, type = "text", autoComplete, bound, error, testid, placeholder }: { id: string; label: string; type?: string; autoComplete: string; bound: Bound; error?: string; testid: string; placeholder?: string }) {
  return (
    <div className={`field ${error ? "is-invalid" : ""}`}>
      <label className="en-label en-label--required" htmlFor={id}>{label}</label>
      <input id={id} className="en-input" type={type} autoComplete={autoComplete} placeholder={placeholder} spellCheck={false} maxLength={type === "email" ? 254 : 60}
        aria-describedby={`${id}-err`} data-testid={testid} {...bound} />
      <FieldError id={`${id}-err`} msg={error} testid={`${testid}-error`} />
    </div>
  );
}

function Password({ bound, error, autoComplete, testid, children }: { bound: Bound; error?: string; autoComplete: string; testid: string; children?: React.ReactNode }) {
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  return (
    <div className={`field ${error ? "is-invalid" : ""}`}>
      <label className="en-label en-label--required" htmlFor={testid}>Password</label>
      <div className="field__pw">
        <input id={testid} className="en-input" type={show ? "text" : "password"} autoComplete={autoComplete} maxLength={72} aria-describedby={`${testid}-hint ${testid}-err`}
          onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))} onKeyDown={(e) => setCaps(e.getModifierState("CapsLock"))} data-testid={testid} {...bound} />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} data-testid={`${testid}-toggle`}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </div>
      <div id={`${testid}-hint`}>{caps && <p className="field__hint field__hint--warn" data-testid="caps-lock-warning"><AlertTriangle size={14} /> Caps Lock is on</p>}</div>
      {children}
      <FieldError id={`${testid}-err`} msg={error} testid={`${testid}-error`} />
    </div>
  );
}

function GoogleButton({ next }: { next: string }) {
  const google = useMeta().data?.auth.google;
  return (
    <>
      <div className="auth__or"><span>or</span></div>
      <a className={`en-btn en-btn--outline en-btn--block auth__google ${google ? "" : "is-off"}`} href={google ? `/api/v1/auth/google/redirect?next=${encodeURIComponent(next)}` : undefined} aria-disabled={!google} data-testid="google-signin">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.7 3.7 14.56 2.8 12 2.8 6.92 2.8 2.8 6.92 2.8 12s4.12 9.2 9.2 9.2c5.31 0 8.83-3.73 8.83-8.99 0-.6-.07-1.06-.15-1.51z" /></svg>
        Continue with Google
      </a>
      {!google && <p className="field__hint auth__google-note">Google sign-in turns on once the owner connects a Google OAuth client.</p>}
    </>
  );
}

/** Copies Laravel's 422 field messages into the form (they stay until the field is edited). */
function useServerErrors(error: unknown, setServer: (e: Record<string, string>) => void, focus: (k: any) => void) {
  useEffect(() => {
    if (!(error instanceof ApiError) || error.status !== 422) return;
    const fields = (error.fields ?? {}) as Record<string, string[] | string>;
    const flat: Record<string, string> = {};
    Object.entries(fields).forEach(([k, v]) => { flat[k] = Array.isArray(v) ? v[0] : v; });
    setServer(flat);
    const first = Object.keys(flat)[0];
    if (first) focus(first);
  }, [error]); // eslint-disable-line react-hooks/exhaustive-deps
}

const AuthAside = () => (
  <aside className="auth__aside" aria-hidden="true">
    <div className="auth__ticket">
      <span className="en-text-overline">NemX</span>
      <b>Keys that work where you play.</b>
      <ul>
        <li><ShieldCheck size={16} /> Region checked before you pay</li>
        <li><ShieldCheck size={16} /> Keys stored encrypted, shown only to you</li>
        <li><ShieldCheck size={16} /> Demo payments, no real money</li>
      </ul>
    </div>
  </aside>
);

export default function Login() {
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const nav = useNavigate();
  const { login } = useAuthActions();
  const rules = useMemo(() => ({ email: validateEmail, password: validateLoginPassword }), []);
  const form = useForm({ email: "", password: "" }, rules);
  const [remember, setRemember] = useState(true);
  const reason = REASONS[params.get("reason") ?? params.get("error") ?? ""];
  const e = login.error;
  useServerErrors(e, form.setServer, form.focus);
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (login.isPending || !form.check()) return;
    login.mutate({ email: form.values.email.trim(), password: form.values.password, remember }, { onSuccess: () => nav(next, { replace: true }) });
  };
  return (
    <main className="en-container page auth" data-testid="login-page">
      <form className="auth__card en-panel" noValidate onSubmit={submit}>
        <Logo />
        <div className="auth__head"><h1>Sign in</h1><p>Welcome back. Your orders and keys are one step away.</p></div>
        {reason && <p className="notice notice--info" data-testid="login-reason">{reason}</p>}
        {e instanceof ApiError && e.status !== 422 && <p className="notice notice--error" role="alert" data-testid="login-error">{e.message}</p>}
        <TextField id="login-email" label="Email" type="email" autoComplete="email" placeholder="name@example.com" bound={form.bind("email")} error={form.error("email")} testid="login-email" />
        <Password bound={form.bind("password")} error={form.error("password")} autoComplete="current-password" testid="login-password" />
        <label className="en-check"><input type="checkbox" checked={remember} onChange={(ev) => setRemember(ev.target.checked)} data-testid="login-remember" /><span className="en-check__box" /> Keep me signed in</label>
        <button className="en-btn en-btn--primary en-btn--lg en-btn--block" type="submit" disabled={login.isPending} aria-busy={login.isPending} data-testid="login-submit">{login.isPending ? <span className="en-spinner" /> : "Sign in"}</button>
        <GoogleButton next={next} />
        <p className="auth__switch">New here? <Link className="en-link" to={`/register?next=${encodeURIComponent(next)}`} data-testid="go-register">Create an account</Link></p>
      </form>
      <AuthAside />
    </main>
  );
}

export function Register() {
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const nav = useNavigate();
  const { register } = useAuthActions();
  const rules = useMemo(() => ({ name: validateName, email: validateEmail, password: validateNewPassword }), []);
  const form = useForm({ name: "", email: "", password: "" }, rules);
  const e = register.error;
  useServerErrors(e, form.setServer, form.focus);
  const pw = form.values.password;
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (register.isPending || !form.check()) return;
    register.mutate({ name: form.values.name.trim(), email: form.values.email.trim(), password: pw }, { onSuccess: () => nav(next, { replace: true }) });
  };
  return (
    <main className="en-container page auth" data-testid="register-page">
      <form className="auth__card en-panel" noValidate onSubmit={submit}>
        <Logo />
        <div className="auth__head"><h1>Create an account</h1><p>Save games to your wishlist and keep every key in one place.</p></div>
        {e instanceof ApiError && e.status !== 422 && <p className="notice notice--error" role="alert" data-testid="register-error">{e.message}</p>}
        <TextField id="reg-name" label="Name" autoComplete="name" placeholder="Alex Doe" bound={form.bind("name")} error={form.error("name")} testid="register-name" />
        <TextField id="reg-email" label="Email" type="email" autoComplete="email" placeholder="name@example.com" bound={form.bind("email")} error={form.error("email")} testid="register-email" />
        <Password bound={form.bind("password")} error={form.error("password")} autoComplete="new-password" testid="register-password">
          <ul className="pwrules" aria-label="Password requirements" data-testid="password-rules">
            {passwordRules.map((r) => {
              const ok = r.test(pw);
              return <li key={r.id} className={ok ? "is-ok" : ""} data-testid={`password-rule-${r.id}`}>{ok ? <Check size={14} strokeWidth={3} /> : <Circle size={10} />} {r.label}</li>;
            })}
          </ul>
        </Password>
        <button className="en-btn en-btn--primary en-btn--lg en-btn--block" type="submit" disabled={register.isPending} aria-busy={register.isPending} data-testid="register-submit">{register.isPending ? <span className="en-spinner" /> : "Create account"}</button>
        <GoogleButton next={next} />
        <p className="auth__switch">Already have an account? <Link className="en-link" to={`/login?next=${encodeURIComponent(next)}`} data-testid="go-login">Sign in</Link></p>
      </form>
      <AuthAside />
    </main>
  );
}
