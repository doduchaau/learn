import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { StrictMode, type ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { registerServiceWorker } from '@/lib/pwa';
import '@/index.css';

/** Mỗi module giữ trang của mình trong Modules/<Tên>/resources/js/pages. */
const pages = import.meta.glob('../../Modules/*/resources/js/pages/**/*.tsx');

type PageComponent = {
  layout?: ((page: ReactNode) => ReactNode) | null;
};
type PageModule = { default: PageComponent };

createInertiaApp({
  title: (title) => (title ? `${title} · Học Trung · Anh` : 'Học Trung · Anh'),
  resolve: async (name) => {
    const [moduleName, ...rest] = name.split('/');
    const key = `../../Modules/${moduleName}/resources/js/pages/${rest.join('/')}.tsx`;
    const load = pages[key];
    if (!load) throw new Error(`Không tìm thấy trang Inertia: ${name} (${key})`);

    const page = (await load()) as PageModule;
    // Trang nào không tự khai báo thì mặc định nằm trong khung chung.
    if (page.default.layout === undefined) {
      page.default.layout = (content: ReactNode) => <AppShell>{content}</AppShell>;
    }
    return page as never;
  },
  setup({ el, App, props }) {
    createRoot(el!).render(
      <StrictMode>
        <App {...props} />
      </StrictMode>,
    );
  },
  progress: { color: 'currentColor' },
});

registerServiceWorker();
