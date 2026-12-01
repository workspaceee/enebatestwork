<?php

namespace App\Services\Homepage;

use App\Http\Resources\Api\V1\ProductCardResource;
use App\Models\HomepageSection;
use App\Models\Product;
use App\Services\CatalogService;
use App\Support\Prefs;

/** Hero banner slides: product slugs + copy live in homepage_sections.config_json; prices come from offers. */
class HeroProvider implements SectionProvider
{
    public function __construct(private CatalogService $catalog)
    {
    }

    public function type(): string
    {
        return 'hero';
    }

    public function build(HomepageSection $section): array
    {
        $slides = collect($section->config_json['slides'] ?? []);
        $products = Product::where('is_active', true)->whereIn('slug', $slides->pluck('slug'))->get()->keyBy('slug');
        $this->catalog->attachCardOffers($products->values(), [], Prefs::current());

        return $slides->filter(fn ($s) => $products->has($s['slug']))->map(fn ($s) => [
            'eyebrow' => $s['eyebrow'] ?? null,
            'headline' => $s['headline'],
            'body' => $s['body'] ?? null,
            'cta' => $s['cta'] ?? 'View offers',
            'background' => $s['background'],
            'logo' => $s['logo'] ?? null,
            'product' => (new ProductCardResource($products[$s['slug']]))->resolve(),
        ])->values()->all();
    }
}
