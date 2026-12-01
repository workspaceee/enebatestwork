<?php

namespace App\Services;

use App\Models\KeyReveal;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use App\Support\ApiException;
use Illuminate\Database\Eloquent\ModelNotFoundException;

/** The only place where a key is decrypted. Ownership + paid status + item↔order link are checked here. */
class KeyRevealService
{
    public function reveal(User $user, Order $order, int $itemId): array
    {
        if ($order->user_id !== $user->id) {
            throw new ModelNotFoundException(); // 404: do not confirm that a foreign order exists
        }
        /** @var OrderItem|null $item */
        $item = $order->items()->whereKey($itemId)->first();
        if (! $item) {
            throw new ModelNotFoundException();
        }
        if ($order->status !== 'paid') {
            throw new ApiException('ORDER_NOT_PAID', 'Your key becomes available once the payment is confirmed.', 409);
        }
        $key = $item->digitalKey;
        if (! $key) {
            throw new ApiException('KEY_NOT_ASSIGNED', 'No key is assigned to this item yet.', 409);
        }
        $now = now();
        if (! $key->revealed_at) {
            $key->update(['revealed_at' => $now]);
        }
        $audit = KeyReveal::firstOrCreate(['digital_key_id' => $key->id], ['user_id' => $user->id, 'first_revealed_at' => $now, 'views' => 0]);
        $audit->increment('views');
        $platform = config("marketplace.platforms.{$item->platform_snapshot}");

        return [
            'item_id' => $item->id,
            'code' => $key->decryptCode(),
            'first_revealed_at' => $audit->first_revealed_at->toIso8601String(),
            'views' => $audit->views,
            'activation' => ['platform' => $item->platform_snapshot, 'label' => $platform['label'] ?? $item->platform_snapshot, 'url' => $platform['activate_url'] ?? null, 'steps' => $platform['steps'] ?? []],
        ];
    }
}
