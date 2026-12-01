<?php

namespace App\Services;

use App\Models\Offer;
use App\Models\Order;
use App\Models\User;
use App\Support\ApiException;
use App\Support\Prefs;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** POST /checkout: re-price on the server and create a pending order with price snapshots (one item per key). */
class CheckoutService
{
    public function __construct(private CartQuoteService $quotes)
    {
    }

    public function create(User $user, array $items, Prefs $prefs, ?int $expectedTotal): Order
    {
        $quote = $this->quotes->quote($items, $prefs);
        $this->quotes->assertPurchasable($quote);
        if ($expectedTotal !== null && $expectedTotal !== $quote['total']['amount_minor']) {
            throw new ApiException('PRICE_CHANGED', 'The price changed since you opened the cart. Check the new total and confirm.', 409, [], ['quote' => $quote]);
        }

        return DB::transaction(function () use ($user, $quote, $prefs) {
            $order = Order::create([
                'number' => 'NMX-'.strtoupper(Str::random(4)).'-'.random_int(1000, 9999),
                'user_id' => $user->id,
                'status' => 'pending_payment',
                'total_minor' => $quote['total']['amount_minor'],
                'currency' => $prefs->currency,
                'base_total_minor' => $quote['base_total']['amount_minor'],
                'fx_rate_snapshot' => $quote['fx']['rate'],
                'fx_source' => $quote['fx']['source'],
                'fx_date' => $quote['fx']['date'],
            ]);
            foreach ($quote['lines'] as $line) {
                $offer = Offer::with(['seller', 'product'])->findOrFail($line['offer_id']);
                for ($i = 0; $i < $line['quantity']; $i++) {
                    $order->items()->create([
                        'offer_id' => $offer->id,
                        'product_id' => $offer->product_id,
                        'product_title_snapshot' => $offer->product->title,
                        'product_slug_snapshot' => $offer->product->slug,
                        'image_snapshot' => $offer->product->image_path,
                        'seller_snapshot' => $offer->seller->name,
                        'platform_snapshot' => $offer->platform,
                        'region_snapshot' => $offer->region,
                        'unit_price_minor' => $line['price']['amount_minor'],
                        'base_unit_price_minor' => $offer->price_minor,
                    ]);
                }
            }

            return $order->load('items');
        });
    }
}
