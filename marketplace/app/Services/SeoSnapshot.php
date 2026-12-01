<?php

namespace App\Services;

use App\Models\Offer;
use App\Models\Product;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Server-rendered, read-only HTML snapshot of a page for clients that do not run JavaScript
 * (ChatGPT / GPTBot, search engines, link previews). Same data as the SPA, straight from PostgreSQL.
 * The SPA replaces this markup on mount (createRoot), so users see the normal app.
 */
class SeoSnapshot
{
    private const SITE = 'NemX';
    private const TAGLINE = 'Game keys compared honestly: several sellers per game, region compatibility checked before you pay, instant delivery.';

    /** @return array{title:string,description:string,canonical:string,image:?string,html:string,jsonld:array,status:int} */
    public function render(string $path, string $origin): array
    {
        $parts = parse_url($path) ?: [];
        $route = '/'.trim($parts['path'] ?? '/', '/');
        parse_str($parts['query'] ?? '', $query);

        if (preg_match('#^/p/([a-z0-9-]+)$#', $route, $m)) {
            return $this->product($m[1], $origin);
        }
        if ($route === '/store' || $route === '/search') {
            return $this->listing($route, $query, $origin);
        }
        if ($route === '/') {
            return $this->home($origin);
        }

        if (preg_match('#^/(cart|checkout|orders(/\d+)?|favorites|wishlist|login|register)$#', $route)) {
            return $this->page(self::SITE.' — game key marketplace', self::TAGLINE, $origin.$route, $this->intro().$this->platformLinks($origin), [], 200);
        }

        // Unknown path: never echo it back into canonical/og:url, point crawlers at the home page instead.
        return $this->page('Not found | '.self::SITE, 'This page does not exist.', $origin.'/', '<h1>Page not found</h1>'.$this->platformLinks($origin), [], 404);
    }

    private function home(string $origin): array
    {
        $cards = $this->cards(Product::query()->where('is_active', true)->orderByDesc('sales_count')->limit(12)->get());
        $deals = $cards->filter(fn ($c) => $c['discount'])->sortByDesc('discount')->take(8);
        $html = $this->intro()
            .$this->section('Best sellers', $this->cardList($cards, $origin))
            .$this->section('Deals of the week', $this->cardList($deals, $origin))
            .$this->section('Shop by platform', $this->platformLinks($origin));

        return $this->page(self::SITE.' — game keys, compared honestly', self::TAGLINE, $origin.'/', $html, [
            '@context' => 'https://schema.org', '@type' => 'WebSite', 'name' => self::SITE, 'url' => $origin.'/',
            'potentialAction' => ['@type' => 'SearchAction', 'target' => $origin.'/search?q={search_term_string}', 'query-input' => 'required name=search_term_string'],
        ], 200);
    }

    private function listing(string $route, array $q, string $origin): array
    {
        $term = trim((string) ($q['q'] ?? ''));
        $platform = is_string($q['platform'] ?? null) ? $q['platform'] : null;
        $category = is_string($q['category'] ?? null) ? explode(',', $q['category']) : null;
        $products = Product::query()->where('is_active', true)
            ->when($term !== '', fn ($b) => $b->where(fn ($w) => $w->where('title', 'ILIKE', '%'.addcslashes(Str::limit($term, 80, ''), '%_\\').'%')
                ->orWhereRaw('similarity(title, ?) > 0.25', [Str::limit($term, 80, '')])))
            ->when($category, fn ($b) => $b->whereIn('category', $category))
            ->when($platform, fn ($b) => $b->whereHas('activeOffers', fn ($o) => $o->where('platform', $platform)))
            ->orderByDesc('sales_count')->limit(60)->get();
        $cards = $this->cards($products);
        $label = $platform ? (config("marketplace.platforms.$platform.label") ?? $platform).' ' : '';
        $title = $term !== '' ? "Search results for “{$term}”" : "All {$label}products";
        $html = '<h1>'.e($title).'</h1><p>'.e($cards->count().' products. Prices are the lowest current offer in EUR; open a product to compare every seller and check where the key activates.').'</p>'
            .$this->cardList($cards, $origin).$this->section('Platforms', $this->platformLinks($origin));

        return $this->page($title.' | '.self::SITE, "{$title} on ".self::SITE.'. '.self::TAGLINE, $origin.$route.($term !== '' ? '?q='.rawurlencode($term) : ''), $html, [
            '@context' => 'https://schema.org', '@type' => 'ItemList', 'name' => $title,
            'itemListElement' => $cards->values()->map(fn ($c, $i) => ['@type' => 'ListItem', 'position' => $i + 1, 'url' => $origin.'/p/'.$c['slug'], 'name' => $c['title']])->all(),
        ], 200);
    }

