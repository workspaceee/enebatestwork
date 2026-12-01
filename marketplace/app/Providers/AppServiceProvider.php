<?php

namespace App\Providers;

use App\Models\Order;
use App\Policies\OrderPolicy;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(\App\Services\CurrencyService::class);
    }

    public function boot(): void
    {
        Gate::policy(Order::class, OrderPolicy::class);

        RateLimiter::for('login', fn (Request $r) => [
            Limit::perMinute(5)->by(strtolower((string) $r->input('email')).'|'.$r->ip()),
            Limit::perMinute(20)->by($r->ip()),
        ]);
        // Global ceiling for every /api route (scrapers, brute force on ids); specific limits below are stricter.
        RateLimiter::for('api', fn (Request $r) => Limit::perMinute(240)->by((string) ($r->user()?->id ?? $r->ip())));
        RateLimiter::for('register', fn (Request $r) => Limit::perMinute(5)->by($r->ip()));
        RateLimiter::for('search', fn (Request $r) => Limit::perMinute(90)->by($r->ip()));
        RateLimiter::for('reveal', fn (Request $r) => Limit::perMinute(20)->by((string) ($r->user()?->id ?? $r->ip())));
        RateLimiter::for('payments', fn (Request $r) => Limit::perMinute(20)->by((string) ($r->user()?->id ?? $r->ip())));
    }
}
