<?php

namespace App\Services\Homepage;

use App\Models\HomepageSection;

/** One homepage block = one provider that reads its own data from the database. */
interface SectionProvider
{
    public function type(): string;

    public function build(HomepageSection $section): array;
}
