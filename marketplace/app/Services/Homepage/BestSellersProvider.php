<?php

namespace App\Services\Homepage;

use App\Http\Resources\Api\V1\ProductCardResource;
use App\Models\HomepageSection;
use App\Services\CatalogService;
use App\Support\Prefs;

/** Best sellers: products ordered by sales_count (incremented on every paid order). */
class BestSellersProvider implements SectionProvider
{
    public function __construct(private CatalogService $catalog)
    {
    }

    public function type(): string
    {
        return 'best_sellers';
    }

    public function build(HomepageSection $section): array
    {
        $prefs = Prefs::current();
        $limit = (int) ($section->config_json['limit'] ?? 10);
        $products = $this->catalog->query(['sort' => 'popular', 'category' => $section->config_json['category'] ?? null], $prefs->currency)
            ->whereNotNull('min_price_minor')->limit($limit)->get();
        $this->catalog->attachCardOffers($products, [], $prefs);

        return ['items' => ProductCardResource::collection($products)->resolve(), 'see_all' => '/store?sort=popular'];
    }
}
