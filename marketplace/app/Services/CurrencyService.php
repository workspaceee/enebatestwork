<?php

namespace App\Services;

use App\Models\ExchangeRate;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Daily FX rates, base EUR. Sources: ECB via frankfurter.dev (USD, GBP, PLN) and the National Bank of Ukraine (UAH).
 * Refreshed by `php artisan rates:refresh` (scheduled daily) and lazily, at most once an hour, when today's rate is missing.
 */
class CurrencyService
{
    private ?array $memo = null;

    public function refresh(): array
    {
        $today = now('UTC')->toDateString();
        $saved = [];
        try {
            $ecb = Http::timeout(4)->get('https://api.frankfurter.dev/v1/latest', ['base' => 'EUR', 'symbols' => 'USD,GBP,PLN'])->throw()->json();
            foreach ($ecb['rates'] ?? [] as $cur => $rate) {
                $saved[$cur] = $this->store($today, $cur, (float) $rate, 'ECB via frankfurter.dev ('.($ecb['date'] ?? $today).')');
            }
        } catch (Throwable $e) {
            Log::warning('ECB rates fetch failed: '.$e->getMessage());
        }
        try {
            $nbu = Http::timeout(4)->get('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange', ['valcode' => 'EUR', 'json' => ''])->throw()->json();
            if (! empty($nbu[0]['rate'])) {
                $saved['UAH'] = $this->store($today, 'UAH', (float) $nbu[0]['rate'], 'National Bank of Ukraine ('.($nbu[0]['exchangedate'] ?? $today).')');
            }
        } catch (Throwable $e) {
            Log::warning('NBU rate fetch failed: '.$e->getMessage());
        }
        $this->memo = null;

        return $saved;
    }

    private function store(string $date, string $cur, float $rate, string $source): float
    {
        ExchangeRate::updateOrCreate(['date' => $date, 'base' => 'EUR', 'currency' => $cur], ['rate' => $rate, 'source' => $source]);

        return $rate;
    }

    /** @return array{rate: float, date: string, source: string} */
    public function quote(string $currency): array
    {
        return $this->all()[$currency] ?? $this->all()['EUR'];
    }

    public function all(): array
    {
        if ($this->memo !== null) {
            return $this->memo;
        }
        $today = now('UTC')->toDateString();
        $hasToday = ExchangeRate::where('date', $today)->exists();
        if (! $hasToday && config('services.rates.live') && Cache::add('rates:attempt', 1, 3600)) {
            $this->refresh();
        }
        $out = ['EUR' => ['rate' => 1.0, 'date' => $today, 'source' => 'Base currency']];
        foreach (array_keys(config('marketplace.currencies')) as $cur) {
            if ($cur === 'EUR') {
                continue;
            }
            $row = ExchangeRate::where('base', 'EUR')->where('currency', $cur)->orderByDesc('date')->first();
            $out[$cur] = $row
                ? ['rate' => (float) $row->rate, 'date' => $row->date->toDateString(), 'source' => $row->source]
                : ['rate' => (float) config("marketplace.fallback_rates.$cur"), 'date' => $today, 'source' => 'Fallback rate (no live rate available yet)'];
        }

        return $this->memo = $out;
    }

    public function convert(int $eurMinor, string $currency): int
    {
        return (int) round($eurMinor * $this->quote($currency)['rate']);
    }

    public function toEur(int $minor, string $currency): int
    {
        $rate = $this->quote($currency)['rate'] ?: 1;

        return (int) round($minor / $rate);
    }

    public function money(int $eurMinor, string $currency): array
    {
        return ['amount_minor' => $this->convert($eurMinor, $currency), 'currency' => $currency];
    }
}
