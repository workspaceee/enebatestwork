<?php

namespace App\Services;

use App\Models\Offer;
use App\Models\Product;
use App\Support\Prefs;
use Illuminate\Support\Collection;

/**
 * Offers of one product for the comparison table. "Best for you": offers that activate in the viewer's country first,
 * then the lowest price adjusted by seller rating (each rating point below 5 adds 4% to the effective price).
 */
class OfferRanking
{
    public const RATING_WEIGHT = 0.04;

    public function __construct(private CurrencyService $fx)
    {
    }

    public function forProduct(Product $product, Prefs $prefs, string $sort = 'best'): array
    {
        $offers = Offer::query()->withStock()->with('seller')->where('product_id', $product->id)->where('is_active', true)->get();
        $country = $prefs->country;
        $score = fn (Offer $o) => $o->price_minor * (1 + (5 - $o->seller->rating) * self::RATING_WEIGHT);
        $available = $offers->where('stock', '>', 0);
        $cheapest = $available->sortBy('price_minor')->first();
        $best = $available->filter(fn ($o) => Prefs::regionWorksIn($o->region, $country))->sortBy($score)->first();

        $sorted = match ($sort) {
            'price' => $offers->sortBy([fn ($a, $b) => ($b->stock > 0) <=> ($a->stock > 0), fn ($a, $b) => $a->price_minor <=> $b->price_minor]),
            'rating' => $offers->sortBy([fn ($a, $b) => ($b->stock > 0) <=> ($a->stock > 0), fn ($a, $b) => $b->seller->rating <=> $a->seller->rating]),
            default => $offers->sortBy([
                fn ($a, $b) => ($b->stock > 0) <=> ($a->stock > 0),
                fn ($a, $b) => Prefs::regionWorksIn($b->region, $country) <=> Prefs::regionWorksIn($a->region, $country),
                fn ($a, $b) => $score($a) <=> $score($b),
            ]),
        };

        $countryName = config("marketplace.countries.$country");
        $why = $best
            ? "Activates in {$countryName}. Among those, it has the lowest price after a small adjustment for seller rating (4% per point below 5)."
            : "No offer in stock activates in {$countryName}. Change your region or pick an offer marked as compatible.";

        return [
            'items' => $sorted->values()->map(fn (Offer $o) => $this->present($o, $prefs, $o->id === $cheapest?->id, $o->id === $best?->id))->all(),
            'meta' => ['sort' => $sort, 'why_first' => $why, 'country' => $country, 'country_name' => $countryName, 'currency' => $prefs->currency],
        ];
    }

    public function present(Offer $o, Prefs $prefs, bool $cheapest = false, bool $best = false): array
    {
        $works = Prefs::regionWorksIn($o->region, $prefs->country);

        return [
            'id' => $o->id,
            'product_id' => $o->product_id,
            'seller' => [
                'id' => $o->seller->id, 'name' => $o->seller->name, 'slug' => $o->seller->slug,
                'monogram' => $o->seller->monogram, 'tone' => $o->seller->tone,
                'rating' => $o->seller->rating, 'ratings_count' => $o->seller->ratings_count, 'rating_is_demo' => true,
            ],
            'platform' => $o->platform,
            'region' => $o->region,
            'region_label' => config("marketplace.regions.{$o->region}.label"),
            'compatibility' => ['works' => $works, 'country' => $prefs->country, 'country_name' => config("marketplace.countries.{$prefs->country}")],
            'price' => $this->fx->money($o->price_minor, $prefs->currency),
            'original_price' => $o->original_price_minor ? $this->fx->money($o->original_price_minor, $prefs->currency) : null,
            'discount_percent' => $o->discountPercent(),
            'base_price' => ['amount_minor' => $o->price_minor, 'currency' => 'EUR'],
            'stock' => (int) $o->stock,
            'in_stock' => $o->stock > 0,
            'activation_note' => $o->activation_note,
            'badges' => array_values(array_filter([$best ? 'best_match' : null, $cheapest ? 'cheapest' : null])),
        ];
    }
}
