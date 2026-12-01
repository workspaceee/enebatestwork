<?php

namespace App\Services\Homepage;

use App\Models\HomepageSection;
use Illuminate\Support\Facades\DB;

/** Platform tiles with live product counts from offers. */
class CategoriesProvider implements SectionProvider
{
    public function type(): string
    {
        return 'categories';
    }

    public function build(HomepageSection $section): array
    {
        $counts = DB::table('offers')->join('products', 'products.id', '=', 'offers.product_id')
            ->where('offers.is_active', true)->where('products.is_active', true)
            ->groupBy('offers.platform')->selectRaw('offers.platform, count(distinct offers.product_id) as n')->pluck('n', 'platform');

        return collect($section->config_json['platforms'] ?? array_keys(config('marketplace.platforms')))
            ->filter(fn ($p) => ($counts[$p] ?? 0) > 0)
            ->map(fn ($p) => [
                'platform' => $p,
                'label' => config("marketplace.platforms.$p.label"),
                'products_count' => (int) $counts[$p],
                'href' => '/store?platform='.$p,
            ])->values()->all();
    }
}
