<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Offer extends Model
{
    protected $guarded = [];

    protected $casts = ['is_active' => 'boolean', 'price_minor' => 'integer', 'original_price_minor' => 'integer'];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function seller(): BelongsTo
    {
        return $this->belongsTo(Seller::class);
    }

    public function keys(): HasMany
    {
        return $this->hasMany(DigitalKey::class);
    }

    /** Adds `stock` = number of available keys (never the keys themselves). */
    public function scopeWithStock(Builder $q): Builder
    {
        return $q->withCount(['keys as stock' => fn ($k) => $k->where('status', 'available')]);
    }

    public function discountPercent(): ?int
    {
        if (! $this->original_price_minor || $this->original_price_minor <= $this->price_minor) {
            return null;
        }

        return (int) round(100 - $this->price_minor * 100 / $this->original_price_minor);
    }
}
