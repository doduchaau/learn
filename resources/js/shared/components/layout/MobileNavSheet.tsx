import { useEffect } from 'react';
import { Link, router } from '@inertiajs/react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { IconLogOut, IconX, NavIcon } from '@/components/ui/Icons';
import { NAV_GROUP_LABEL, NAV_GROUP_ORDER, navItems } from './navItems';

export function MobileNavSheet({
  open,
  onClose,
  currentPath,
  account,
}: {
  open: boolean;
  onClose: () => void;
  currentPath: string;
  account: { name: string; email: string } | null;
}) {
  const { lang } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Danh mục đầy đủ">
      <button
        type="button"
        aria-label="Đóng danh mục"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
      />
      <div className="surface border-line shadow-float fixed inset-x-0 bottom-0 max-h-[82dvh] overflow-y-auto rounded-t-3xl border-t px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[hsl(var(--line))]" aria-hidden="true" />
        <div className="mb-3 flex items-center justify-between px-1">
          <p className="text-sm font-semibold text-ink">{vi.appName}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label={vi.common.close}
            className="focus-ring surface-2 border-line grid h-8 w-8 place-items-center rounded-full border text-soft hover:text-ink"
          >
            <IconX className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          {NAV_GROUP_ORDER.map((group) => {
            const items = navItems.filter((item) => item.group === group);
            return (
              <div key={group}>
                <p className="mb-1.5 px-1 text-[11px] font-semibold tracking-wider text-soft uppercase">
                  {NAV_GROUP_LABEL[group]}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {items.map((item) => {
                    const href = `/${lang}/${item.to}`;
                    const active = currentPath === href;
                    return (
                      <Link
                        key={item.to}
                        href={href}
                        onClick={onClose}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'focus-ring flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition',
                          active
                            ? 'border-accent/40 bg-accent-soft text-accent'
                            : 'surface-2 border-line text-ink hover:border-accent/40',
                        )}
                      >
                        <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {account && (
          <div className="surface-2 border-line mt-5 flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{account.name}</p>
              <p className="truncate text-xs text-soft">{account.email}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                router.post('/logout');
              }}
              className="focus-ring surface border-line inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium text-ink hover:border-accent/50"
            >
              <IconLogOut className="h-3.5 w-3.5" />
              <span>{vi.auth.logout}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
