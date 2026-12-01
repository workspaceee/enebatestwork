<?php

namespace Tests\Feature;

use App\Models\DigitalKey;
use App\Models\HomepageSection;
use App\Models\Offer;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** spec §12 mandatory backend tests + FX snapshot. Runs on PostgreSQL (pg_trgm) with the demo seed. */
class MarketplaceTest extends TestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    private function offer(string $slug, string $seller): Offer
    {
        return Offer::whereHas('product', fn ($q) => $q->where('slug', $slug))->whereHas('seller', fn ($q) => $q->where('slug', $seller))->firstOrFail();
    }

    private function buyer(string $email = 'a@test.dev'): User
    {
        return User::create(['name' => 'Buyer', 'email' => $email, 'password' => 'Secret123']);
    }

    private function checkout(User $u, Offer $o, int $qty = 1, array $headers = [])
    {
        return $this->actingAs($u)->withHeaders($headers)->postJson('/api/v1/checkout', ['items' => [['offer_id' => $o->id, 'quantity' => $qty]]]);
    }

    private function pay(User $u, int $orderId, string $key = 'key-0000000000000001')
    {
        return $this->actingAs($u)->withHeaders(['Idempotency-Key' => $key])->postJson("/api/v1/demo-payments/$orderId/succeed");
    }

    public function test_guest_can_browse_homepage_catalog_product_and_offers(): void
    {
        $this->getJson('/api/v1/homepage')->assertOk()->assertJsonPath('data.0.type', 'hero')->assertJsonCount(4, 'data');
        $this->getJson('/api/v1/products')->assertOk()->assertJsonPath('meta.total', 28);
        $p = Product::where('slug', 'elden-ring')->first();
        $this->getJson('/api/v1/products/elden-ring')->assertOk()->assertJsonPath('data.title', 'Elden Ring');
        $this->getJson("/api/v1/products/{$p->id}/offers")->assertOk()->assertJsonCount(2, 'data');
    }

    public function test_catalog_filters_sort_and_pagination_keep_filters(): void
    {
        $res = $this->getJson('/api/v1/products?platform=steam&region=EUROPE&min_price=10&max_price=30&sort=price_asc')->assertOk();
        $prices = collect($res->json('data'))->pluck('price.amount_minor');
        $this->assertNotEmpty($prices);
        $this->assertEquals($prices->sort()->values()->all(), $prices->all());
        $this->assertTrue($prices->every(fn ($p) => $p >= 1000 && $p <= 3000));
        $page2 = $this->getJson('/api/v1/products?platform=steam&per_page=5&page=2')->assertOk();
        $this->assertSame(2, $page2->json('meta.page'));
        $this->assertTrue(collect($page2->json('data'))->every(fn ($p) => in_array('steam', $p['platforms'], true)));
        $this->getJson('/api/v1/products?sort=drop_table')->assertStatus(422)->assertJsonPath('error.code', 'VALIDATION_FAILED');
    }

    public function test_search_exact_partial_typo_and_empty_query(): void
    {
        $this->getJson('/api/v1/search?q=Hades')->assertJsonPath('data.0.slug', 'hades');
        $this->getJson('/api/v1/search?q=witcher')->assertJsonPath('data.0.slug', 'the-witcher-3-wild-hunt');
        $this->getJson('/api/v1/search?q=elden')->assertJsonPath('data.0.slug', 'elden-ring');
        $this->getJson('/api/v1/search?q=cyberpnk')->assertJsonPath('data.0.slug', 'cyberpunk-2077');
        $this->getJson('/api/v1/search?q=')->assertOk()->assertJsonPath('meta.reason', 'query_too_short')->assertJsonCount(0, 'data');
        $this->getJson("/api/v1/search?q=%27%3B%20DROP%20TABLE%20products%3B--")->assertOk();
        $this->assertSame(28, Product::count());
    }

    public function test_homepage_reads_sections_from_database(): void
    {
        HomepageSection::where('type', 'deals')->update(['title' => 'Changed in DB', 'position' => 0]);
        HomepageSection::create(['type' => 'unknown_widget', 'title' => 'x', 'position' => 9]);
        $res = $this->getJson('/api/v1/homepage')->assertOk();
        $this->assertSame('Changed in DB', $res->json('data.0.title'));
        $this->assertCount(4, $res->json('data'));
    }

    public function test_guest_cannot_checkout_or_list_orders(): void
    {
        $this->postJson('/api/v1/checkout', ['items' => [['offer_id' => 1, 'quantity' => 1]]])->assertStatus(401)->assertJsonPath('error.code', 'UNAUTHENTICATED');
        $this->getJson('/api/v1/orders')->assertStatus(401);
    }

    public function test_server_prices_order_and_price_change_requires_confirmation(): void
    {
        $u = $this->buyer();
        $o = $this->offer('elden-ring', 'pixel-harbor');
        $this->actingAs($u)->postJson('/api/v1/checkout', ['items' => [['offer_id' => $o->id, 'quantity' => 1, 'price' => 1]], 'expected_total_minor' => 1])
            ->assertStatus(409)->assertJsonPath('error.code', 'PRICE_CHANGED')->assertJsonPath('error.quote.total.amount_minor', 3299);
        $this->checkout($u, $o)->assertCreated()->assertJsonPath('data.total.amount_minor', 3299)->assertJsonPath('data.status', 'pending_payment');
    }

    public function test_payment_assigns_key_is_idempotent_and_reveal_works_again(): void
    {
        $u = $this->buyer();
        $order = $this->checkout($u, $this->offer('elden-ring', 'pixel-harbor'))->json('data');
        $this->getJson("/api/v1/orders/{$order['id']}")->assertJsonPath('data.items.0.key_status', 'locked');
        $this->postJson("/api/v1/orders/{$order['id']}/items/{$order['items'][0]['id']}/reveal")->assertStatus(409)->assertJsonPath('error.code', 'ORDER_NOT_PAID');

        $this->pay($u, $order['id'])->assertOk()->assertJsonPath('data.status', 'paid');
        $this->pay($u, $order['id'])->assertOk()->assertJsonPath('meta.replayed', true);
        $this->pay($u, $order['id'], 'key-0000000000000002')->assertOk()->assertJsonPath('meta.replayed', true);
        $this->assertSame(1, DigitalKey::where('status', 'assigned')->count());
        $this->assertSame(1, Order::find($order['id'])->payments()->where('status', 'succeeded')->count());

        $item = $order['items'][0]['id'];
        $first = $this->postJson("/api/v1/orders/{$order['id']}/items/$item/reveal")->assertOk()->json('data.code');
        $this->assertMatchesRegularExpression('/^DEMO-[A-Z0-9]{4}-[A-Z0-9]{4}-\d{4}$/', $first);
        $this->postJson("/api/v1/orders/{$order['id']}/items/$item/reveal")->assertOk()->assertJsonPath('data.code', $first)->assertJsonPath('data.views', 2);
        $this->getJson("/api/v1/orders/{$order['id']}")->assertJsonPath('data.items.0.key_status', 'revealed');
    }

    public function test_cannot_reveal_foreign_order_or_item_from_another_order(): void
    {
        $a = $this->buyer('a@test.dev');
        $b = $this->buyer('b@test.dev');
        $oa = $this->checkout($a, $this->offer('elden-ring', 'pixel-harbor'))->json('data');
        $this->pay($a, $oa['id']);
        $ob = $this->checkout($b, $this->offer('hades', 'pixel-harbor'))->json('data');
        $this->pay($b, $ob['id'], 'key-0000000000000009');

        $this->actingAs($b)->getJson("/api/v1/orders/{$oa['id']}")->assertNotFound();
        $this->actingAs($b)->postJson("/api/v1/orders/{$oa['id']}/items/{$oa['items'][0]['id']}/reveal")->assertNotFound()->assertJsonMissingPath('data');
        $this->actingAs($b)->postJson("/api/v1/orders/{$ob['id']}/items/{$oa['items'][0]['id']}/reveal")->assertNotFound();
        $this->actingAs($b)->withHeaders(['Idempotency-Key' => 'key-0000000000000077'])->postJson("/api/v1/demo-payments/{$oa['id']}/succeed")->assertNotFound();
    }

    public function test_last_key_cannot_be_sold_twice(): void
    {
        $last = $this->offer('hades', 'nordlight-games');
        $this->assertSame(1, $last->keys()->where('status', 'available')->count());
        $a = $this->buyer('a@test.dev');
        $b = $this->buyer('b@test.dev');
        $oa = $this->checkout($a, $last)->json('data');
        $ob = $this->checkout($b, $last)->json('data');
        $this->pay($a, $oa['id'], 'key-a000000000000001')->assertOk();
        $this->pay($b, $ob['id'], 'key-b000000000000001')->assertStatus(409)->assertJsonPath('error.code', 'KEY_UNAVAILABLE');
        $this->assertSame('pending_payment', Order::find($ob['id'])->status);
        $this->assertSame(1, DigitalKey::where('offer_id', $last->id)->where('status', 'assigned')->count());
        $this->checkout($b, $last)->assertStatus(409)->assertJsonPath('error.code', 'OUT_OF_STOCK');
    }

    public function test_no_key_material_in_public_or_order_responses(): void
    {
        $u = $this->buyer();
        $o = $this->offer('elden-ring', 'pixel-harbor');
        $order = $this->checkout($u, $o)->json('data');
        $this->pay($u, $order['id']);
        $code = DigitalKey::where('status', 'assigned')->first()->decryptCode();
        $bodies = [
            $this->getJson('/api/v1/homepage')->getContent(),
            $this->getJson('/api/v1/products/elden-ring')->getContent(),
            $this->getJson("/api/v1/products/{$o->product_id}/offers")->getContent(),
            $this->postJson('/api/v1/cart/quote', ['items' => [['offer_id' => $o->id, 'quantity' => 1]]])->getContent(),
            $this->getJson("/api/v1/orders/{$order['id']}")->getContent(),
            $this->getJson('/api/v1/orders')->getContent(),
        ];
        foreach ($bodies as $b) {
            $this->assertStringNotContainsString($code, $b);
            $this->assertStringNotContainsString('encrypted_code', $b);
            $this->assertStringNotContainsString('DEMO-', $b);
        }
        $this->assertStringNotContainsString('DEMO-', (string) DigitalKey::first()->getRawOriginal('encrypted_code'));
    }

    public function test_order_stores_currency_and_fx_snapshot(): void
    {
        $u = $this->buyer();
        $res = $this->checkout($u, $this->offer('elden-ring', 'pixel-harbor'), 2, ['X-Currency' => 'USD'])->assertCreated();
        $rate = (float) config('marketplace.fallback_rates.USD');
        $res->assertJsonPath('data.total.currency', 'USD')->assertJsonPath('data.total.amount_minor', (int) round(3299 * $rate) * 2)->assertJsonPath('data.base_total.amount_minor', 6598);
        $this->assertEquals($rate, $res->json('data.fx.rate'));
        $this->assertCount(2, $res->json('data.items'));
    }

    public function test_auth_register_login_validation_and_rate_limit(): void
    {
        $this->withHeaders(['Referer' => 'http://localhost/']); // first-party SPA request -> Sanctum session
        $this->postJson('/api/v1/register', ['name' => 'N', 'email' => 'bad', 'password' => 'short'])->assertStatus(422)->assertJsonStructure(['error' => ['fields' => ['name', 'email', 'password']]]);
        $this->postJson('/api/v1/register', ['name' => 'New One', 'email' => 'NEW@test.dev', 'password' => 'Secret123'])->assertCreated()->assertJsonPath('data.email', 'new@test.dev');
        $this->assertNotSame('Secret123', User::where('email', 'new@test.dev')->value('password'));
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/login', ['email' => 'x@test.dev', 'password' => 'wrong'])->assertStatus(422);
        }
        $this->postJson('/api/v1/login', ['email' => 'x@test.dev', 'password' => 'wrong'])->assertStatus(429)->assertJsonPath('error.code', 'TOO_MANY_REQUESTS');
    }

    public function test_region_compatibility_follows_viewer_country(): void
    {
        $p = Product::where('slug', 'hogwarts-legacy')->first();
        $this->withHeaders(['X-Country' => 'DE'])->getJson("/api/v1/products/{$p->id}/offers")->assertJsonPath('data.0.compatibility.works', true);
        $ua = $this->withHeaders(['X-Country' => 'UA'])->getJson("/api/v1/products/{$p->id}/offers")->assertOk();
        $this->assertFalse(collect($ua->json('data'))->contains(fn ($o) => $o['compatibility']['works']));
    }

    public function test_guest_api_call_without_accept_header_gets_json_401(): void
    {
        $this->post('/api/v1/checkout', [])->assertStatus(401)->assertJsonPath('error.code', 'UNAUTHENTICATED');
    }

    public function test_api_sends_security_headers_and_is_not_cacheable(): void
    {
        $r = $this->getJson('/api/v1/health')->assertOk();
        $r->assertHeader('X-Content-Type-Options', 'nosniff');
        $r->assertHeader('X-Frame-Options', 'DENY');
        $this->assertStringContainsString('no-store', (string) $r->headers->get('Cache-Control'));
    }

    public function test_seo_snapshot_renders_product_content_for_non_js_clients(): void
    {
        $slug = \App\Models\Product::query()->where('is_active', true)->value('slug');
        $r = $this->getJson('/api/v1/seo?path=/p/'.$slug.'&origin=https://nemx.test')->assertOk();
        $this->assertStringContainsString('<h1>', $r->json('html'));
        $this->assertStringContainsString('https://nemx.test/p/'.$slug, $r->json('canonical'));
        $this->assertSame('Product', $r->json('jsonld.@type'));
        $this->assertStringNotContainsString('DEMO-', $r->json('html'));
        $this->getJson('/api/v1/seo?path=/p/does-not-exist')->assertOk()->assertJsonPath('status', 404);
        $this->getJson('/api/v1/seo?path=/&origin=javascript:alert(1)')->assertOk()->assertJsonMissingPath('origin');
    }

    public function test_seo_snapshot_never_reflects_unknown_paths_into_canonical(): void
    {
        $r = $this->getJson('/api/v1/seo?path='.rawurlencode('/x"><script>alert(1)</script>').'&origin=https://nemx.test')->assertOk();
        $r->assertJsonPath('status', 404)->assertJsonPath('canonical', 'https://nemx.test/');
        $this->assertStringNotContainsString('<script>', $r->json('html'));
        $this->getJson('/api/v1/seo?path=/orders/12&origin=https://nemx.test')->assertJsonPath('canonical', 'https://nemx.test/orders/12');

        $html = app(\App\Services\SeoSnapshot::class)->inject('<!--seo-head--><div id="root"><!--seo-body--></div>', [
            'title' => '"><script>x</script>', 'description' => 'd', 'canonical' => 'https://nemx.test/"><b>', 'image' => null, 'html' => '', 'jsonld' => ['name' => '</script><script>x'],
        ]);
        $this->assertStringNotContainsString('<script>x', $html);
        $this->assertStringNotContainsString('"><b>', $html);
    }

    public function test_demo_restock_tops_up_regular_offers_but_not_edge_cases(): void
    {
        $u = $this->buyer();
        $o = $this->offer('the-witcher-3-wild-hunt', 'nordlight-games'); // seeded with 3 keys
        foreach ([1, 2] as $n) {
            $order = $this->checkout($u, $o)->assertCreated()->json('data.id');
            $this->pay($u, $order, 'key-restock-00000000'.$n)->assertOk();
        }
        $this->assertGreaterThanOrEqual(2, \App\Models\DigitalKey::where('offer_id', $o->id)->where('status', 'available')->count());

        $last = $this->offer('hades', 'nordlight-games'); // seeded with exactly 1 key: must sell out
        $order = $this->checkout($u, $last)->assertCreated()->json('data.id');
        $this->pay($u, $order, 'key-restock-000000009')->assertOk();
        $this->assertSame(0, \App\Models\DigitalKey::where('offer_id', $last->id)->where('status', 'available')->count());
    }

    public function test_robots_and_sitemap_are_public(): void
    {
        $this->get('/robots.txt')->assertOk()->assertSee('GPTBot')->assertSee('Sitemap:');
        $this->get('/sitemap.xml')->assertOk()->assertSee('<urlset', false)->assertSee('/p/', false);
    }
}
