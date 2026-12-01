# NemX API (Laravel 13)

REST API under `/api/v1`. In production it also serves the built SPA. See the root `README.md` and `docs/architecture.md`.

```bash
cp .env.example .env && composer install && php artisan key:generate
php artisan migrate --seed
php artisan serve --port 8002
php artisan test             # PHPUnit: tests/Feature (API and business rules), tests/Unit
php artisan rates:refresh    # fetch the day's ECB/NBU exchange rates (scheduled daily)
```

| Path | What |
|---|---|
| `routes/api.php` | all endpoints and their rate limits |
| `app/Services/` | catalog/search, homepage providers, offer ranking, quote, checkout, demo payment, key reveal, currency, SEO snapshot |
| `app/Http/Requests/Api/V1/` | validation (allowlists for sort and filters) |
| `app/Http/Resources/` | explicit JSON shapes. Key material never leaves `KeyRevealService`. |
| `app/Policies/OrderPolicy.php` | ownership check for orders and reveals |
| `database/migrations`, `database/seeders` | schema (with `pg_trgm`) and demo data |
