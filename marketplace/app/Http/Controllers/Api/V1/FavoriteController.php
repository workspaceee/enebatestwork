<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\ProductCardResource;
use App\Models\Product;
use App\Services\CatalogService;
use App\Support\ApiResponse;
use App\Support\Prefs;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    public function index(Request $request, CatalogService $catalog)
    {
        $products = $request->user()->favorites()->where('is_active', true)->orderByPivot('created_at', 'desc')->get();
        $catalog->attachCardOffers($products, [], Prefs::current());

        return ApiResponse::ok(ProductCardResource::collection($products)->resolve());
    }

    public function store(Request $request)
    {
        $data = $request->validate(['product_id' => ['required', 'integer', 'exists:products,id']]);
        $request->user()->favorites()->syncWithoutDetaching([$data['product_id']]);

        return ApiResponse::ok(['favorite_ids' => $request->user()->favorites()->pluck('products.id')], [], 201);
    }

    public function destroy(Request $request, Product $product)
    {
        $request->user()->favorites()->detach($product->id);

        return ApiResponse::ok(['favorite_ids' => $request->user()->favorites()->pluck('products.id')]);
    }
}
