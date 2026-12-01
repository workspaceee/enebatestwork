<?php

namespace App\Services;

use App\Models\Offer;
use App\Models\Product;
use App\Support\Prefs;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Catalog listing + search (spec §9). Filters and sort come only from allowlists; user text is always bound.
 * Search order: exact → prefix → substring → trigram similarity (pg_trgm).
 */
class CatalogService
{
    public const SIMILARITY = 0.3;

    public const WORD_SIMILARITY = 0.45;

    public function __construct(private CurrencyService $fx)
    {
    }

    public static function escapeLike(string $s): string
    {
        return addcslashes($s, '\\%_');
    }

    private function offerScope(array $f): \Closure
    {
        return function ($q) use ($f) {
            $q->whereColumn('offers.product_id', 'products.id')->where('offers.is_active', true);
            if (! empty($f['platform'])) {
                $q->whereIn('offers.platform', $f['platform']);
            }
            if (! empty($f['region'])) {
                $q->whereIn('offers.region', $f['region']);
            }

            return $q;
        };
    }

    private function inStock(): \Closure
    {
        return fn ($q) => $q->whereExists(fn ($k) => $k->from('digital_keys')->whereColumn('digital_keys.offer_id', 'offers.id')->where('digital_keys.status', 'available'));
    }

    /** Base product query with filters applied, exposing min_price_minor (EUR) and max_discount for sorting. */
    public function query(array $f, string $currency): Builder
    {
        $scope = $this->offerScope($f);
        $inner = Product::query()->select('products.*')
            ->where('products.is_active', true)
            ->whereExists(fn ($q) => $scope($q->from('offers')))
            ->selectSub(fn ($q) => $this->inStock()($scope($q->from('offers'))->selectRaw('min(offers.price_minor)')), 'min_price_minor')
            ->selectSub(fn ($q) => $this->inStock()($scope($q->from('offers'))->selectRaw('max(round(100 - offers.price_minor * 100.0 / nullif(offers.original_price_minor, 0)))')), 'max_discount');
        if (! empty($f['category'])) {
            $inner->whereIn('products.category', $f['category']);
        }

        $q = trim((string) ($f['q'] ?? ''));
        if ($q !== '') {
            $like = '%'.self::escapeLike($q).'%';
            $inner->where(function ($w) use ($q, $like) {
                $w->where('products.title', 'ILIKE', $like)
                    ->orWhereRaw('similarity(products.title, ?) > ?', [$q, self::SIMILARITY])
                    ->orWhereRaw('word_similarity(?, products.title) > ?', [$q, self::WORD_SIMILARITY]);
            });
            $inner->selectRaw(
                'CASE WHEN lower(products.title) = lower(?) THEN 0 WHEN products.title ILIKE ? THEN 1 WHEN products.title ILIKE ? THEN 2 ELSE 3 END AS match_rank',
                [$q, self::escapeLike($q).'%', $like]
            )->selectRaw('greatest(similarity(products.title, ?), word_similarity(?, products.title)) AS match_score', [$q, $q]);
        }

        $outer = Product::query()->fromSub($inner, 'products')->select('products.*');
        if (isset($f['min_price'])) {
            $outer->where('min_price_minor', '>=', $this->fx->toEur((int) round($f['min_price'] * 100), $currency));
        }
        if (isset($f['max_price'])) {
            $outer->where('min_price_minor', '<=', $this->fx->toEur((int) round($f['max_price'] * 100), $currency));
        }

        $sort = $f['sort'] ?? ($q !== '' ? 'best' : 'popular');
        if ($sort === 'best' && $q === '') {
            $sort = 'popular';
        }
        match ($sort) {
            'best' => $outer->orderBy('match_rank')->orderByDesc('match_score')->orderByDesc('sales_count'),
            'price_asc' => $outer->orderByRaw('min_price_minor ASC NULLS LAST'),
            'price_desc' => $outer->orderByRaw('min_price_minor DESC NULLS LAST'),
            'discount' => $outer->orderByRaw('max_discount DESC NULLS LAST'),
            'newest' => $outer->orderByRaw('release_date DESC NULLS LAST'),
            'title' => $outer->orderBy('title'),
            default => $outer->orderByDesc('sales_count'),
        };

        return $outer->orderBy('id');
    }

    /**
     * Loads, for each product, the offer the card should show: cheapest in-stock offer matching filters,
     * preferring offers that work in the viewer's country.
     */
    public function attachCardOffers(Collection $products, array $f, Prefs $prefs): Collection
    {
        if ($products->isEmpty()) {
            return $products;
        }
        $offers = Offer::query()->withStock()->with('seller')
            ->whereIn('product_id', $products->pluck('id'))
            ->where('is_active', true)
            ->when(! empty($f['platform']), fn ($q) => $q->whereIn('platform', $f['platform']))
            ->when(! empty($f['region']), fn ($q) => $q->whereIn('region', $f['region']))
            ->get()->groupBy('product_id');

        return $products->each(function (Product $p) use ($offers, $prefs) {
            $list = $offers->get($p->id, collect());
            $inStock = $list->where('stock', '>', 0);
            $works = $inStock->filter(fn ($o) => Prefs::regionWorksIn($o->region, $prefs->country));
            $p->setRelation('cardOffer', ($works->isNotEmpty() ? $works : $inStock)->sortBy('price_minor')->first() ?? $list->sortBy('price_minor')->first());
            $p->setAttribute('offers_count', $list->count());
            $p->setAttribute('in_stock', $inStock->isNotEmpty());
            $p->setAttribute('platforms', $list->pluck('platform')->unique()->values()->all());
        });
    }

    /** Header suggestions / search page. Empty or 1-char query never scans the catalog. */
    public function didYouMean(string $q, Collection $results): ?string
    {
        if ($results->isEmpty()) {
            $row = DB::table('products')->where('is_active', true)
                ->selectRaw('title, greatest(similarity(title, ?), word_similarity(?, title)) AS s', [$q, $q])
                ->orderByDesc('s')->first();

            return $row && $row->s > 0.2 ? $row->title : null;
        }
        $top = $results->first();

        return isset($top->match_rank) && (int) $top->match_rank === 3 ? $top->title : null;
    }
}