    private function product(string $slug, string $origin): array
    {
        $p = Product::query()->where('slug', $slug)->where('is_active', true)->first();
        if (! $p) {
            return $this->page('Not found | '.self::SITE, 'This page does not exist.', $origin.'/p/'.$slug, '<h1>Product not found</h1>'.$this->platformLinks($origin), [], 404);
        }
        $offers = Offer::query()->where('product_id', $p->id)->where('is_active', true)->withStock()->with('seller')->orderBy('price_minor')->get();
        $inStock = $offers->filter(fn ($o) => $o->stock > 0);
        $low = $inStock->min('price_minor');
        $url = $origin.'/p/'.$p->slug;
        $rows = $offers->map(fn (Offer $o) => '<tr><td>'.e($o->seller->name).' (demo rating '.e(number_format((float) $o->seller->rating, 1)).')</td><td>'.e($this->platform($o->platform)).'</td><td>'.e($this->region($o->region)).'</td><td>'
            .e($this->eur($o->price_minor)).($o->original_price_minor ? ' <s>'.e($this->eur($o->original_price_minor)).'</s>' : '').'</td><td>'.($o->stock > 0 ? 'In stock' : 'Out of stock').'</td></tr>')->implode('');
        $facts = array_filter([
            'Type' => Str::headline($p->category), 'Developer' => $p->developer, 'Publisher' => $p->publisher,
            'Release date' => $p->release_date?->format('j M Y'), 'Genres' => $p->genres ? implode(', ', $p->genres) : null,
        ]);
        $html = '<nav><a href="'.e($origin).'/">Home</a> / <a href="'.e($origin).'/store">Store</a> / '.e($p->title).'</nav>'
            .'<h1>'.e($p->title).'</h1>'
            .'<p><strong>'.($low !== null ? 'From '.e($this->eur($low)) : 'Currently out of stock').'</strong> · '.e($offers->count().' '.Str::plural('offer', $offers->count())).' from different sellers</p>'
            .'<img src="'.e($this->abs($p->image_path, $origin)).'" alt="'.e($p->title.' cover art').'" width="300" height="450">'
            .'<p>'.e($p->description).'</p>'
            .'<dl>'.collect($facts)->map(fn ($v, $k) => '<dt>'.e($k).'</dt><dd>'.e((string) $v).'</dd>')->implode('').'</dl>'
            .'<h2>Offers</h2><table><thead><tr><th>Seller</th><th>Platform</th><th>Activation region</th><th>Price</th><th>Availability</th></tr></thead><tbody>'.$rows.'</tbody></table>'
            .'<p>Region rule: a key only activates on accounts from its activation region. Payments on this demo store are simulated; no real money is charged.</p>';
        $jsonld = ['@context' => 'https://schema.org', '@type' => 'Product', 'name' => $p->title, 'description' => Str::limit(strip_tags($p->description), 300), 'image' => $this->abs($p->image_path, $origin), 'url' => $url, 'sku' => 'nemx-'.$p->id];
        if ($p->publisher) {
            $jsonld['brand'] = ['@type' => 'Brand', 'name' => $p->publisher];
        }
        if ($inStock->isNotEmpty()) {
            $jsonld['offers'] = ['@type' => 'AggregateOffer', 'priceCurrency' => 'EUR', 'lowPrice' => number_format($low / 100, 2, '.', ''), 'highPrice' => number_format($inStock->max('price_minor') / 100, 2, '.', ''), 'offerCount' => $inStock->count(), 'availability' => 'https://schema.org/InStock'];
        }
        $desc = $p->title.($low !== null ? ' from '.$this->eur($low) : '').' — compare '.$offers->count().' '.Str::plural('seller', $offers->count()).' and check region compatibility on '.self::SITE.'. '.Str::limit(strip_tags($p->description), 110);

        return $this->page($p->title.' key — compare prices | '.self::SITE, $desc, $url, $html, $jsonld, 200, $this->abs($p->image_path, $origin));
    }

