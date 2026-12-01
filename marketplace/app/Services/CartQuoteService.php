<?php

namespace App\Services;

use App\Models\Offer;
use App\Support\ApiException;
use App\Support\Prefs;

/**
 * Server-side cart pricing. The client sends only offer IDs + quantities; prices, stock and region checks are read here.
 */
class CartQuoteService
{
    public function __construct(private CurrencyService $fx, private OfferRanking $ranking)
    {
    }

    /** @param array<int, array{offer_id:int, quantity:int}> $items */
    public function quote(array $items, Prefs $prefs): array
    {
        $qty = [];
        foreach ($items as $it) {
            $qty[(int) $it['offer_id']] = min(config('marketplace.max_quantity'), ($qty[(int) $it['offer_id']] ?? 0) + (int) $it['quantity']);
        }
        $offers = Offer::query()->withStock()->with(['seller', 'product'])->whereIn('id', array_keys($qty))->get()->keyBy('id');
        $rate = $this->fx->quote($prefs->currency);
        $lines = [];
        $total = 0;
        $baseTotal = 0;
        $problems = [];
        foreach ($qty as $id => $q) {
            $o = $offers->get($id);
            if (! $o || ! $o->is_active || ! $o->product->is_active) {
                $lines[] = ['offer_id' => $id, 'status' => 'unavailable', 'quantity' => $q];
                $problems[$id] = 'unavailable';

                continue;
            }
            $status = $o->stock <= 0 ? 'out_of_stock' : ($o->stock < $q ? 'insufficient_stock' : 'ok');
            if ($status !== 'ok') {
                $problems[$id] = $status;
            }
            $unit = $this->fx->convert($o->price_minor, $prefs->currency);
            $lines[] = array_merge($this->ranking->present($o, $prefs), [
                'offer_id' => $o->id,
                'status' => $status,
                'quantity' => $q,
                'product' => ['id' => $o->product->id, 'slug' => $o->product->slug, 'title' => $o->product->title, 'image' => $o->product->image_path],
                'line_total' => ['amount_minor' => $unit * $q, 'currency' => $prefs->currency],
            ]);
            if ($status === 'ok') {
                $total += $unit * $q;
                $baseTotal += $o->price_minor * $q;
            }
        }

        return [
            'lines' => $lines,
            'total' => ['amount_minor' => $total, 'currency' => $prefs->currency],
            'base_total' => ['amount_minor' => $baseTotal, 'currency' => 'EUR'],
            'fx' => ['rate' => $rate['rate'], 'date' => $rate['date'], 'source' => $rate['source'], 'base' => 'EUR'],
            'problems' => $problems,
            'can_checkout' => $problems === [] && $total > 0,
        ];
    }

    public function assertPurchasable(array $quote): void
    {
        if ($quote['problems'] !== []) {
            $unavailable = in_array('unavailable', $quote['problems'], true);
            throw new ApiException(
                $unavailable ? 'OFFER_UNAVAILABLE' : 'OUT_OF_STOCK',
                $unavailable ? 'One of the offers is no longer available. Remove it from the cart to continue.' : 'Not enough keys left for one of the offers. Lower the quantity or pick another seller.',
                409,
                collect($quote['problems'])->mapWithKeys(fn ($v, $k) => ["offer_$k" => $v])->all(),
            );
        }
    }
}
