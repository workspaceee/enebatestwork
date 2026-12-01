<?php

namespace App\Services\Homepage;

use App\Http\Resources\Api\V1\ProductCardResource;
use App\Models\HomepageSection;
use App\Services\CatalogService;
use App\Support\Prefs;

/** Deals: in-stock offers priced below their list price, biggest discount first. */
class DealsProvider implements SectionProvider
{
    public function __construct(private CatalogService $catalog)
    {
    }

    public function type(): string
    {
        return 'deals';
    }

    public function build(HomepageSection $section): array
    {
        $prefs = Prefs::current();
        $min = (int) ($section->config_json['min_discount'] ?? 10);
        $products = $this->catalog->query(['sort' => 'discount'], $prefs->currency)
            ->where('max_discount', '>=', $min)->limit((int) ($section->config_json['limit'] ?? 10))->get();
        $this->catalog->attachCardOffers($products, [], $prefs);

        return ['items' => ProductCardResource::collection($products)->resolve(), 'see_all' => '/store?sort=discount'];
    }
}
