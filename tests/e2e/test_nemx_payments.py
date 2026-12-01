# NemX API regression: catalog/search, auth guard, checkout + demo payment (success, decline->retry, idempotency), order isolation, key reveal
import os
import uuid
import pytest
import requests

U = os.environ.get("NEMX_URL", "http://localhost:3000").rstrip("/")
B = U + "/api/v1"
BUYER = ("t25133@example.com", "Password123!")


def sess():
    s = requests.Session()
    s.get(U + "/api/sanctum/csrf-cookie", headers={"Referer": U + "/", "Origin": U})
    tok = requests.utils.unquote(s.cookies.get("XSRF-TOKEN", ""))
    s.headers.update({"X-XSRF-TOKEN": tok, "Referer": U + "/", "Origin": U, "Accept": "application/json"})
    return s


def idem():
    return uuid.uuid4().hex + "-t"


@pytest.fixture(scope="module")
def buyer():
    s = sess()
    r = s.post(B + "/login", json={"email": BUYER[0], "password": BUYER[1]})
    if r.status_code != 200:
        pytest.skip(f"login failed {r.status_code} {r.text[:200]}")
    tok = requests.utils.unquote(s.cookies.get("XSRF-TOKEN", ""))
    s.headers["X-XSRF-TOKEN"] = tok
    return s


@pytest.fixture(scope="module")
def offer():
    p = requests.get(B + "/products/elden-ring").json()["data"]
    offers = requests.get(B + f"/products/{p['id']}/offers").json()["data"]
    return offers[0]


# --- catalog / search
def test_homepage_blocks():
    j = requests.get(B + "/homepage").json()
    types = [b["type"] for b in j["data"]]
    assert "hero" in types and len(types) >= 3


@pytest.mark.parametrize("q,slug", [("cyberpnk", "cyberpunk"), ("witcher", "witcher"), ("elden", "elden-ring")])
def test_typo_search(q, slug):
    j = requests.get(B + "/products", params={"q": q}).json()
    assert any(slug in x["slug"] for x in j["data"]), [x["slug"] for x in j["data"]]


# --- SEO snapshot for non-JS clients
def test_ssr_snapshot_in_html():
    html = requests.get(U + "/").text
    assert '<main class="ssr"' in html and 'data-testid="boot-splash"' in html and ".js #root > .ssr" in html


# --- auth guard
def test_checkout_requires_auth(offer):
    r = sess().post(B + "/checkout", json={"items": [{"offer_id": offer["id"], "quantity": 1}]})
    assert r.status_code == 401


def _checkout(s, offer):
    q = s.post(B + "/cart/quote", json={"items": [{"offer_id": offer["id"], "quantity": 1}]}).json()["data"]
    r = s.post(B + "/checkout", json={"items": [{"offer_id": offer["id"], "quantity": 1}], "expected_total_minor": q["total"]["amount_minor"]})
    assert r.status_code in (200, 201), r.text[:300]
    o = r.json()["data"]
    assert o["status"] == "pending_payment"
    return o


# --- payment success + idempotent replay
def test_pay_success_and_idempotent(buyer, offer):
    o = _checkout(buyer, offer)
    k = idem()
    r1 = buyer.post(B + f"/demo-payments/{o['id']}/succeed", headers={"Idempotency-Key": k})
    assert r1.status_code == 200, r1.text[:300]
    assert r1.json()["data"]["status"] == "paid"
    r2 = buyer.post(B + f"/demo-payments/{o['id']}/succeed", headers={"Idempotency-Key": k})
    assert r2.status_code == 200 and r2.json()["data"]["status"] == "paid"
    got = buyer.get(B + f"/orders/{o['id']}").json()["data"]
    assert got["status"] == "paid"
    item = got["items"][0]
    rv = buyer.post(B + f"/orders/{o['id']}/items/{item['id']}/reveal")
    assert rv.status_code == 200 and rv.json()["data"]["code"]


# --- decline then retry on same order
def test_decline_then_retry(buyer, offer):
    o = _checkout(buyer, offer)
    r = buyer.post(B + f"/demo-payments/{o['id']}/fail", headers={"Idempotency-Key": idem()})
    assert r.status_code in (402, 409, 422), r.text[:300]
    assert r.json()["error"]["code"] == "PAYMENT_DECLINED"
    assert buyer.get(B + f"/orders/{o['id']}").json()["data"]["status"] == "pending_payment"
    r = buyer.post(B + f"/demo-payments/{o['id']}/succeed", headers={"Idempotency-Key": idem()})
    assert r.status_code == 200 and r.json()["data"]["status"] == "paid"


def test_missing_idempotency_key(buyer, offer):
    r = buyer.post(B + "/demo-payments/2/succeed")
    assert r.status_code in (400, 422)


# --- order isolation
def test_foreign_order_not_found():
    s = sess()
    em = f"test_{uuid.uuid4().hex[:8]}@example.com"
    r = s.post(B + "/register", json={"name": "TEST_user", "email": em, "password": "Password123!", "password_confirmation": "Password123!"})
    assert r.status_code in (200, 201), r.text[:300]
    s.headers["X-XSRF-TOKEN"] = requests.utils.unquote(s.cookies.get("XSRF-TOKEN", ""))
    assert s.get(B + "/orders/2").status_code in (403, 404)
    assert s.get(B + "/orders").json()["data"] == []


# --- demo restock: regular offer never drops below 2 available after purchases
def _stock(product_id, offer_id):
    offers = requests.get(B + f"/products/{product_id}/offers").json()["data"]
    return next(o for o in offers if o["id"] == offer_id)


def test_demo_restock_regular_offer(buyer, offer):
    pid = requests.get(B + "/products/elden-ring").json()["data"]["id"]
    for _ in range(4):
        before = _stock(pid, offer["id"])["stock"]
        o = _checkout(buyer, offer)
        r = buyer.post(B + f"/demo-payments/{o['id']}/succeed", headers={"Idempotency-Key": idem()})
        assert r.status_code == 200, r.text[:300]
        after = _stock(pid, offer["id"])
        assert after["stock"] >= 2 and after["in_stock"], (before, after)


# --- edge-case offers untouched (read-only: we never buy them)
def test_edge_case_offers_untouched():
    for slug, seller, mx in [("hades", "Nordlight Games", 1), ("terraria", "Keyforge Depot", 0)]:
        pid = requests.get(B + f"/products/{slug}").json()["data"]["id"]
        offers = requests.get(B + f"/products/{pid}/offers").json()["data"]
        o = next(x for x in offers if x["seller"]["name"] == seller)
        assert o["stock"] <= mx, o


def test_hero_copy():
    j = requests.get(B + "/homepage").json()
    assert "Compare sellers side by side and pick a key that works where you play." in str(j)
