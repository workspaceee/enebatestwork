<?php

namespace Tests\Unit;

use App\Support\Prefs;
use Tests\TestCase;

/** Pure rule check (no database): which activation regions work for a buyer's country. */
class RegionCompatibilityTest extends TestCase
{
    public function test_global_keys_work_everywhere(): void
    {
        foreach (['DE', 'US', 'GB', 'PL', 'UA', 'CA'] as $country) {
            $this->assertTrue(Prefs::regionWorksIn('GLOBAL', $country), "GLOBAL should work in $country");
        }
    }

    public function test_europe_key_does_not_activate_in_the_us(): void
    {
        $this->assertTrue(Prefs::regionWorksIn('EUROPE', 'DE'));
        $this->assertFalse(Prefs::regionWorksIn('EUROPE', 'US'));
    }

    public function test_unknown_region_never_works(): void
    {
        $this->assertFalse(Prefs::regionWorksIn('MARS', 'DE'));
    }
}
