import { Component, lazy, Suspense, useEffect, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Header, { Footer } from "./components/Header";
import { BootDone, ErrorState, PageLoader } from "./components/ui";
import { useMe } from "./lib/store";
import Home from "./pages/Home";

const Store = lazy(() => import("./pages/Store"));
const SearchPage = lazy(() => import("./pages/Store").then((m) => ({ default: m.SearchPage })));
const Product = lazy(() => import("./pages/Product"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Orders = lazy(() => import("./pages/Orders"));
const OrderDetail = lazy(() => import("./pages/Orders").then((m) => ({ default: m.OrderDetail })));
const Favorites = lazy(() => import("./pages/Orders").then((m) => ({ default: m.Favorites })));
const Login = lazy(() => import("./pages/Auth"));
const Register = lazy(() => import("./pages/Auth").then((m) => ({ default: m.Register })));

class Boundary extends Component<{ children: ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  render() {
    return this.state.err ? (
      <main className="en-container page" data-testid="page-500"><BootDone /><ErrorState title="This page crashed" message="Something unexpected happened on our side. Reload to try again." onRetry={() => location.reload()} /></main>
    ) : this.props.children;
  }
}

function RequireAuth({ children }: { children: ReactNode }) {
  const me = useMe();
  const loc = useLocation();
  if (me.isLoading) return <PageLoader label="Checking your session…" testid="session-loader" />;
  if (!me.data) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}&reason=auth`} replace />;
  return <>{children}</>;
}

export function NotFound() {
  return (
    <main className="en-container page nf" data-testid="page-404">
      <span className="nf__code" aria-hidden="true">404</span>
      <h1>This page has no key</h1>
      <p>The link may be old or mistyped. Try the search above or browse the store.</p>
      <a className="en-btn en-btn--primary" href="/store">Browse the store</a>
    </main>
  );
}

export default function App() {
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <Header />
      <Boundary>
        <Suspense fallback={<PageLoader />}>
          <div id="main" className="route" key={loc.pathname}>
            <BootDone />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/store" element={<Store />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/p/:slug" element={<Product />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
              <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
              <Route path="/orders/:id" element={<RequireAuth><OrderDetail /></RequireAuth>} />
              <Route path="/wishlist" element={<Navigate to="/favorites" replace />} />
              <Route path="/favorites" element={<RequireAuth><Favorites /></RequireAuth>} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </Suspense>
      </Boundary>
      <Footer />
    </>
  );
}
