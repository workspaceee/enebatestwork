<?php

/*
 | Reference data the SPA reads from GET /api/v1/meta (nothing of this is duplicated in the frontend).
 */
return [
    // Demo-only: top up regular offers after a sale so the demo never runs dry (see DemoPaymentService::restock).
    'demo_restock' => env('DEMO_RESTOCK', true),
    'base_currency' => 'EUR',
    'currencies' => [
        'USD' => ['symbol' => '$', 'name' => 'US dollar'],
        'EUR' => ['symbol' => '€', 'name' => 'Euro'],
        'GBP' => ['symbol' => '£', 'name' => 'Pound sterling'],
        'PLN' => ['symbol' => 'zł', 'name' => 'Polish złoty'],
        'UAH' => ['symbol' => '₴', 'name' => 'Ukrainian hryvnia'],
    ],
    // Used only when no rate could ever be fetched (offline dev / tests). Marked as fallback in the API.
    'fallback_rates' => ['USD' => 1.08, 'GBP' => 0.85, 'PLN' => 4.27, 'UAH' => 45.10],

    'default_country' => 'DE',
    'countries' => [
        'US' => 'United States',
        'CA' => 'Canada',
        'GB' => 'United Kingdom',
        'DE' => 'Germany',
        'PL' => 'Poland',
        'UA' => 'Ukraine',
    ],
    // Where a key of a given activation region can be redeemed. '*' = everywhere.
    'regions' => [
        'GLOBAL' => ['label' => 'Global', 'countries' => ['*']],
        'EUROPE' => ['label' => 'Europe', 'countries' => ['GB', 'DE', 'PL']],
        'NORTH_AMERICA' => ['label' => 'North America', 'countries' => ['US', 'CA']],
        'UNITED_STATES' => ['label' => 'United States', 'countries' => ['US']],
    ],
    'platforms' => [
        'steam' => ['label' => 'Steam', 'activate_url' => 'https://store.steampowered.com/account/registerkey', 'steps' => ['Open the Steam app and sign in.', 'Choose Games → Activate a Product on Steam…', 'Paste the key and confirm. The game appears in your Library.']],
        'gog' => ['label' => 'GOG', 'activate_url' => 'https://www.gog.com/redeem', 'steps' => ['Sign in at gog.com.', 'Open gog.com/redeem.', 'Paste the key and confirm.']],
        'xbox' => ['label' => 'Xbox', 'activate_url' => 'https://redeem.microsoft.com', 'steps' => ['Sign in with your Microsoft account.', 'Open redeem.microsoft.com.', 'Paste the 25-character code and confirm.']],
        'playstation' => ['label' => 'PlayStation', 'activate_url' => 'https://store.playstation.com/redeem', 'steps' => ['Sign in to PlayStation Store.', 'Choose Redeem codes.', 'Enter the code and confirm.']],
        'nintendo' => ['label' => 'Nintendo', 'activate_url' => 'https://ec.nintendo.com/redeem', 'steps' => ['Open Nintendo eShop on your console or the web.', 'Choose Redeem code.', 'Enter the code and confirm.']],
        'ea' => ['label' => 'EA app', 'activate_url' => 'https://www.ea.com/redeem', 'steps' => ['Open the EA app and sign in.', 'Choose Redeem code from the menu.', 'Paste the key and confirm.']],
    ],
    'categories' => [
        'game' => 'Games',
        'gift-card' => 'Gift cards',
        'subscription' => 'Subscriptions',
    ],
    'sorts' => [
        'best' => 'Best match',
        'popular' => 'Most popular',
        'price_asc' => 'Price: low to high',
        'price_desc' => 'Price: high to low',
        'discount' => 'Biggest discount',
        'newest' => 'Newest release',
        'title' => 'Name A–Z',
    ],
    'per_page' => 12,
    'max_quantity' => 5,
];
