/* "Add to cart" feedback: a small copy of the cover flies along an arc into the header cart, then the cart bumps.
   Only transform/opacity are animated (Web Animations API). Reduced motion: no flight, just the bump. */
export const CART_BUMP_EVENT = "nemx:cart-bump";

const reduced = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function cartTarget(): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>("[data-testid=header-cart-button]"));
  return all.find((el) => el.offsetParent !== null) ?? null;
}

export function bumpCart() {
  window.dispatchEvent(new CustomEvent(CART_BUMP_EVENT));
}

export function flyToCart(from: Element | null | undefined, image?: string | null) {
  const target = cartTarget();
  if (!from || !target || reduced() || typeof document.body.animate !== "function") { bumpCart(); return; }
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const size = 56;
  const startX = a.left + a.width / 2 - size / 2;
  const startY = a.top + a.height / 2 - size / 2;
  const dx = b.left + b.width / 2 - size / 2 - startX;
  const dy = b.top + b.height / 2 - size / 2 - startY;

  const el = document.createElement("div");
  el.className = "fly";
  el.setAttribute("aria-hidden", "true");
  el.style.left = `${startX}px`;
  el.style.top = `${startY}px`;
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  if (image) el.style.backgroundImage = `url("${image.replace(/"/g, "")}")`;
  document.body.appendChild(el);

  // Arc: rise above the straight line, then drop into the cart while shrinking.
  const lift = Math.min(160, Math.max(60, Math.abs(dx) * 0.25));
  const anim = el.animate(
    [
      { transform: "translate3d(0, 0, 0) scale(.6) rotate(0deg)", opacity: 0 },
      { transform: "translate3d(0, 0, 0) scale(1) rotate(-6deg)", opacity: 1, offset: 0.12 },
      { transform: `translate3d(${dx * 0.5}px, ${dy * 0.5 - lift}px, 0) scale(.8) rotate(8deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate3d(${dx}px, ${dy}px, 0) scale(.22) rotate(18deg)`, opacity: 0.35 },
    ],
    { duration: 720, easing: "cubic-bezier(.45, .05, .35, 1)", fill: "forwards" },
  );
  const done = () => { el.remove(); bumpCart(); };
  anim.onfinish = done;
  anim.oncancel = done;
}
