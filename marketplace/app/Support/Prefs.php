<?php

namespace App\Support;

/**
 * Viewer preferences sent by the SPA on every request (X-Currency / X-Country headers).
 * Region compatibility and currency conversion are computed on the server from these.
 */
class Prefs
{
    public function __construct(public readonly string $currency, public readonly string $country)
    {
    }

    public static function current(): self
    {
        $req = request();
        $currency = strtoupper((string) ($req->header('X-Currency') ?? $req->query('currency', '')));
        if (! array_key_exists($currency, config('marketplace.currencies'))) {
            $currency = 'EUR';
        }
        $country = strtoupper((string) ($req->header('X-Country') ?? $req->query('country', '')));
        if (! array_key_exists($country, config('marketplace.countries'))) {
            $country = $req->user()?->preferred_region ?: config('marketplace.default_country');
        }

        return new self($currency, $country);
    }

    public static function regionWorksIn(string $region, string $country): bool
    {
        $list = config("marketplace.regions.$region.countries", []);

        return in_array('*', $list, true) || in_array($country, $list, true);
    }
}
