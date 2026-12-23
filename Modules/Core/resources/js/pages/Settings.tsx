import { useState, type FormEvent } from 'react';
import { router, usePage } from '@inertiajs/react';
import { useLanguage, LANGS, langName } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { useTheme, type ThemeMode } from '@/lib/theme';
import type { Lang, UserSettings } from '@/lib/types';

import { PageHeader } from '@/components/PageHeader';
import { Panel, PanelHeader } from '@/components/ui/Card';
import { Field, FormField, NumberInput } from '@/components/ui/Field';
import { TextInput } from '@/components/ui/Input';
import { Toggle } from '@/components/ui/Toggle';
import { Button } from '@/components/ui/Button';
import { LinkButton } from '@/components/ui/LinkButton';
import { Badge } from '@/components/ui/Badge';
import { IconDatabase, IconKey, IconMonitor, IconMoon, IconSun } from '@/components/ui/Icons';
import { cn } from '@/lib/cn';

const THEME_CHOICES: { value: ThemeMode; label: string; preview: string; icon: typeof IconSun }[] = [
  { value: 'light', label: vi.settings.themeOptions.light, preview: 'bg-[#f7f6f2] border-[#ddd9ce]', icon: IconSun },
  { value: 'dark', label: vi.settings.themeOptions.dark, preview: 'bg-[#0e1117] border-[#293142]', icon: IconMoon },
  { value: 'system', label: vi.settings.themeOptions.system, preview: 'bg-gradient-to-br from-[#f7f6f2] via-[#f7f6f2] to-[#0e1117] border-line', icon: IconMonitor },
];

