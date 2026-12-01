import os, requests, re, json
B = os.environ.get("NEMX_URL", "http://localhost:3000").rstrip("/")
UAS = ["Mozilla/5.0 (compatible; ChatGPT-User/1.0; +https://openai.com/bot)", "GPTBot/1.1"]
res = []
def chk(name, cond, extra=""):
    res.append(cond); print(("PASS " if cond else "FAIL ") + name, extra if not cond else "")

def get(p, ua=UAS[0], **kw):
    return requests.get(B + p, headers={"User-Agent": ua}, timeout=30, **kw)

for ua in UAS:
    print("== UA", ua[:30])
    r = get("/", ua); h = r.text
    root = re.search(r'<div id="root">(.*?)</div>\s*<script', h, re.S)
    root = root.group(1) if root else ""
    chk("home 200", r.status_code == 200, r.status_code)
    chk("home root has h1", "<h1>" in root, root[:200])
    for t in ["Best sellers", "Deals of the week", "Shop by platform"]:
        chk("home " + t, t in root)
    chk("home product links", "/p/" in root)
    chk("home EUR price", "€" in root)
    chk("home no DEMO-", "DEMO-" not in h)
    r = get("/p/elden-ring", ua); h = r.text
    print(r.status_code)
    chk("pdp 200", r.status_code == 200)
    chk("pdp title", "<title>Elden Ring key — compare prices | NemX</title>" in h)
    chk("pdp meta description", 'name="description"' in h)
    chk("pdp h1", "<h1>Elden Ring</h1>" in h)
    chk("pdp developer/publisher", "Developer" in h and "Publisher" in h)
    chk("pdp offers table", "<h2>Offers</h2>" in h and "<th>Seller</th>" in h and "<th>Platform</th>" in h and "<th>Activation region</th>" in h and "<th>Price</th>" in h and "<th>Availability</th>" in h)
    chk("pdp rows", "<tr><td>" in h)
    m = re.search(r'<script type="application/ld\+json">(.*?)</script>', h, re.S)
    chk("pdp jsonld", bool(m))
    if m:
        j = json.loads(m.group(1)); chk("jsonld Product+AggregateOffer", j.get("@type") == "Product" and j.get("offers", {}).get("@type") == "AggregateOffer", j)
    chk("pdp no DEMO-", "DEMO-" not in h)
    chk("pdp canonical", 'rel="canonical"' in h)
    chk("pdp og", 'property="og:title"' in h)
    for p in ["/store", "/store?platform=steam", "/search?q=witcher"]:
        r = get(p, ua); chk(p + " 200", r.status_code == 200, r.status_code)
        chk(p + " has products", "/p/" in r.text and "<li><a" in r.text)
        chk(p + " no DEMO-", "DEMO-" not in r.text)
    r = get("/p/does-not-exist", ua); chk("404 product text", "Product not found" in r.text, r.status_code); print(" status", r.status_code)

print("== XSS")
r = get("/search?q=<script>alert(1)</script>")
chk("xss no raw script", "<script>alert(1)</script>" not in r.text)
chk("xss escaped present", "&lt;script&gt;alert(1)&lt;/script&gt;" in r.text, r.text[r.text.find('root'):][:300])
r = get('/search?q="><img src=x onerror=alert(1)>')
chk("xss img", "<img src=x" not in r.text)
r = get("/search?q=%27%22%3C%2Ftitle%3E%3Cscript%3Ex%3C%2Fscript%3E")
chk("xss title", "<script>x</script>" not in r.text)
print("== robots/sitemap")
r = get("/robots.txt"); chk("robots", r.status_code == 200 and "text/plain" in r.headers["content-type"] and "GPTBot" in r.text and "Sitemap:" in r.text, (r.status_code, r.headers.get("content-type")))
print(r.text)
r = get("/sitemap.xml"); print(r.headers.get("content-type"), r.status_code)
chk("sitemap", r.status_code == 200 and "xml" in r.headers["content-type"] and "<urlset" in r.text and "/p/elden-ring" in r.text)
import xml.dom.minidom
try:
    xml.dom.minidom.parseString(r.content); chk("sitemap valid xml", True)
except Exception as e: chk("sitemap valid xml", False, e)
n = r.text.count("/p/")
pl = requests.get(B + "/api/v1/products?per_page=200").json()
print("sitemap /p/ count", n, "products api keys", list(pl.keys()) if isinstance(pl, dict) else len(pl))
print("== api seo")
r = requests.get(B + "/api/v1/seo", params={"path": "/p/elden-ring", "origin": "https://example.com"})
j = r.json(); chk("seo api", r.status_code == 200 and all(k in j for k in ["title", "description", "canonical", "html", "jsonld", "status"]))
chk("seo canonical uses origin", j["canonical"].startswith("https://example.com"), j["canonical"])
r = requests.get(B + "/api/v1/seo", params={"path": "/p/elden-ring", "origin": "javascript:alert(1)"})
j = r.json(); chk("seo bad origin ignored", r.status_code == 200 and "javascript" not in j["canonical"] and j["canonical"].startswith("http"), j["canonical"])
r = requests.get(B + "/api/v1/seo", params={"path": "p/elden-ring"}); chk("seo path 422", r.status_code == 422, r.status_code)
r = requests.get(B + "/api/v1/seo", params={"path": "/" + "a" * 400}); chk("seo long path 422", r.status_code == 422, r.status_code)
print(sum(res), "/", len(res))
