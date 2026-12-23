import { readStoredLang } from '@/lib/language';
import { Panel } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LinkButton } from '@/components/ui/LinkButton';
import { vi } from '@/lib/i18n';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <Panel>
        <EmptyState
          title="Không có trang này"
          description="Đường dẫn sai hoặc trang đã đổi tên."
          action={<LinkButton to={`/${readStoredLang()}/today`}>{vi.nav.today}</LinkButton>}
        />
      </Panel>
    </div>
  );
}
