import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { speak, speechAvailable } from '@/lib/speech';
import { cn } from '@/lib/cn';
import { Button, type ButtonSize, type ButtonVariant } from '@/components/ui/Button';
import { IconSlow, IconVolume } from '@/components/ui/Icons';

export function SpeakButton({
  text,
  rate,
  variant = 'pill',
  buttonVariant = 'secondary',
  size = 'sm',
  label = vi.common.listen,
  ariaLabel,
  slow = false,
  onSpoken,
  disabled,
  className,
}: {
  text: string;
  rate?: number;
  variant?: 'icon' | 'pill' | 'button';
  buttonVariant?: ButtonVariant;
  size?: ButtonSize;
  label?: string;
  ariaLabel?: string;
  slow?: boolean;
  onSpoken?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const { lang } = useLanguage();
  const available = speechAvailable();
  const isDisabled = disabled ?? !available;

  function handleClick() {
    if (speak(text, lang, rate ? { rate } : {})) {
      onSpoken?.();
    }
  }

  const Icon = slow ? IconSlow : IconVolume;

  if (variant === 'icon') {
    return (
      <button
        type="button"
        disabled={isDisabled}
        aria-label={ariaLabel ?? label}
        onClick={handleClick}
        className={cn(
          'focus-ring surface-2 border-line inline-grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full border text-soft transition',
          'hover:border-accent/50 hover:bg-accent-soft/60 hover:text-accent disabled:pointer-events-none disabled:opacity-40',
          className,
        )}
      >
        <Icon className="h-4 w-4" />
      </button>
    );
  }

  if (variant === 'button') {
    return (
      <Button
        variant={buttonVariant}
        size={size}
        disabled={isDisabled}
        aria-label={ariaLabel}
        onClick={handleClick}
        className={className}
      >
        <Icon className="h-4 w-4" />
        <span>{label}</span>
      </Button>
    );
  }

  return (
    <button
      type="button"
      disabled={isDisabled}
      aria-label={ariaLabel}
      onClick={handleClick}
      className={cn(
        'focus-ring surface-2 border-line inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium text-soft transition',
        'hover:border-accent/50 hover:bg-accent-soft/60 hover:text-accent disabled:pointer-events-none disabled:opacity-40',
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{label}</span>
    </button>
  );
}
