<?php

namespace App\Http\Resources\Api\V1;

use App\Services\CurrencyService;
use App\Support\Prefs;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Product tile. Requires CatalogService::attachCardOffers() to have run. Never contains keys. */
class ProductCardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $prefs = Prefs::current();
        $fx = app(CurrencyService::class);
        $o = $this->relationLoaded('cardOffer') ? $this->getRelation('cardOffer') : null;

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'category' => $this->category,
            'image' => $this->image_path,
            'platform' => $o?->platform,
            'platforms' => $this->platforms ?? [],
            'region' => $o?->region,
            'region_label' => $o ? config("marketplace.regions.{$o->region}.label") : null,
            'compatibility' => $o ? ['works' => Prefs::regionWorksIn($o->region, $prefs->country), 'country' => $prefs->country, 'country_name' => config("marketplace.countries.{$prefs->country}")] : null,
            'price' => $o && $this->in_stock ? $fx->money($o->price_minor, $prefs->currency) : null,
            'original_price' => $o && $this->in_stock && $o->original_price_minor ? $fx->money($o->original_price_minor, $prefs->currency) : null,
            'discount_percent' => $o && $this->in_stock ? $o->discountPercent() : null,
            'offer_id' => $o && $this->in_stock ? $o->id : null,
            'offers_count' => (int) ($this->offers_count ?? 0),
            'in_stock' => (bool) ($this->in_stock ?? false),
        ];
    }
}
