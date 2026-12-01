<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Seller extends Model
{
    protected $guarded = [];

    protected $casts = ['rating' => 'float', 'is_active' => 'boolean'];
}
