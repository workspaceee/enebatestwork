<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Order without any key material: each item only says locked | ready | revealed. */
class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $paid = $this->status === 'paid';
        $payment = $this->relationLoaded('payments') ? $this->payments->sortByDesc('id')->first() : null;

        return [
            'id' => $this->id,
            'number' => $this->number,
            'status' => $this->status,
            'total' => ['amount_minor' => $this->total_minor, 'currency' => $this->currency],
            'base_total' => ['amount_minor' => $this->base_total_minor, 'currency' => $this->base_currency],
            'fx' => ['rate' => $this->fx_rate_snapshot, 'source' => $this->fx_source, 'date' => $this->fx_date?->toDateString(), 'base' => $this->base_currency],
            'created_at' => $this->created_at?->toIso8601String(),
            'paid_at' => $this->paid_at?->toIso8601String(),
            'items_count' => $this->relationLoaded('items') ? $this->items->count() : null,
            'payment' => $payment ? ['status' => $payment->status, 'reference' => $payment->reference, 'provider' => 'demo', 'failure_code' => $payment->failure_code, 'created_at' => $payment->created_at?->toIso8601String()] : null,
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($i) => [
                'id' => $i->id,
                'product' => ['title' => $i->product_title_snapshot, 'slug' => $i->product_slug_snapshot, 'image' => $i->image_snapshot],
                'seller' => $i->seller_snapshot,
                'platform' => $i->platform_snapshot,
                'region' => $i->region_snapshot,
                'region_label' => config("marketplace.regions.{$i->region_snapshot}.label"),
                'unit_price' => ['amount_minor' => $i->unit_price_minor, 'currency' => $this->currency],
                'key_status' => ! $paid || ! $i->digitalKey ? 'locked' : ($i->digitalKey->revealed_at ? 'revealed' : 'ready'),
                'revealed_at' => $paid ? $i->digitalKey?->revealed_at?->toIso8601String() : null,
            ])->values()),
        ];
    }
}
