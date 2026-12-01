<?php

namespace Database\Seeders;

use App\Models\DigitalKey;
use App\Models\HomepageSection;
use App\Models\Offer;
use App\Models\Product;
use App\Models\Seller;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Demo data. Sellers are fictional; their ratings are seeded demo values (flagged as demo in the API).
 * Keys are clearly invalid DEMO-XXXX-XXXX-XXXX codes, encrypted with Laravel Crypt on insert.
 * Edge cases on purpose: hades/nordlight has exactly 1 key (race for the last key), terraria/keyforge has 0 keys (no stock),
 * starfield/pixel-harbor is inactive (unavailable offer).
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $sellers = collect([
            ['slug' => 'pixel-harbor', 'name' => 'Pixel Harbor', 'description' => 'Fictional demo seller. Ships Steam and GOG keys within seconds.', 'rating' => 4.9, 'ratings_count' => 1284, 'monogram' => 'PH', 'tone' => 'teal'],
            ['slug' => 'keyforge-depot', 'name' => 'Keyforge Depot', 'description' => 'Fictional demo seller with the widest platform range.', 'rating' => 4.6, 'ratings_count' => 742, 'monogram' => 'KD', 'tone' => 'yellow'],
            ['slug' => 'nordlight-games', 'name' => 'Nordlight Games', 'description' => 'Fictional demo seller focused on European keys.', 'rating' => 4.3, 'ratings_count' => 309, 'monogram' => 'NL', 'tone' => 'pink'],
        ])->mapWithKeys(fn ($s) => [$s['slug'] => Seller::create($s)]);

        $c = fn (string $slug) => "/media/covers/{$slug}-600.webp";
        // [slug, title, category, image, developer, publisher, release, genres, sales, description, offers[[seller, platform, region, price, list|null, keys]]]
        $catalog = [
            ['cyberpunk-2077', 'Cyberpunk 2077: Ultimate Edition', 'game', $c('cyberpunk-2077'), 'CD PROJEKT RED', 'CD PROJEKT RED', '2020-12-10', ['RPG', 'Open world'], 940, 'A neon-soaked open-world RPG set in Night City. The Ultimate Edition bundles the base game with the Phantom Liberty spy-thriller expansion.', [['pixel-harbor', 'gog', 'GLOBAL', 2899, 5999, 6], ['keyforge-depot', 'steam', 'EUROPE', 2649, 5999, 5], ['nordlight-games', 'steam', 'GLOBAL', 3199, null, 4]]],
            ['elden-ring', 'Elden Ring', 'game', $c('elden-ring'), 'FromSoftware', 'Bandai Namco', '2022-02-25', ['Action RPG', 'Soulslike'], 1210, 'Explore the Lands Between in a vast, interconnected world full of brutal bosses, hidden dungeons and build freedom.', [['pixel-harbor', 'steam', 'GLOBAL', 3299, 5999, 6], ['nordlight-games', 'steam', 'EUROPE', 2999, 5999, 4]]],
            ['baldurs-gate-3', "Baldur's Gate 3", 'game', $c('baldurs-gate-3'), 'Larian Studios', 'Larian Studios', '2023-08-03', ['RPG', 'Turn-based'], 1105, 'A party-based RPG where every choice reshapes the story. Gather companions, roll the dice and play your way.', [['keyforge-depot', 'steam', 'GLOBAL', 4199, 5999, 6], ['pixel-harbor', 'gog', 'GLOBAL', 4499, null, 5]]],
            ['the-witcher-3-wild-hunt', 'The Witcher 3: Wild Hunt – Complete Edition', 'game', $c('the-witcher-3-wild-hunt'), 'CD PROJEKT RED', 'CD PROJEKT RED', '2015-05-19', ['RPG', 'Open world'], 860, 'Hunt monsters and track down Ciri across a war-torn continent. Includes both story expansions.', [['pixel-harbor', 'gog', 'GLOBAL', 899, 4999, 8], ['nordlight-games', 'steam', 'EUROPE', 799, 4999, 3]]],
            ['red-dead-redemption-2', 'Red Dead Redemption 2', 'game', $c('red-dead-redemption-2'), 'Rockstar Games', 'Rockstar Games', '2019-11-05', ['Action', 'Western'], 780, 'An epic tale of outlaw life at the end of the Wild West, with a living open world and a huge online mode.', [['keyforge-depot', 'steam', 'GLOBAL', 1899, 5999, 5], ['keyforge-depot', 'xbox', 'UNITED_STATES', 1599, 5999, 4]]],
            ['god-of-war', 'God of War', 'game', $c('god-of-war'), 'Santa Monica Studio', 'PlayStation Publishing', '2022-01-14', ['Action', 'Adventure'], 690, 'Kratos and his son Atreus journey through the Norse realms in a personal, hard-hitting action adventure.', [['pixel-harbor', 'steam', 'GLOBAL', 2099, 4999, 5], ['nordlight-games', 'steam', 'EUROPE', 1899, 4999, 3]]],
            ['black-myth-wukong', 'Black Myth: Wukong', 'game', $c('black-myth-wukong'), 'Game Science', 'Game Science', '2024-08-20', ['Action RPG'], 980, 'An action RPG rooted in Chinese mythology. Master staff combat and transformations as the Destined One.', [['keyforge-depot', 'steam', 'GLOBAL', 4699, 5999, 6], ['pixel-harbor', 'steam', 'GLOBAL', 4899, null, 4]]],
            ['palworld', 'Palworld', 'game', $c('palworld'), 'Pocketpair', 'Pocketpair', '2024-01-19', ['Survival', 'Crafting'], 640, 'Catch mysterious creatures called Pals, build a base and survive together in a sprawling open world.', [['keyforge-depot', 'steam', 'UNITED_STATES', 1799, 2899, 5], ['pixel-harbor', 'xbox', 'GLOBAL', 2199, 2899, 4]]],
            ['hogwarts-legacy', 'Hogwarts Legacy', 'game', $c('hogwarts-legacy'), 'Avalanche Software', 'Warner Bros. Games', '2023-02-10', ['Action RPG', 'Open world'], 720, 'Live the life of a student at Hogwarts in the 1800s, learn spells and uncover an ancient secret.', [['nordlight-games', 'steam', 'EUROPE', 1999, 5999, 4], ['keyforge-depot', 'playstation', 'EUROPE', 2499, 6999, 3]]],
            ['stardew-valley', 'Stardew Valley', 'game', $c('stardew-valley'), 'ConcernedApe', 'ConcernedApe', '2016-02-26', ['Farming', 'Indie'], 830, 'Inherit an old farm, grow crops, befriend the town and dig through the mines at your own pace.', [['pixel-harbor', 'steam', 'GLOBAL', 1099, 1399, 8]]],
            ['hades', 'Hades', 'game', $c('hades'), 'Supergiant Games', 'Supergiant Games', '2020-09-17', ['Roguelike', 'Action'], 610, 'Battle out of the Underworld in a fast roguelike where every escape attempt moves the story forward.', [['nordlight-games', 'steam', 'GLOBAL', 899, 2450, 1], ['pixel-harbor', 'steam', 'GLOBAL', 1199, 2450, 3]]],
            ['hollow-knight', 'Hollow Knight', 'game', $c('hollow-knight'), 'Team Cherry', 'Team Cherry', '2017-02-24', ['Metroidvania', 'Indie'], 570, 'Descend into a ruined insect kingdom in a hand-drawn action adventure with tight, demanding combat.', [['pixel-harbor', 'steam', 'GLOBAL', 699, 1499, 6], ['keyforge-depot', 'nintendo', 'EUROPE', 999, 1499, 3]]],
            ['sekiro-shadows-die-twice', 'Sekiro: Shadows Die Twice', 'game', $c('sekiro-shadows-die-twice'), 'FromSoftware', 'Activision', '2019-03-22', ['Action', 'Soulslike'], 450, 'Carve your own path as a one-armed shinobi in a reimagined late-1500s Sengoku Japan.', [['keyforge-depot', 'steam', 'GLOBAL', 2799, 5999, 4]]],
            ['forza-horizon-5', 'Forza Horizon 5', 'game', $c('forza-horizon-5'), 'Playground Games', 'Xbox Game Studios', '2021-11-09', ['Racing', 'Open world'], 520, 'Race hundreds of cars across the vibrant landscapes of Mexico in an open-world festival.', [['keyforge-depot', 'xbox', 'GLOBAL', 2399, 5999, 5], ['nordlight-games', 'steam', 'EUROPE', 2699, 5999, 3]]],
            ['starfield', 'Starfield', 'game', $c('starfield'), 'Bethesda Game Studios', 'Bethesda Softworks', '2023-09-06', ['RPG', 'Space'], 380, 'Create a character and explore the Settled Systems in a space RPG with ship building and hundreds of planets.', [['pixel-harbor', 'steam', 'GLOBAL', 2999, 6999, 3, false], ['keyforge-depot', 'xbox', 'NORTH_AMERICA', 3299, 6999, 4]]],
            ['helldivers-2', 'Helldivers 2', 'game', $c('helldivers-2'), 'Arrowhead Game Studios', 'PlayStation Publishing', '2024-02-08', ['Co-op', 'Shooter'], 760, 'Spread managed democracy in a chaotic co-op shooter where friendly fire is always on.', [['pixel-harbor', 'steam', 'GLOBAL', 3199, 3999, 5], ['keyforge-depot', 'playstation', 'NORTH_AMERICA', 2899, 3999, 4]]],
            ['it-takes-two', 'It Takes Two', 'game', $c('it-takes-two'), 'Hazelight Studios', 'Electronic Arts', '2021-03-26', ['Co-op', 'Platformer'], 590, 'A genre-bending co-op adventure built for two players, with a new gameplay idea in every level.', [['keyforge-depot', 'ea', 'GLOBAL', 1299, 3999, 5]]],
            ['split-fiction', 'Split Fiction', 'game', $c('split-fiction'), 'Hazelight Studios', 'Electronic Arts', '2025-03-06', ['Co-op', 'Action'], 670, 'Two writers trapped in their own stories jump between sci-fi and fantasy worlds in a co-op adventure.', [['keyforge-depot', 'ea', 'GLOBAL', 3599, 4999, 5], ['pixel-harbor', 'steam', 'GLOBAL', 3799, 4999, 4]]],
            ['ready-or-not', 'Ready or Not', 'game', $c('ready-or-not'), 'VOID Interactive', 'VOID Interactive', '2023-12-13', ['Tactical', 'Shooter'], 410, 'Lead a SWAT team through tense close-quarters missions where planning matters more than speed.', [['nordlight-games', 'steam', 'GLOBAL', 2899, 4999, 4]]],
            ['lethal-company', 'Lethal Company', 'game', $c('lethal-company'), 'Zeekerss', 'Zeekerss', '2023-10-23', ['Co-op', 'Horror'], 530, 'Scavenge abandoned moons for scrap with friends and try to meet the Company quota alive.', [['pixel-harbor', 'steam', 'GLOBAL', 799, 999, 6]]],
            ['terraria', 'Terraria', 'game', $c('terraria'), 'Re-Logic', 'Re-Logic', '2011-05-16', ['Sandbox', 'Indie'], 500, 'Dig, fight, explore and build in a 2D sandbox world that keeps surprising you after hundreds of hours.', [['keyforge-depot', 'steam', 'GLOBAL', 549, 999, 0], ['pixel-harbor', 'steam', 'GLOBAL', 699, 999, 5]]],
            ['doom-eternal', 'DOOM Eternal', 'game', $c('doom-eternal'), 'id Software', 'Bethesda Softworks', '2020-03-20', ['Shooter', 'Action'], 400, 'Rip and tear through hell’s armies in a relentless, high-speed first-person shooter.', [['nordlight-games', 'steam', 'EUROPE', 999, 3999, 4], ['keyforge-depot', 'steam', 'GLOBAL', 1199, 3999, 4]]],
            ['resident-evil-4', 'Resident Evil 4', 'game', $c('resident-evil-4'), 'CAPCOM', 'CAPCOM', '2023-03-24', ['Survival horror'], 480, 'A full remake of the survival-horror classic: rescue the president’s daughter from a sinister rural cult.', [['nordlight-games', 'steam', 'EUROPE', 1999, 3999, 4]]],
            ['monster-hunter-wilds', 'Monster Hunter Wilds', 'game', $c('monster-hunter-wilds'), 'CAPCOM', 'CAPCOM', '2025-02-28', ['Action', 'Co-op'], 700, 'Track and hunt colossal monsters across living ecosystems that change with the weather.', [['pixel-harbor', 'steam', 'GLOBAL', 4999, 6999, 5], ['keyforge-depot', 'steam', 'GLOBAL', 5199, null, 3]]],
            ['kingdom-come-deliverance-2', 'Kingdom Come: Deliverance II', 'game', $c('kingdom-come-deliverance-2'), 'Warhorse Studios', 'Deep Silver', '2025-02-04', ['RPG', 'Medieval'], 620, 'A realistic medieval RPG set in 15th-century Bohemia, with grounded combat and a sprawling story.', [['nordlight-games', 'steam', 'EUROPE', 3999, 5999, 4], ['pixel-harbor', 'steam', 'GLOBAL', 4399, 5999, 4]]],
            ['psn-gift-card-50-usd', 'PlayStation Store Gift Card 50 USD', 'gift-card', '/media/covers/psn-gift-card-50-usd.svg', null, 'Sony Interactive Entertainment', null, ['Gift card'], 350, 'Adds 50 USD to a PlayStation Network wallet. Works only with US PlayStation accounts.', [['keyforge-depot', 'playstation', 'UNITED_STATES', 4699, null, 6]]],
            ['xbox-game-pass-ultimate-1-month', 'Xbox Game Pass Ultimate – 1 Month', 'subscription', '/media/covers/xbox-game-pass-ultimate-1-month.svg', null, 'Microsoft', null, ['Subscription'], 560, 'One month of Game Pass Ultimate: a rotating library of games on console, PC and cloud.', [['keyforge-depot', 'xbox', 'EUROPE', 1599, 1799, 6], ['pixel-harbor', 'xbox', 'NORTH_AMERICA', 1499, 1799, 5]]],
            ['nintendo-eshop-card-50-usd', 'Nintendo eShop Card 50 USD', 'gift-card', '/media/covers/nintendo-eshop-card-50-usd.svg', null, 'Nintendo', null, ['Gift card'], 290, 'Adds 50 USD to a Nintendo Account. Works with US Nintendo accounts.', [['keyforge-depot', 'nintendo', 'UNITED_STATES', 4599, null, 5]]],
        ];

        $n = 0;
        foreach ($catalog as [$slug, $title, $cat, $img, $dev, $pub, $rel, $genres, $sales, $desc, $offers]) {
            $p = Product::create([
                'slug' => $slug, 'title' => $title, 'category' => $cat, 'image_path' => $img, 'developer' => $dev, 'publisher' => $pub,
                'release_date' => $rel, 'genres' => $genres, 'sales_count' => $sales, 'description' => $desc,
            ]);
            foreach ($offers as $o) {
                [$seller, $platform, $region, $price, $list, $keys] = $o;
                $offer = Offer::create([
                    'product_id' => $p->id, 'seller_id' => $sellers[$seller]->id, 'platform' => $platform, 'region' => $region,
                    'price_minor' => $price, 'original_price_minor' => $list, 'currency' => 'EUR', 'is_active' => $o[6] ?? true,
                    'activation_note' => 'Digital key, delivered instantly after payment. Activates on '.config("marketplace.platforms.$platform.label").' in: '.config("marketplace.regions.$region.label").'.',
                ]);
                for ($i = 0; $i < $keys; $i++) {
                    $n++;
                    $code = 'DEMO-'.strtoupper(Str::random(4)).'-'.strtoupper(Str::random(4)).'-'.str_pad((string) $n, 4, '0', STR_PAD_LEFT);
                    DigitalKey::makeFor($offer, $code)->save();
                }
            }
        }

        $hero = fn ($slug) => ['src' => "/media/heroes/{$slug}-1600.webp", 'srcset' => "/media/heroes/{$slug}-960.webp 960w, /media/heroes/{$slug}-1600.webp 1600w"];
        HomepageSection::create(['type' => 'hero', 'title' => 'Featured', 'position' => 1, 'config_json' => ['slides' => [
            ['slug' => 'elden-ring', 'eyebrow' => 'Featured deal', 'headline' => 'Rise, Tarnished', 'body' => 'Compare sellers side by side and pick a key that works where you play.', 'background' => $hero('elden-ring'), 'logo' => '/media/heroes/elden-ring-logo.webp'],
            ['slug' => 'cyberpunk-2077', 'eyebrow' => 'Ultimate Edition', 'headline' => 'Night City, fully loaded', 'body' => 'Base game and Phantom Liberty in one key. GOG and Steam offers side by side.', 'background' => $hero('cyberpunk-2077'), 'logo' => '/media/heroes/cyberpunk-2077-logo.webp'],
            ['slug' => 'baldurs-gate-3', 'eyebrow' => 'Party up', 'headline' => 'Roll for initiative', 'body' => 'Steam or GOG: see which offer activates in your region before you pay.', 'background' => $hero('baldurs-gate-3'), 'logo' => '/media/heroes/baldurs-gate-3-logo.webp'],
            ['slug' => 'black-myth-wukong', 'eyebrow' => 'Action RPG', 'headline' => 'Become the Destined One', 'body' => 'Global Steam keys from two demo sellers.', 'background' => $hero('black-myth-wukong'), 'logo' => '/media/heroes/black-myth-wukong-logo.webp'],
            ['slug' => 'split-fiction', 'eyebrow' => 'Co-op', 'headline' => 'Two stories, one key each', 'body' => 'EA app and Steam offers for the newest Hazelight adventure.', 'background' => $hero('split-fiction'), 'logo' => '/media/heroes/split-fiction-logo.webp'],
        ]]]);
        HomepageSection::create(['type' => 'best_sellers', 'title' => 'Best sellers', 'position' => 3, 'config_json' => ['limit' => 10]]);
        HomepageSection::create(['type' => 'deals', 'title' => 'Deals of the week', 'position' => 4, 'config_json' => ['limit' => 10, 'min_discount' => 40]]);
        HomepageSection::create(['type' => 'categories', 'title' => 'Shop by platform', 'position' => 2, 'config_json' => ['platforms' => ['steam', 'xbox', 'playstation', 'nintendo', 'gog', 'ea']]]);

        User::create(['name' => 'Demo Buyer', 'email' => 'demo@nemx.test', 'password' => 'DemoPass123', 'preferred_region' => 'DE']);
    }
}
