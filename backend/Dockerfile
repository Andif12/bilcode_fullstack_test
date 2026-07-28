FROM php:8.2-fpm-alpine AS base

# Install system dependencies and PHP extensions for MySQL and Laravel
RUN apk add --no-cache \
    libzip-dev \
    zip \
    unzip \
    git \
  && docker-php-ext-install pdo pdo_mysql zip

# Copy Composer binary from official image
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app

# Copy dependency definition files
COPY composer.json composer.lock ./

# Install vendor dependencies
RUN composer install --no-dev --no-scripts --no-interaction --prefer-dist

# Copy remaining source code
COPY . .

# Generate autoload mappings
RUN composer dump-autoload --optimize

EXPOSE 8000

# Start Laravel built-in development server
CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]
