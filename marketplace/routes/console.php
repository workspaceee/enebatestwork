<?php

use App\Services\CurrencyService;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('rates:refresh', function (CurrencyService $fx) {
    $saved = $fx->refresh();
    $this->info($saved ? 'Saved: '.json_encode($saved) : 'No rates fetched (network?). Old or fallback rates stay in use.');
})->purpose('Fetch today\'s EUR exchange rates (ECB + NBU)');

Schedule::command('rates:refresh')->dailyAt('16:30')->timezone('UTC');
