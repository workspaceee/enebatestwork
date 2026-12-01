# NemX production image: Vite builds the SPA, Laravel serves it and the API on one origin.
FROM node:24-alpine AS spa
WORKDIR /src
COPY eneba-design-tokens/dist ./eneba-design-tokens/dist
COPY frontend/package.json frontend/yarn.lock ./frontend/
RUN cd frontend && yarn install --frozen-lockfile
COPY frontend ./frontend
RUN cd frontend && yarn build

FROM composer:2 AS vendor
WORKDIR /app
COPY marketplace/composer.json marketplace/composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --ignore-platform-reqs

FROM php:8.3-cli-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends libpq-dev libicu-dev libzip-dev unzip \
    && docker-php-ext-install pdo_pgsql intl bcmath opcache zip \
    && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /app
COPY marketplace ./
COPY --from=vendor /app/vendor ./vendor
COPY --from=spa /src/frontend/dist ./public/
RUN mv public/index.html public/spa.html \
    && composer dump-autoload --optimize --no-dev \
    && mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod +x docker/start.sh
ENV PHP_CLI_SERVER_WORKERS=4 PORT=10000
EXPOSE 10000
USER www-data
CMD ["docker/start.sh"]
