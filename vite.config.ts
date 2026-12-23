import { defineConfig } from 'vitest/config';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

/** '@' trỏ vào mã dùng chung; trang của từng module nạp qua import.meta.glob trong app.tsx. */
const shared = fileURLToPath(new URL('./resources/js/shared', import.meta.url));
/** '~' trỏ vào gốc dự án — test nạp thẳng trang của module. */
const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  plugins: [
    // laravel-vite-plugin chặn command "serve" khi có CI=true, kể cả lúc chỉ chạy Vitest.
    ...(process.env.VITEST
      ? []
      : [
          laravel({
            input: ['resources/js/app.tsx'],
            refresh: ['resources/views/**', 'routes/**', 'Modules/*/routes/**'],
          }),
        ]),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: { '@': shared, '~': root },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./resources/js/tests/setup.tsx'],
    css: false,
  },
});
