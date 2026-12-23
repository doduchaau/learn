import { useTheme } from '@/lib/theme';
import { IconMoon, IconSun } from '@/components/ui/Icons';

export function ThemeToggle() {
  const { resolved, toggleLightDark } = useTheme();

  return (
    <button
      type="button"
      aria-label={resolved === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
      onClick={toggleLightDark}
      className="surface-2 border-line focus-ring grid h-9 w-9 cursor-pointer place-items-center rounded-full border text-soft transition hover:border-accent/45 hover:text-ink"
    >
      {resolved === 'dark' ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
    </button>
  );
}
