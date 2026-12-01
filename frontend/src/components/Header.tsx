import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Heart, LogIn, LogOut, Menu, Package, Search, ShoppingCart, User as UserIcon, UserPlus, X } from "lucide-react";
import { useAuthActions, useCart, useMe, useMeta, usePrefs, useToast } from "@/lib/store";
import SearchBox from "./SearchBox";
import LocaleSwitcher from "./LocaleSwitcher";
import CategoryDrawer from "./CategoryDrawer";
import { CART_BUMP_EVENT } from "@/lib/flyToCart";
import { Logo } from "./ui";

export default function Header() {
  const meta = useMeta().data;
  const { country, setCountry } = usePrefs();
  const me = useMe();
  const cart = useCart();
  const { logout } = useAuthActions();
  const toast = useToast();
  const nav = useNavigate();
  const loc = useLocation();
  const [mobileSearch, setMobileSearch] = useState(false);
  const [menu, setMenu] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [bump, setBump] = useState(false);
  const [bumpKey, setBumpKey] = useState(0);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = () => { setBump(true); setBumpKey((k) => k + 1); clearTimeout(t); t = setTimeout(() => setBump(false), 650); };
    window.addEventListener(CART_BUMP_EVENT, on);
    return () => { window.removeEventListener(CART_BUMP_EVENT, on); clearTimeout(t); };
  }, []);
  useEffect(() => { setMenu(false); setMobileSearch(false); }, [loc.pathname]);
  // Signed-in users carry their region on the account.
  useEffect(() => { if (me.data?.preferred_region && me.data.preferred_region !== country) setCountry(me.data.preferred_region); }, [me.data?.id]); // eslint-disable-line

  return (
    <header className="hd" data-testid="site-header">
      <div className="hd__top en-container">
        <button type="button" className="hd__icon hd__burger" onClick={() => setDrawer(true)} aria-label="Open categories" aria-expanded={drawer} data-testid="header-categories-button"><Menu size={24} /></button>
        <Link to="/" className="hd__logo" data-testid="header-logo"><Logo /></Link>
        <div className="hd__search"><SearchBox /></div>
        <div className="hd__right">
          <button type="button" className="hd__icon hd__search-btn" onClick={() => setMobileSearch(true)} aria-label="Search" data-testid="header-search-open"><Search size={22} /></button>
          <LocaleSwitcher />
          {me.data ? (
            <div className="hd__acct">
              <button type="button" className="hd__icon" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-haspopup="menu" aria-label="Account menu" data-testid="header-account-button">
                <span className="hd__avatar">{me.data.name.slice(0, 1).toUpperCase()}</span>
              </button>
              {menu && (
                <div className="hd__menu" role="menu" data-testid="account-menu">
                  <div className="hd__menu-head"><b>{me.data.name}</b><span>{me.data.email}</span></div>
                  <Link role="menuitem" to="/orders" data-testid="menu-orders"><Package size={16} /> My orders & keys</Link>
                  <Link role="menuitem" to="/favorites" data-testid="menu-favorites"><Heart size={16} /> Wishlist</Link>
                  <button role="menuitem" type="button" onClick={() => logout.mutate(undefined, { onSettled: () => { toast("Signed out"); nav("/"); } })} data-testid="menu-logout"><LogOut size={16} /> Sign out</button>
                </div>
              )}
            </div>
          ) : me.isLoading ? (
            <span className="hd__avatar hd__avatar--pending" aria-hidden="true" data-testid="header-session-pending" />
          ) : (
            <div className="hd__auth">
              <Link to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} className="hd__login" data-testid="header-login"><LogIn size={18} /><span>Log in</span></Link>
              <Link to={`/register?next=${encodeURIComponent(loc.pathname + loc.search)}`} className="en-btn en-btn--outline hd__register" data-testid="header-register"><UserPlus size={16} /><span>Register</span></Link>
              <Link to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} className="hd__icon hd__signin-m" aria-label="Log in" data-testid="header-signin"><UserIcon size={22} /></Link>
            </div>
          )}
          <Link to="/cart" className={`hd__icon hd__cart ${cart.count > 0 ? "has-items" : ""} ${bump ? "is-bump" : ""}`} aria-label={`Cart, ${cart.count} ${cart.count === 1 ? "item" : "items"}`} data-testid="header-cart-button">
            <span className="hd__cart-ico"><ShoppingCart size={22} /></span>
            {cart.count > 0 && <span className="hd__cart-label">Cart</span>}
            {cart.count > 0 && <span className="hd__badge" key={`${cart.count}-${bumpKey}`} data-testid="header-cart-count">{cart.count > 99 ? "99+" : cart.count}</span>}
            <span className="hd__cart-ring" aria-hidden="true" key={bumpKey} />
          </Link>
        </div>
      </div>
      <nav className="hd__nav" aria-label="Categories">
        <div className="en-container hd__nav-in">
          {[
            { to: "/store", label: "All products", id: "nav-store" },
            ...(meta?.platforms ?? []).map((p) => ({ to: `/store?platform=${p.code}`, label: p.label, id: `nav-platform-${p.code}` })),
            { to: "/store?category=gift-card,subscription", label: "Gift cards & subs", id: "nav-gift-cards" },
            { to: "/store?sort=discount", label: "Deals", id: "nav-deals", promo: true },
          ].map((l) => {
            const on = loc.pathname + loc.search === l.to;
            return <Link key={l.id} to={l.to} className={`hd__link${l.promo ? " hd__link--promo" : ""}${on ? " active" : ""}`} aria-current={on ? "page" : undefined} data-testid={l.id}>{l.label}</Link>;
          })}
        </div>
      </nav>
      <CategoryDrawer open={drawer} onClose={() => setDrawer(false)} />
      {mobileSearch && (
        <div className="hd__msearch" data-testid="mobile-search">
          <SearchBox autoFocus onDone={() => setMobileSearch(false)} />
          <button type="button" className="hd__icon" onClick={() => setMobileSearch(false)} aria-label="Close search"><X size={22} /></button>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="ft" data-testid="site-footer">
      <div className="en-container ft__in">
        <div><Logo /><p className="ft__note">Demo marketplace built for an internship assignment. Keys are fake <code>DEMO-</code> codes and payments are simulated: no real money is ever charged.</p></div>
        <div className="ft__cols">
          <div><b>Shop</b><Link to="/store">All products</Link><Link to="/store?sort=discount">Deals</Link><Link to="/store?category=gift-card,subscription">Gift cards</Link></div>
          <div><b>Account</b><Link to="/orders">Orders & keys</Link><Link to="/favorites">Wishlist</Link><Link to="/cart">Cart</Link></div>
        </div>
        <p className="ft__legal">Game art © respective publishers, official store assets used for a non-commercial demo. Platform logos via simple-icons (CC0), trademarks of their owners. Flags: flag-icons (MIT). Font: Metropolis (SIL OFL).</p>
      </div>
    </footer>
  );
}
