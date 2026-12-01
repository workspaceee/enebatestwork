<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Marketplace schema (spec §8). Money is integer minor units + ISO currency; prices of offers are in EUR.
 * Stock is not stored: it is the number of digital_keys with status = available.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('CREATE EXTENSION IF NOT EXISTS pg_trgm');

        Schema::table('users', function (Blueprint $t) {
            $t->string('password')->nullable()->change();
            $t->string('preferred_region', 8)->nullable();
            $t->string('google_id')->nullable()->unique();
        });

        Schema::create('sellers', function (Blueprint $t) {
            $t->id();
            $t->string('slug')->unique();
            $t->string('name');
            $t->string('description', 500);
            $t->decimal('rating', 3, 2);            // demo rating, seeded
            $t->unsignedInteger('ratings_count');  // demo, seeded
            $t->string('monogram', 3);
            $t->string('tone', 16);                 // token palette name for the monogram
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        Schema::create('products', function (Blueprint $t) {
            $t->id();
            $t->string('slug')->unique();
            $t->string('title');
            $t->text('description');
            $t->string('category', 24)->index();    // game | gift-card | subscription
            $t->string('image_path');
            $t->string('developer')->nullable();
            $t->string('publisher')->nullable();
            $t->date('release_date')->nullable();
            $t->json('genres')->nullable();
            $t->unsignedInteger('sales_count')->default(0);
            $t->boolean('is_active')->default(true)->index();
            $t->timestamps();
        });
        DB::statement('CREATE INDEX products_title_trgm_idx ON products USING gin (title gin_trgm_ops)');

        Schema::create('offers', function (Blueprint $t) {
            $t->id();
            $t->foreignId('product_id')->constrained()->cascadeOnDelete();
            $t->foreignId('seller_id')->constrained();
            $t->string('platform', 16)->index();
            $t->string('region', 16)->index();
            $t->unsignedInteger('price_minor');
            $t->unsignedInteger('original_price_minor')->nullable(); // list price for deals
            $t->char('currency', 3)->default('EUR');
            $t->string('activation_note', 300);
            $t->boolean('is_active')->default(true);
            $t->timestamps();
            $t->index(['product_id', 'is_active']);
        });

        Schema::create('orders', function (Blueprint $t) {
            $t->id();
            $t->string('number', 20)->unique();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('status', 20)->default('pending_payment')->index();
            $t->unsignedInteger('total_minor');
            $t->char('currency', 3);
            $t->unsignedInteger('base_total_minor');
            $t->char('base_currency', 3)->default('EUR');
            $t->decimal('fx_rate_snapshot', 18, 8);
            $t->string('fx_source', 120);
            $t->date('fx_date');
            $t->timestamp('paid_at')->nullable();
            $t->timestamps();
        });

        Schema::create('order_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('offer_id')->constrained();
            $t->foreignId('product_id')->constrained();
            $t->string('product_title_snapshot');
            $t->string('product_slug_snapshot');
            $t->string('image_snapshot');
            $t->string('seller_snapshot');
            $t->string('platform_snapshot', 16);
            $t->string('region_snapshot', 16);
            $t->unsignedInteger('unit_price_minor');
            $t->unsignedInteger('base_unit_price_minor');
            $t->timestamps();
        });

        Schema::create('digital_keys', function (Blueprint $t) {
            $t->id();
            $t->foreignId('offer_id')->constrained()->cascadeOnDelete();
            $t->text('encrypted_code');
            $t->string('code_fingerprint', 64)->unique();
            $t->string('status', 16)->default('available');
            $t->foreignId('order_item_id')->nullable()->unique()->constrained()->nullOnDelete();
            $t->timestamp('assigned_at')->nullable();
            $t->timestamp('revealed_at')->nullable();
            $t->timestamps();
            $t->index(['offer_id', 'status']);
        });

        Schema::create('payments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->string('provider', 16)->default('demo');
            $t->string('status', 16);               // succeeded | failed
            $t->string('idempotency_key', 80)->unique();
            $t->string('reference', 40);
            $t->string('failure_code', 40)->nullable();
            $t->unsignedInteger('amount_minor');
            $t->char('currency', 3);
            $t->timestamps();
        });

        Schema::create('key_reveals', function (Blueprint $t) {
            $t->id();
            $t->foreignId('digital_key_id')->unique()->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->timestamp('first_revealed_at');
            $t->unsignedInteger('views')->default(1);
            $t->timestamps();
        });

        Schema::create('homepage_sections', function (Blueprint $t) {
            $t->id();
            $t->string('type', 32);
            $t->string('title');
            $t->unsignedInteger('position');
            $t->json('config_json')->nullable();
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        Schema::create('favorites', function (Blueprint $t) {
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained()->cascadeOnDelete();
            $t->timestamp('created_at')->useCurrent();
            $t->primary(['user_id', 'product_id']);
        });

        Schema::create('exchange_rates', function (Blueprint $t) {
            $t->id();
            $t->date('date');
            $t->char('base', 3);
            $t->char('currency', 3);
            $t->decimal('rate', 18, 8);
            $t->string('source', 120);
            $t->timestamps();
            $t->unique(['date', 'base', 'currency']);
        });
    }

    public function down(): void
    {
        foreach (['exchange_rates', 'favorites', 'homepage_sections', 'key_reveals', 'payments', 'digital_keys', 'order_items', 'orders', 'offers', 'products', 'sellers'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
