import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    plugins: [
        laravel({
            input: [
                'resources/js/app.js',
                'resources/css/public.css',
                'resources/css/public-reference.css',
                'resources/js/public-site.js',
                'resources/js/panel-jalali-day.js',
                'resources/css/auth-entry.css',
                'resources/css/gil/index.css',
                'resources/js/gil/index.js',
            ],
            refresh: true,
        }),
        tailwindcss(),
    ],
    server: { watch: { ignored: ['**/storage/framework/views/**'] } },
});