export default function Settings({
  settings,
  levelLabels,
}: {
  settings: UserSettings;
  levelLabels: Record<Lang, string | null>;
}) {
  const { lang } = useLanguage();
  const { setMode: applyAppTheme } = useTheme();
  const { props } = usePage<{ errors?: Record<string, string> }>();

  const [s, setS] = useState<UserSettings>(settings);
  const [saved, setSaved] = useState(false);
  const [sending, setSending] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSending, setPwSending] = useState(false);

  function patch(next: Partial<UserSettings>) {
    setS((prev) => ({ ...prev, ...next }));
    setSaved(false);
  }

  function save() {
    setSending(true);
    // Trình độ do bài kiểm tra đầu vào đặt, không gửi kèm ở đây.
    const { levelIds: _levelIds, ...body } = s;
    router.patch(`/${lang}/settings`, body, {
      preserveScroll: true,
      onSuccess: () => setSaved(true),
      onFinish: () => setSending(false),
    });
  }

  function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwSending(true);
    router.patch(
      `/${lang}/password`,
      {
        current: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      },
      {
        preserveScroll: true,
        onSuccess: () => {
          setCurrentPassword('');
          setNewPassword('');
          setConfirmPassword('');
        },
        onFinish: () => setPwSending(false),
      },
    );
  }

  return (
    <>
      <PageHeader
        title={vi.nav.settings}
        description="Ngưỡng lên cấp và giới hạn thẻ là đề xuất, chỉnh được tuỳ sức."
        action={saved ? <Badge tone="good">Đã lưu</Badge> : undefined}
      />

      <Panel>
        <PanelHeader title={vi.settings.perLanguage} subtitle="Hai ngôn ngữ có lịch riêng nên giới hạn cũng tách." />
        <div className="grid gap-4 px-5 pb-5 md:grid-cols-2">
          {LANGS.map((code) => (
            <div key={code} className="surface-2 border-line rounded-2xl border p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={cn('h-2.5 w-2.5 rounded-full', code === 'zh' ? 'bg-red-500' : 'bg-blue-500')}
                  />
                  <p className="text-sm font-semibold text-ink">{langName(code)}</p>
                </div>
                {code === lang && <Badge tone="accent">đang học</Badge>}
              </div>
              <div className="divide-line divide-y">
                <Field label="Trình độ" hint={levelLabels[code] ?? 'Chưa xếp cấp'}>
                  <LinkButton to={`/${code}/placement`} variant="secondary" size="sm">
                    {levelLabels[code] ? 'Xếp lại' : 'Kiểm tra đầu vào'}
                  </LinkButton>
                </Field>
                <Field label={vi.settings.newPerDay} hint="Mặc định 10 để thẻ ôn không dồn">
                  <NumberInput
                    label={`${vi.settings.newPerDay} — ${langName(code)}`}
                    value={s.newPerDay[code]}
                    min={0}
                    max={100}
                    onChange={(n) => patch({ newPerDay: { ...s.newPerDay, [code]: n } })}
                  />
                </Field>
                <Field label={vi.settings.reviewCap} hint="Quá giới hạn thì phần còn lại dời sang hôm sau">
                  <NumberInput
                    label={`${vi.settings.reviewCap} — ${langName(code)}`}
                    value={s.reviewCap[code]}
                    min={10}
                    max={999}
                    onChange={(n) => patch({ reviewCap: { ...s.reviewCap, [code]: n } })}
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Lên cấp" />
          <div className="divide-line divide-y px-5 pb-3">
            <Field label={vi.settings.mastery} hint="Phải nhớ được bao nhiêu phần trăm từ của cấp">
              <NumberInput
                label={vi.settings.mastery}
                value={s.masteryThreshold}
                min={50}
                max={100}
                onChange={(n) => patch({ masteryThreshold: n })}
              />
            </Field>
            <Field label={vi.settings.examThreshold} hint="Điểm tối thiểu ở bài kiểm tra cuối cấp">
              <NumberInput
                label={vi.settings.examThreshold}
                value={s.examThreshold}
                min={50}
                max={100}
                onChange={(n) => patch({ examThreshold: n })}
              />
            </Field>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Hiển thị và âm thanh" />
          <div className="divide-line divide-y px-5 pb-4">
            <div className="py-3.5">
              <p className="mb-2.5 text-sm font-medium text-ink">{vi.settings.theme}</p>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label={vi.settings.theme}>
                {THEME_CHOICES.map(({ value, label, preview, icon: Icon }) => {
                  const active = s.theme === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        patch({ theme: value });
                        applyAppTheme(value);
                      }}
                      className={cn(
                        'focus-ring flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border p-2.5 text-xs font-medium transition',
                        active
                          ? 'border-accent bg-accent-soft/65 text-accent shadow-2xs'
                          : 'surface-2 border-line text-soft hover:text-ink',
                      )}
                    >
                      <span aria-hidden="true" className={cn('h-6 w-10 rounded-md border', preview)} />
                      <span className="inline-flex items-center gap-1">
                        <Icon className="h-3.5 w-3.5" />
                        <span>{label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <Field label={vi.settings.tts} hint="Chất lượng giọng tuỳ thiết bị">
              <Toggle label={vi.settings.tts} checked={s.ttsEnabled} onChange={(v) => patch({ ttsEnabled: v })} />
            </Field>
            <Field label={vi.settings.pinyinFirst} hint="Tắt đi sẽ khó hơn, nhớ lâu hơn">
              <Toggle label={vi.settings.pinyinFirst} checked={s.showPinyinFirst} onChange={(v) => patch({ showPinyinFirst: v })} />
            </Field>
          </div>
        </Panel>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button size="lg" onClick={save} disabled={sending}>{sending ? 'Đang lưu…' : vi.common.save}</Button>
        <Button size="lg" variant="secondary" onClick={() => { setS(settings); setSaved(false); }}>
          Hoàn tác thay đổi
        </Button>
        <LinkButton to={`/${lang}/sources`} variant="ghost" className="ml-auto">
          <IconDatabase className="h-4 w-4" />
          <span>{vi.nav.sources}</span>
        </LinkButton>
      </div>

      <Panel className="mt-6">
        <PanelHeader
          title={vi.auth.changePassword}
          subtitle="Tối thiểu 8 ký tự cho mật khẩu mới."
          icon={<IconKey className="h-4 w-4" />}
        />
        <form onSubmit={changePassword} className="space-y-4 px-5 pb-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label={vi.auth.currentPassword} error={props.errors?.current}>
              <TextInput
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                state={props.errors?.current ? 'bad' : 'default'}
              />
            </FormField>
            <FormField label={vi.auth.newPassword} error={props.errors?.password}>
              <TextInput
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                state={props.errors?.password ? 'bad' : 'default'}
              />
            </FormField>
            <FormField label={vi.auth.confirmPassword}>
              <TextInput
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </FormField>
          </div>
          <Button type="submit" variant="secondary" disabled={pwSending}>
            {pwSending ? 'Đang cập nhật…' : 'Cập nhật mật khẩu'}
          </Button>
        </form>
      </Panel>
    </>
  );
}
