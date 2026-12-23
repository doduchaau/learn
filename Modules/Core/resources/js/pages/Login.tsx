import { useState, type FormEvent } from 'react';
import { router, usePage } from '@inertiajs/react';
import { vi } from '@/lib/i18n';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/Field';
import { Checkbox, TextInput } from '@/components/ui/Input';
import { Callout } from '@/components/ui/Callout';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { OfflineBanner } from '@/components/layout/OfflineBanner';

/**
 * Đăng nhập tối giản — web riêng cho hai người, không có đăng ký.
 * Thêm tài khoản bằng `php artisan hoc:nguoi-dung`.
 * Màn hình riêng: không nằm trong khung chung (xem `Login.layout` ở cuối file).
 */
function Login() {
  const { props } = usePage<{ errors?: Record<string, string> }>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [sending, setSending] = useState(false);
  const error = props.errors?.email ?? props.errors?.password;

  function submit(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    router.post('/login', { email, password, remember }, {
      onFinish: () => setSending(false),
      // Mật khẩu không ở lại trong state sau khi gửi.
      onSuccess: () => setPassword(''),
    });
  }

  return (
    <div className="surface-2 flex min-h-dvh flex-col">
      <OfflineBanner />
      <div className="grid flex-1 lg:grid-cols-2">
        {/* Showcase song ngữ cố định trên nền tối để tôn vinh mặt chữ Trung – Anh. */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0e1117] p-12 text-white lg:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-red-600/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl"
          />

          <div className="relative flex items-center gap-3">
            <span className="font-hanzi grid h-9 w-9 place-items-center rounded-xl bg-red-600 text-base font-semibold text-white shadow-sm">
              学
            </span>
            <p className="text-base font-semibold tracking-tight">{vi.appName}</p>
          </div>

          <div aria-hidden="true" className="relative space-y-6">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xs">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-red-500/20 px-2.5 py-0.5 text-xs font-medium text-red-300">HSK 3.0</span>
                <span className="text-xs text-slate-400">FSRS · 4 mức chấm</span>
              </div>
              <p className="font-hanzi mt-4 text-6xl font-semibold tracking-tight">学习</p>
              <p className="mt-2 text-base text-slate-300">xuéxí · học tập</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xs">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-blue-500/20 px-2.5 py-0.5 text-xs font-medium text-blue-300">CEFR</span>
                <span className="text-xs text-slate-400">Nghe · Nói · Đọc · Viết</span>
              </div>
              <p className="mt-3 text-4xl font-semibold tracking-tight">learn</p>
              <p className="mt-2 text-base text-slate-300">/lɝn/ · học hỏi</p>
            </div>
          </div>

          <p className="relative max-w-sm text-sm leading-relaxed text-slate-400">
            Tiếng Trung và tiếng Anh trong cùng một nhịp ôn tập mỗi ngày, giải thích bằng tiếng Việt.
          </p>
        </aside>

        <main className="surface relative flex items-center justify-center px-6 py-10">
          <div className="absolute top-4 right-4"><ThemeToggle /></div>
          <div className="w-full max-w-sm">
            <div className="surface-card border-line rounded-3xl border p-6 sm:p-8">
              <span className="font-hanzi bg-accent mb-5 grid h-12 w-12 place-items-center rounded-2xl text-xl font-semibold text-white shadow-xs lg:hidden">
                学
              </span>
              <h1 className="text-2xl font-semibold tracking-tight text-ink">{vi.auth.login}</h1>
              <p className="mt-1 mb-6 text-sm text-soft">Vào {vi.appName} để học tiếp phần hôm nay.</p>
              <form onSubmit={submit} className="space-y-4">
                {error && (
                  <Callout tone="bad" role="alert">
                    {error}
                  </Callout>
                )}
                <FormField label={vi.auth.email}>
                  <TextInput
                    type="email"
                    autoComplete="username"
                    autoFocus
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="surface-2 h-11"
                  />
                </FormField>
                <FormField label={vi.auth.password}>
                  <TextInput
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="surface-2 h-11"
                  />
                </FormField>
                <Checkbox
                  label={vi.auth.remember}
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <Button block size="lg" type="submit" disabled={sending}>
                  {sending ? 'Đang kiểm tra…' : vi.auth.login}
                </Button>
                <p className="text-center text-xs text-soft">
                  {vi.auth.privateNote}
                </p>
              </form>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

/** `null` là cố ý: chưa đăng nhập thì không có menu, bộ đổi ngôn ngữ hay thanh dưới. */
Login.layout = null;

export default Login;
