<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HomepageSection extends Model
{
    protected $guarded = [];

    protected $casts = ['config_json' => 'array', 'is_active' => 'boolean'];
}
