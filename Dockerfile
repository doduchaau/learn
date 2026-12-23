# Giao diện
FROM node:24-slim AS assets
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
RUN npm run build

# Web: FrankenPHP là máy chủ web kèm sẵn PHP
FROM dunglas/frankenphp:1-php8.4
RUN install-php-extensions pdo_mysql intl zip opcache pcntl @composer \
    && apt-get update && apt-get install -y --no-install-recommends mariadb-client && rm -rf /var/lib/apt/lists/* \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && echo 'memory_limit=512M' > "$PHP_INI_DIR/conf.d/hoc.ini"
WORKDIR /app
COPY . .
COPY --from=assets /app/public/build public/build
# Lệnh hanzi:strokes đọc dữ liệu nét từ đây.
COPY --from=assets /app/node_modules/hanzi-writer-data node_modules/hanzi-writer-data
RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader
EXPOSE 80
CMD ["sh", "-c", "php artisan migrate --force && php artisan optimize && exec frankenphp php-server --root public/ --listen :80"]
