<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KeyReveal extends Model
{
    protected $guarded = [];

    protected $casts = ['first_revealed_at' => 'datetime'];
}
