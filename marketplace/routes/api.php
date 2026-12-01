<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CatalogController;
use App\Http\Controllers\Api\V1\FavoriteController;
use App\Http\Controllers\Api\V1\OrderController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('health', [CatalogController::class, 'health']);
    Route::get('meta', [CatalogController::class, 'meta']);
    // Server-rendered page snapshot (used by the dev server to fill index.html for non-JS clients).
    Route::get('seo', function (\Illuminate\Http\Request $r, \App\Services\SeoSnapshot $seo) {
        $path = (string) $r->query('path', '/');
        abort_unless(str_starts_with($path, '/') && strlen($path) <= 300, 422);

        $origin = (string) $r->query('origin', '');
        $origin = preg_match('#^https?://[a-z0-9.-]+(:\d{2,5})?$#i', $origin) ? $origin : $r->getSchemeAndHttpHost();

        return response()->json($seo->render($path, $origin));
    })->middleware('throttle:search');
    Route::get('homepage', [CatalogController::class, 'homepage']);
    Route::get('products', [CatalogController::class, 'index']);
    Route::get('search', [CatalogController::class, 'search'])->middleware('throttle:search');
    Route::get('products/{slug}', [CatalogController::class, 'show'])->where('slug', '[a-z0-9-]+');
    Route::get('products/{product}/offers', [CatalogController::class, 'offers'])->whereNumber('product');
    Route::post('cart/quote', [OrderController::class, 'quote'])->middleware('throttle:search');

    Route::get('session', [AuthController::class, 'session']);
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:register');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('me', [AuthController::class, 'me']);
        Route::patch('me', [AuthController::class, 'update']);
        Route::get('favorites', [FavoriteController::class, 'index']);
        Route::post('favorites', [FavoriteController::class, 'store']);
        Route::delete('favorites/{product}', [FavoriteController::class, 'destroy'])->whereNumber('product');
        Route::post('checkout', [OrderController::class, 'checkout'])->middleware('throttle:payments');
        Route::post('demo-payments/{order}/succeed', [OrderController::class, 'paySucceed'])->whereNumber('order')->middleware('throttle:payments');
        Route::post('demo-payments/{order}/fail', [OrderController::class, 'payFail'])->whereNumber('order')->middleware('throttle:payments');
        Route::get('orders', [OrderController::class, 'index']);
        Route::get('orders/{order}', [OrderController::class, 'show'])->whereNumber('order');
        Route::post('orders/{order}/items/{item}/reveal', [OrderController::class, 'reveal'])->whereNumber(['order', 'item'])->middleware('throttle:reveal');
    });
});