    /* ---------- helpers ---------- */

    private function cards(Collection $products): Collection
    {
        $best = Offer::query()->whereIn('product_id', $products->pluck('id'))->where('is_active', true)->withStock()->get()
            ->filter(fn ($o) => $o->stock > 0)->groupBy('product_id')->map(fn ($g) => $g->sortBy('price_minor')->first());

        return $products->map(function (Product $p) use ($best) {
            $o = $best->get($p->id);

            return ['slug' => $p->slug, 'title' => $p->title, 'price' => $o?->price_minor, 'list' => $o?->original_price_minor, 'discount' => $o?->discountPercent(),
                'platform' => $o ? $this->platform($o->platform) : null, 'region' => $o ? $this->region($o->region) : null];
        });
    }

    private function cardList(Collection $cards, string $origin): string
    {
        if ($cards->isEmpty()) {
            return '<p>No products found.</p>';
        }

        return '<ul>'.$cards->map(fn ($c) => '<li><a href="'.e($origin.'/p/'.$c['slug']).'">'.e($c['title']).'</a> — '
            .($c['price'] !== null ? e($this->eur($c['price'])).($c['discount'] ? ' (−'.$c['discount'].'%, was '.e($this->eur($c['list'])).')' : '').' · '.e($c['platform'].' · '.$c['region']) : 'out of stock')
            .'</li>')->implode('').'</ul>';
    }

    private function platformLinks(string $origin): string
    {
        return '<ul>'.collect(config('marketplace.platforms'))->map(fn ($p, $code) => '<li><a href="'.e($origin.'/store?platform='.$code).'">'.e($p['label']).' keys</a></li>')->implode('')
            .'<li><a href="'.e($origin).'/store?category=gift-card,subscription">Gift cards &amp; subscriptions</a></li><li><a href="'.e($origin).'/store?sort=discount">Deals</a></li></ul>';
    }

    private function intro(): string
    {
        return '<h1>'.self::SITE.' — game keys, compared honestly</h1><p>'.e(self::TAGLINE).'</p>'
            .'<p>Demo marketplace built for an internship assignment: sellers and ratings are fictional, keys are fake DEMO codes and payments are simulated.</p>';
    }

    private function section(string $title, string $body): string
    {
        return '<section><h2>'.e($title).'</h2>'.$body.'</section>';
    }

    private function page(string $title, string $description, string $canonical, string $html, array $jsonld, int $status, ?string $image = null): array
    {
        return ['title' => $title, 'description' => Str::limit($description, 300), 'canonical' => $canonical, 'image' => $image, 'html' => '<main class="ssr">'.$html.'</main>', 'jsonld' => $jsonld, 'status' => $status];
    }

    /** Head + body markup ready to drop into the SPA shell. */
    public function inject(string $shell, array $s): string
    {
        $head = '<title>'.e($s['title']).'</title>'
            .'<meta name="description" content="'.e($s['description']).'">'
            .'<link rel="canonical" href="'.e($s['canonical']).'">'
            .'<meta property="og:type" content="website"><meta property="og:site_name" content="'.self::SITE.'">'
            .'<meta property="og:title" content="'.e($s['title']).'"><meta property="og:description" content="'.e($s['description']).'">'
            .'<meta property="og:url" content="'.e($s['canonical']).'">'.($s['image'] ? '<meta property="og:image" content="'.e($s['image']).'">' : '')
            .'<meta name="twitter:card" content="summary_large_image">'
            .($s['jsonld'] ? '<script type="application/ld+json">'.json_encode($s['jsonld'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG).'</script>' : '');
        $shell = preg_replace('#<title>.*?</title>#s', '', $shell, 1);
        $shell = preg_replace('#<meta name="description"[^>]*>#', '', $shell, 1);

        return str_replace(['<!--seo-head-->', '<!--seo-body-->'], [$head, $s['html']], $shell);
    }

    private function eur(int $minor): string
    {
        return '€'.number_format($minor / 100, 2, '.', ',');
    }

    private function platform(string $c): string
    {
        return config("marketplace.platforms.$c.label") ?? $c;
    }

    private function region(string $c): string
    {
        return config("marketplace.regions.$c.label") ?? $c;
    }

    private function abs(string $path, string $origin): string
    {
        return str_starts_with($path, 'http') ? $path : $origin.$path;
    }
}
