import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

/** Dữ liệu nét nằm sẵn ở public/hanzi — không gọi ra CDN, nên offline vẫn xem được. */
export async function loadCharData(char: string) {
  const res = await fetch(`/hanzi/${encodeURIComponent(char)}.json`);
  if (!res.ok) throw new Error(`Chưa có dữ liệu nét cho chữ ${char}`);
  return res.json();
}

export function strokePalette() {
  const dark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  return dark
    ? { strokeColor: '#f1f5f9', outlineColor: '#334155', drawingColor: '#f87171' }
    : { strokeColor: '#18181b', outlineColor: '#d4d4d8', drawingColor: '#dc2626' };
}

export function TianzigeGrid() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 h-full w-full text-[hsl(var(--line))]"
    >
      <line x1="50" y1="0" x2="50" y2="100" stroke="currentColor" strokeDasharray="3 3" strokeWidth="0.8" />
      <line x1="0" y1="50" x2="100" y2="50" stroke="currentColor" strokeDasharray="3 3" strokeWidth="0.8" />
      <line x1="0" y1="0" x2="100" y2="100" stroke="currentColor" strokeDasharray="3 3" strokeWidth="0.5" opacity="0.5" />
      <line x1="100" y1="0" x2="0" y2="100" stroke="currentColor" strokeDasharray="3 3" strokeWidth="0.5" opacity="0.5" />
    </svg>
  );
}

/**
 * Xem thứ tự nét của một chữ Hán: chạy lại, đi từng nét, hoặc tự viết thử.
 * Tự động đổi màu nét theo chế độ sáng/tối.
 */
export function StrokeOrder({ char, size = 180 }: { char: string; size?: number }) {
  const holder = useRef<HTMLDivElement>(null);
  const writer = useRef<ReturnType<typeof HanziWriter.create> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState(false);

  useEffect(() => {
    const node = holder.current;
    if (!node) return;
    node.innerHTML = '';
    setError(null);
    setQuiz(false);

    const colors = strokePalette();
    const instance = HanziWriter.create(node, char, {
      width: size,
      height: size,
      padding: 10,
      showCharacter: false,
      showOutline: true,
      strokeAnimationSpeed: 1,
      delayBetweenStrokes: 180,
      ...colors,
      charDataLoader: (character, onComplete, onError) => {
        loadCharData(character).then(onComplete).catch((e) => {
          setError(e instanceof Error ? e.message : 'Không tải được dữ liệu nét.');
          onError?.(e);
        });
      },
    });

    writer.current = instance;
    Promise.resolve(instance.animateCharacter()).catch(() => {});

    return () => {
      writer.current = null;
      node.innerHTML = '';
    };
  }, [char, size]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className={cn(
          'surface border-line relative overflow-hidden rounded-2xl border shadow-xs',
          error && 'grid place-items-center',
        )}
        style={{ width: size, height: size }}
      >
        {/* Ô chữ điền (Tianzige) mờ giúp căn nét cân đối */}
        <TianzigeGrid />
        <div
          ref={holder}
          aria-label={`Thứ tự nét của chữ ${char}`}
          className="relative z-10 h-full w-full"
        />
      </div>

      {error ? (
        <p className="max-w-xs text-center text-sm text-soft">{error}</p>
      ) : (
        <div className="flex flex-wrap justify-center gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => writer.current?.animateCharacter()}>
            Xem lại
          </Button>
          <Button size="sm" variant="ghost" onClick={() => writer.current?.loopCharacterAnimation()}>
            Chạy vòng
          </Button>
          <Button
            size="sm"
            variant={quiz ? 'danger' : 'ghost'}
            onClick={() => {
              if (quiz) {
                writer.current?.cancelQuiz();
                writer.current?.showOutline();
              } else {
                writer.current?.quiz();
              }
              setQuiz((v) => !v);
            }}
          >
            {quiz ? 'Thôi viết' : 'Viết thử'}
          </Button>
        </div>
      )}
    </div>
  );
}
