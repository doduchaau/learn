import { useState, type ReactNode } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { LanguageProvider, useLanguage } from '@/lib/language';
import type { Lang } from '@/lib/types';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { NAV_GROUP_LABEL, NAV_GROUP_ORDER, navItems } from './navItems';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { IconGrid, IconLogOut, NavIcon } from '@/components/ui/Icons';
import { Toast } from '@/components/ui/Toast';
import { ThemeToggle } from './ThemeToggle';
import { OfflineBanner } from './OfflineBanner';
import { MobileNavSheet } from './MobileNavSheet';

/** Đường dẫn hiện tại, để biết mục nào đang mở. */
function useCurrentPath(): string {
  const { url } = usePage();
  return (url ?? '/').split('?')[0];
}

function Header() {
  const { lang, nameInline } = useLanguage();
  // Laravel chia sẻ số thẻ đến hạn và tài khoản qua HandleInertiaRequests.
  const { props } = usePage<{
    dueCounts?: Partial<Record<Lang, number>> | null;
    auth?: { name: string; email: string } | null;
  }>();
  const badges = props.dueCounts ?? {};
  const account = props.auth ?? null;

  return (
    <header className="border-line sticky top-0 z-30 border-b bg-[hsl(var(--surface)/0.86)] backdrop-blur-md">
      <div className="mx-auto flex h-15 max-w-6xl items-center gap-3 px-4">
        <Link
          href={`/${lang}/today`}
          className="focus-ring flex items-center gap-2.5 rounded-xl font-semibold text-ink"
        >
          <span className="bg-accent font-hanzi grid h-9 w-9 place-items-center rounded-xl text-base font-semibold text-white shadow-xs">
            学
          </span>
          <span className="hidden tracking-tight sm:inline">{vi.appName}</span>
        </Link>
        <span className="hidden rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent md:inline-flex">
          Đang học {nameInline}
        </span>

        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitcher badges={badges} />
          <ThemeToggle />
          {account && (
            <div className="hidden items-center gap-2 pl-1 sm:flex lg:hidden">
              <span className="max-w-32 truncate text-xs font-medium text-soft" title={account.email}>
                {account.name}
              </span>
              <button
                type="button"
                onClick={() => router.post('/logout')}
                aria-label={vi.auth.logout}
                title={vi.auth.logout}
                className="border-line text-soft hover:text-ink hover:border-accent/45 focus-ring inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition"
              >
                <IconLogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function Sidebar() {
  const { lang, name } = useLanguage();
  const current = useCurrentPath();
  const { props } = usePage<{
    dueCounts?: Partial<Record<Lang, number>> | null;
    auth?: { name: string; email: string } | null;
  }>();
  const due = props.dueCounts?.[lang] ?? 0;
  const account = props.auth ?? null;

  return (
    <aside aria-label="Điều hướng chính" className="hidden w-64 shrink-0 lg:block">
      <div className="sticky top-21 flex flex-col gap-5">
        <div className="surface-hero border-line rounded-2xl border p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold tracking-wider text-accent uppercase">Chế độ hiện tại</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">{name}</p>
            </div>
            {due > 0 && (
              <Link
                href={`/${lang}/review`}
                className="bg-accent focus-ring rounded-full px-2.5 py-0.5 text-xs font-semibold text-white tabular-nums shadow-xs hover:brightness-105"
              >
                {due} đến hạn
              </Link>
            )}
          </div>
        </div>

        <nav aria-label="Danh mục trang" className="space-y-4">
          {NAV_GROUP_ORDER.map((group) => {
            const items = navItems.filter((item) => item.group === group);
            return (
              <div key={group}>
                <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-soft uppercase">
                  {NAV_GROUP_LABEL[group]}
                </p>
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const href = `/${lang}/${item.to}`;
                    const active = current === href;
                    return (
                      <li key={item.to}>
                        <Link
                          href={href}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'focus-ring relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition',
                            active
                              ? 'surface-card border-line text-accent border shadow-2xs'
                              : 'text-soft hover:surface hover:text-ink',
                          )}
                        >
                          {active && (
                            <span
                              aria-hidden="true"
                              className="bg-accent absolute top-2 bottom-2 left-1 w-1 rounded-full"
                            />
                          )}
                          <NavIcon name={item.icon} className={cn('h-4 w-4 shrink-0', active && 'ml-1')} />
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.to === 'review' && due > 0 && (
                            <span className="bg-accent-soft text-accent rounded-full px-1.5 py-0.2 text-[11px] font-semibold tabular-nums">
                              {due}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {account && (
          <div className="surface-card border-line flex items-center gap-2.5 rounded-2xl border p-3">
            <span
              aria-hidden="true"
              className="bg-accent-soft text-accent grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm font-semibold"
            >
              {account.name.trim().slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink">{account.name}</p>
              <p className="truncate text-[11px] text-soft">{account.email}</p>
            </div>
            <button
              type="button"
              onClick={() => router.post('/logout')}
              aria-label={vi.auth.logout}
              title={vi.auth.logout}
              className="focus-ring surface-2 border-line grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-xl border text-soft transition hover:border-accent/50 hover:text-ink"
            >
              <IconLogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

function BottomNav({ onOpenMore, moreOpen }: { onOpenMore: () => void; moreOpen: boolean }) {
  const { lang } = useLanguage();
  const current = useCurrentPath();
  const items = navItems.filter((i) => i.primary);
  const secondaryActive = navItems.some((i) => !i.primary && current === `/${lang}/${i.to}`);

  return (
    <nav
      aria-label="Điều hướng nhanh"
      className="border-line fixed inset-x-0 bottom-0 z-30 border-t bg-[hsl(var(--surface)/0.92)] pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg px-1">
        {items.map((item) => {
          const href = `/${lang}/${item.to}`;
          const active = current === href;
          return (
            <li key={item.to} className="flex-1">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'focus-ring flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium transition',
                  active ? 'text-accent' : 'text-soft hover:text-ink',
                )}
              >
                <span className={cn('grid h-7 w-11 place-items-center rounded-full transition', active && 'bg-accent-soft')}>
                  <NavIcon name={item.icon} className="h-4.5 w-4.5" />
                </span>
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
        <li className="flex-1">
          <button
            type="button"
            aria-expanded={moreOpen}
            onClick={onOpenMore}
            className={cn(
              'focus-ring flex w-full cursor-pointer flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium transition',
              secondaryActive || moreOpen ? 'text-accent' : 'text-soft hover:text-ink',
            )}
          >
            <span className={cn('grid h-7 w-11 place-items-center rounded-full transition', (secondaryActive || moreOpen) && 'bg-accent-soft')}>
              <IconGrid className="h-4.5 w-4.5" />
            </span>
            <span>{vi.common.more}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const current = useCurrentPath();
  const [moreOpen, setMoreOpen] = useState(false);
  const { props } = usePage<{
    auth?: { name: string; email: string } | null;
    status?: string | null;
  }>();

  return (
    <div className="min-h-full">
      <OfflineBanner />
      <Header />
      <div className="mx-auto flex max-w-6xl gap-8 px-4 pt-6 pb-24 lg:pb-12">
        <Sidebar />
        <main key={current} className="animate-card-enter min-w-0 flex-1">
          {children}
        </main>
      </div>
      <BottomNav onOpenMore={() => setMoreOpen(true)} moreOpen={moreOpen} />
      <MobileNavSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        currentPath={current}
        account={props.auth ?? null}
      />
      <Toast message={props.status} />
    </div>
  );
}

/** Khung chung của mọi trang: ngôn ngữ lấy từ props Inertia rồi cấp xuống cả cây. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <LanguageProvider>
      <Frame>{children}</Frame>
    </LanguageProvider>
  );
}
