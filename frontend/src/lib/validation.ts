/* Client-side checks mirror the Laravel FormRequests (server is still the source of truth). Messages say exactly what to fix. */
export type Validator = (value: string) => string | null;

export const validateEmail: Validator = (raw) => {
  const v = raw.trim();
  if (!v) return "Enter your email address.";
  if (/\s/.test(v)) return "Email can't contain spaces.";
  if (v.length > 254) return "Email is too long (254 characters max).";
  const at = v.split("@").length - 1;
  if (at === 0) return `Add the "@" and your email provider, for example ${v}@gmail.com.`;
  if (at > 1) return "Email can contain only one \"@\".";
  const [local, domain] = v.split("@");
  if (!local) return "Add the part before \"@\", for example name@example.com.";
  if (!domain) return `Add the email provider after "@", for example ${local}@gmail.com.`;
  if (!domain.includes(".")) return `"${domain}" is missing an ending such as .com or .de.`;
  if (/\.\./.test(v) || domain.startsWith(".") || domain.endsWith(".")) return "Check the dots in the email address.";
  if (!/^[^@\s]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(v)) return "This doesn't look like a valid email address. Use the format name@example.com.";
  return null;
};

export const validateName: Validator = (raw) => {
  const v = raw.trim();
  if (!v) return "Enter your name, it appears on your orders.";
  if (v.length < 2) return "Name must be at least 2 characters.";
  if (v.length > 60) return "Name must be 60 characters or fewer.";
  if (!/^[\p{L}][\p{L}\p{M}' .-]*$/u.test(v)) return "Use letters, spaces, apostrophes or hyphens only.";
  return null;
};

export const passwordRules = [
  { id: "length", label: "At least 8 characters", test: (v: string) => v.length >= 8 },
  { id: "letter", label: "At least one letter", test: (v: string) => /\p{L}/u.test(v) },
  { id: "number", label: "At least one number", test: (v: string) => /\d/.test(v) },
];

export const validateNewPassword: Validator = (v) => {
  if (!v) return "Create a password.";
  if (v.length > 72) return "Password must be 72 characters or fewer.";
  const missing = passwordRules.filter((r) => !r.test(v)).map((r) => r.label.toLowerCase());
  return missing.length ? `Password needs ${missing.join(", ").replace(/^at least /, "at least ")}.` : null;
};

export const validateLoginPassword: Validator = (v) => (v ? null : "Enter your password.");
