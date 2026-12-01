<?php

namespace App\Services\Homepage;

use App\Models\HomepageSection;
use Illuminate\Support\Facades\Log;
use Throwable;

class HomepageService
{
    /** @var array<string, SectionProvider> */
    private array $providers = [];

    public function __construct(HeroProvider $hero, BestSellersProvider $best, DealsProvider $deals, CategoriesProvider $cats)
    {
        foreach ([$hero, $best, $deals, $cats] as $p) {
            $this->providers[$p->type()] = $p;
        }
    }

    /** Ordered sections; a section with an unknown type or a failing provider is skipped, not fatal. */
    public function sections(): array
    {
        return HomepageSection::where('is_active', true)->orderBy('position')->get()
            ->map(function (HomepageSection $s) {
                $provider = $this->providers[$s->type] ?? null;
                if (! $provider) {
                    return null;
                }
                try {
                    return ['id' => $s->id, 'type' => $s->type, 'title' => $s->title, 'position' => $s->position, 'data' => $provider->build($s)];
                } catch (Throwable $e) {
                    Log::error("Homepage section {$s->id} failed: ".$e->getMessage());

                    return null;
                }
            })->filter()->values()->all();
    }
}
