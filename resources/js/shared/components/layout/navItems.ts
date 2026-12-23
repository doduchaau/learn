import { vi } from '@/lib/i18n';
import type { NavIconName } from '@/components/ui/Icons';

export type NavGroupKey = 'daily' | 'progress' | 'library' | 'system';

export interface NavItem {
  to: string;
  label: string;
  icon: NavIconName;
  group: NavGroupKey;
  /** Hiện trực tiếp ở thanh dưới trên điện thoại; các mục còn lại nằm trong nút Thêm. */
  primary?: boolean;
}

export const NAV_GROUP_ORDER: NavGroupKey[] = ['daily', 'progress', 'library', 'system'];

export const NAV_GROUP_LABEL: Record<NavGroupKey, string> = {
  daily: vi.navGroups.daily,
  progress: vi.navGroups.progress,
  library: vi.navGroups.library,
  system: vi.navGroups.system,
};

export const navItems: NavItem[] = [
  { to: 'today', label: vi.nav.today, icon: 'today', group: 'daily', primary: true },
  { to: 'review', label: vi.nav.review, icon: 'review', group: 'daily', primary: true },
  { to: 'learn', label: vi.nav.learn, icon: 'learn', group: 'daily', primary: true },
  { to: 'practice', label: vi.nav.practice, icon: 'practice', group: 'daily', primary: true },

  { to: 'roadmap', label: vi.nav.roadmap, icon: 'roadmap', group: 'progress' },
  { to: 'exam', label: vi.nav.exam, icon: 'exam', group: 'progress' },
  { to: 'mock', label: vi.nav.mock, icon: 'mock', group: 'progress' },
  { to: 'mistakes', label: vi.nav.mistakes, icon: 'mistakes', group: 'progress' },
  { to: 'stats', label: vi.nav.stats, icon: 'stats', group: 'progress' },

  { to: 'vocabulary', label: vi.nav.vocabulary, icon: 'vocabulary', group: 'library' },
  { to: 'grammar', label: vi.nav.grammar, icon: 'grammar', group: 'library' },
  { to: 'curate', label: vi.nav.curate, icon: 'curate', group: 'library' },

  { to: 'settings', label: vi.nav.settings, icon: 'settings', group: 'system' },
  { to: 'sources', label: vi.nav.sources, icon: 'sources', group: 'system' },
];
