<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Crypt;

class DigitalKey extends Model
{
    protected $guarded = [];

    // The code never leaves the model through toArray()/JSON.
    protected $hidden = ['encrypted_code', 'code_fingerprint'];

    protected $casts = ['assigned_at' => 'datetime', 'revealed_at' => 'datetime'];

    public static function fingerprint(string $code): string
    {
        return hash_hmac('sha256', strtoupper(trim($code)), (string) config('app.key'));
    }

    public static function makeFor(Offer $offer, string $code): self
    {
        return new self([
            'offer_id' => $offer->id,
            'encrypted_code' => Crypt::encryptString($code),
            'code_fingerprint' => self::fingerprint($code),
            'status' => 'available',
        ]);
    }

    public function decryptCode(): string
    {
        return Crypt::decryptString($this->encrypted_code);
    }

    public function offer(): BelongsTo
    {
        return $this->belongsTo(Offer::class);
    }
}
