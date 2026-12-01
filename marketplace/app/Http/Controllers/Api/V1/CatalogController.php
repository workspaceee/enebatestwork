<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\CatalogRequest;
use App\Http\Resources\Api\V1\ProductCardResource;
use App\Models\Product;
use App\Services\CatalogService;
use App\Services\CurrencyService;
use App\Services\Homepage\HomepageService;
use App\Services\OfferRanking;
use App\Support\ApiResponse;
use App\Support\Prefs;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CatalogController extends Controller
{
    public function __construct(private CatalogService $catalog, private CurrencyService $fx)
    {
    }

    public function health()
    {
        DB::select('select 1');

        return ApiResponse::ok(['status' => 'ok', 'app' => config('app.name'), 'time' => now()->toIso8601String()]);
    }

    public function meta()
    {
        $google = config('services.google.client_id') && config('services.google.client_secret');

        return ApiResponse::ok([
            'currencies' => collect(config('marketplace.currencies'))->map(fn ($c, $code) => $c + ['code' => $code, 'fx' => $this->fx->quote($code)])->values(),
            'base_currency' => 'EUR',
            'countries' => collect(config('marketplace.countries'))->map(fn ($n, $code) => ['code' => $code, 'name' => $n])->values(),
            'default_country' => config('marketplace.default_country'),
            'regions' => collect(config('marketplace.regions'))->map(fn ($r, $code) => ['code' => $code, 'label' => $r['label'], 'countries' => $r['countries']])->values(),
            'platforms' => collect(config('marketplace.platforms'))->map(fn ($p, $code) => ['code' => $code, 'label' => $p['label']])->values(),
            'categories' => collect(config('marketplace.categories'))->map(fn ($l, $code) => ['code' => $code, 'label' => $l])->values(),
            'sorts' => collect(config('marketplace.sorts'))->map(fn ($l, $code) => ['code' => $code, 'label' => $l])->values(),
            'max_quantity' => config('marketplace.max_quantity'),
            'auth' => ['google' => (bool) $google],
        ]);
    }

    public function homepage(HomepageService $home)
    {
        return ApiResponse::ok($home->sections(), ['currency' => Prefs::current()->currency, 'country' => Prefs::current()->country]);
    }

    public function index(CatalogRequest $request)
    {
        return $this->paginated($request->validated(), (int) $request->input('per_page', config('marketplace.per_page')));
    }

    public function search(CatalogRequest $request)
    {
        $f = $request->validated();
        $q = trim((string) ($f['q'] ?? ''));
        if (mb_strlen($q) < 2) {
            return ApiResponse::ok([], ['query' => $q, 'total' => 0, 'did_you_mean' => null, 'reason' => 'query_too_short']);
        }

        return $this->paginated($f, (int) $request->input('per_page', 6), true);
    }

    private function paginated(array $f, int $perPage, bool $withSuggestion = false)
    {
        $prefs = Prefs::current();
        $page = $this->catalog->query($f, $prefs->currency)->paginate($perPage)->withQueryString();
        $items = $this->catalog->attachCardOffers(collect($page->items()), $f, $prefs);
        $meta = [
            'total' => $page->total(), 'page' => $page->currentPage(), 'per_page' => $page->perPage(), 'last_page' => $page->lastPage(),
            'sort' => $f['sort'] ?? (! empty($f['q']) ? 'best' : 'popular'), 'currency' => $prefs->currency, 'country' => $prefs->country,
        ];
        if (! empty($f['q'])) {
            $meta['query'] = $f['q'];
            $meta['did_you_mean'] = $this->catalog->didYouMean($f['q'], $items);
        }

        return ApiResponse::ok(ProductCardResource::collection($items)->resolve(), $meta);
    }

    public function show(string $slug)
    {
        $p = Product::where('slug', $slug)->where('is_active', true)->firstOrFail();
        $this->catalog->attachCardOffers(collect([$p]), [], Prefs::current());

        return ApiResponse::ok(array_merge((new ProductCardResource($p))->resolve(), [
            'description' => $p->description,
            'developer' => $p->developer,
            'publisher' => $p->publisher,
            'release_date' => $p->release_date?->toDateString(),
            'genres' => $p->genres ?? [],
            'image_credit' => $p->category === 'game' ? 'Game art © '.($p->publisher ?: 'the publisher').'. Official store asset, used for a non-commercial demo.' : 'Illustration made for this demo.',
        ]));
    }

    public function offers(Request $request, Product $product, OfferRanking $ranking)
    {
        abort_unless($product->is_active, 404);
        $sort = in_array($request->query('sort'), ['best', 'price', 'rating'], true) ? $request->query('sort') : 'best';
        $res = $ranking->forProduct($product, Prefs::current(), $sort);

        return ApiResponse::ok($res['items'], $res['meta']);
    }
}
