<?php

namespace App\Services;

use App\Models\DigitalKey;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Support\ApiException;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Demo payment simulator (MOCKED payment provider, no card data, no money).
 * Success = one DB transaction: lock order, lock one available key per item (FOR UPDATE SKIP LOCKED), assign, mark paid.
 * Idempotent: a repeated call for a paid order, or with an already used Idempotency-Key, returns the first result.
 */
class DemoPaymentService
{
    public function succeed(Order $order, string $idempotencyKey): array
    {
        $existing = Payment::where('idempotency_key', $idempotencyKey)->first();
        if ($existing && $existing->order_id !== $order->id) {
            throw new ApiException('IDEMPOTENCY_CONFLICT', 'This payment attempt belongs to another order.', 409);
        }
        if ($existing && $existing->status === 'failed') {
            throw new ApiException('PAYMENT_ATTEMPT_USED', 'This payment attempt already failed. Start a new attempt.', 409);
        }

        try {
            $result = DB::transaction(function () use ($order, $idempotencyKey) {
                $locked = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();
                if ($locked->status === 'paid') {
                    return ['order' => $locked, 'payment' => $locked->payments()->where('status', 'succeeded')->first(), 'replayed' => true];
                }
                if ($locked->status !== 'pending_payment') {
                    throw new ApiException('ORDER_NOT_PAYABLE', 'This order can no longer be paid.', 409);
                }
                foreach ($locked->items()->orderBy('id')->get() as $item) {
                    $key = DigitalKey::where('offer_id', $item->offer_id)->where('status', 'available')
                        ->orderBy('id')->lock('for update skip locked')->first();
                    if (! $key) {
                        throw new ApiException('KEY_UNAVAILABLE', "The last key for {$item->product_title_snapshot} was just sold. Nothing was charged.", 409, ['item_'.$item->id => 'out_of_stock']);
                    }
                    $key->update(['status' => 'assigned', 'order_item_id' => $item->id, 'assigned_at' => now()]);
                }
                $payment = $locked->payments()->create([
                    'provider' => 'demo', 'status' => 'succeeded', 'idempotency_key' => $idempotencyKey,
                    'reference' => 'SIMPAY-'.strtoupper(Str::random(10)), 'amount_minor' => $locked->total_minor, 'currency' => $locked->currency,
                ]);
                $locked->update(['status' => 'paid', 'paid_at' => now()]);
                $locked->items()->select('product_id', DB::raw('count(*) as n'))->groupBy('product_id')->get()
                    ->each(fn ($r) => Product::whereKey($r->product_id)->increment('sales_count', $r->n));

                return ['order' => $locked, 'payment' => $payment, 'replayed' => false];
            });
            if (! $result['replayed']) {
                $this->restock($result['order']);
            }

            return $result;
        } catch (ApiException $e) {
            if ($e->errorCode === 'KEY_UNAVAILABLE') {
                $this->recordFailure($order, $idempotencyKey, 'KEY_UNAVAILABLE');
            }
            throw $e;
        } catch (QueryException $e) {
            // Unique idempotency_key race: the parallel request already succeeded.
            $order->refresh();
            if ($order->status === 'paid') {
                return ['order' => $order, 'payment' => $order->payments()->where('status', 'succeeded')->first(), 'replayed' => true];
            }
            throw $e;
        }
    }

    /** Simulated decline: records a failed attempt, the order stays pending so the buyer can retry. */
    public function fail(Order $order, string $idempotencyKey): Payment
    {
        if ($order->status !== 'pending_payment') {
            throw new ApiException('ORDER_NOT_PAYABLE', 'This order can no longer be paid.', 409);
        }

        return $this->recordFailure($order, $idempotencyKey, 'DEMO_DECLINED');
    }

    /**
     * Demo-only top-up so reviewers never hit an empty headline product: when a regular offer drops below 2 available
     * keys, add 3 fresh DEMO codes. Offers seeded with 0 or 1 key are deliberate edge cases (sold out / last key race)
     * and are left alone. Disable with DEMO_RESTOCK=false.
     */
    private function restock(Order $order): void
    {
        if (! config('marketplace.demo_restock', true)) {
            return;
        }
        foreach ($order->items()->pluck('offer_id')->unique() as $offerId) {
            $total = DigitalKey::where('offer_id', $offerId)->count();
            $available = DigitalKey::where('offer_id', $offerId)->where('status', 'available')->count();
            if ($total <= 1 || $available >= 2) {
                continue;
            }
            $offer = \App\Models\Offer::find($offerId);
            for ($i = 0; $i < 3; $i++) {
                $code = 'DEMO-'.strtoupper(Str::random(4)).'-'.strtoupper(Str::random(4)).'-'.strtoupper(Str::random(4));
                DigitalKey::makeFor($offer, $code)->save();
            }
        }
    }

    private function recordFailure(Order $order, string $key, string $code): Payment
    {
        return Payment::firstOrCreate(['idempotency_key' => $key], [
            'order_id' => $order->id, 'provider' => 'demo', 'status' => 'failed', 'failure_code' => $code,
            'reference' => 'SIMPAY-'.strtoupper(Str::random(10)), 'amount_minor' => $order->total_minor, 'currency' => $order->currency,
        ]);
    }
}
