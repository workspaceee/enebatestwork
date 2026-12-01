<?php

use App\Http\Controllers\Api\V1\GoogleAuthController;
use App\Models\Product;
use App\Services\SeoSnapshot;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Google OAuth is a top-level browser redirect, so it lives in the web (session) group under the /api prefix.
Route::get('/api/v1/auth/google/redirect', [GoogleAuthController::class, 'redirect']);
Route::get('/api/v1/auth/google/callback', [GoogleAuthController::class, 'callback']);

// Crawlers / AI assistants (GPTBot, ChatGPT-User, search engines): discoverability files.
Route::get('/robots.txt', function (Request $r) {
    $body = "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /checkout\nDisallow: /orders\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: ChatGPT-User\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nSitemap: ".$r->getSchemeAndHttpHost()."/sitemap.xml\n";

    return response($body, 200, ['Content-Type' => 'text/plain; charset=UTF-8', 'Cache-Control' => 'public, max-age=3600']);
});
Route::get('/sitemap.xml', function (Request $r) {
    $o = $r->getSchemeAndHttpHost();
    $urls = collect(['/', '/store', '/store?sort=discount'])
        ->merge(collect(config('marketplace.platforms'))->keys()->map(fn ($c) => '/store?platform='.$c))
        ->merge(Product::query()->where('is_active', true)->orderBy('id')->pluck('slug')->map(fn ($s) => '/p/'.$s));
    $xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        .$urls->map(fn ($u) => '<url><loc>'.e($o.$u).'</loc></url>')->implode('').'</urlset>';

    return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8', 'Cache-Control' => 'public, max-age=3600']);
});

// Production: Laravel serves the built SPA (public/spa.html) for every non-API path on the same origin,
// with a server-rendered snapshot of the page inside #root so clients without JavaScript still read the content.
Route::get('/{any?}', function (Request $r, SeoSnapshot $seo) {
    $spa = public_path('spa.html');
    abort_unless(is_file($spa), 404, 'SPA build not found. In dev the SPA runs on Vite (:3000).');
    // Canonical origin comes from APP_URL, not from the Host header (which the client controls).
    $snap = $seo->render($r->getRequestUri(), rtrim((string) config('app.url'), '/') ?: $r->getSchemeAndHttpHost());

    return response($seo->inject((string) file_get_contents($spa), $snap), $snap['status'], ['Content-Type' => 'text/html; charset=UTF-8', 'Cache-Control' => 'no-cache']);
})->where('any', '^(?!api/|sanctum/|media/|assets/).*$');
