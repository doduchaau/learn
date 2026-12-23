import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// Giao diện gọi @inertiajs/react ở khắp nơi; test không có máy chủ nên dùng bản giả.
vi.mock('@inertiajs/react', async () => (await import('./inertia')).inertiaMock);

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

// jsdom không có hai thứ này, mà giao diện có dùng.
if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

// jsdom có scrollTo nhưng chỉ in lời than phiền.
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = vi.fn();
}

Object.defineProperty(window, 'speechSynthesis', {
  writable: true,
  value: { speak: vi.fn(), cancel: vi.fn(), getVoices: () => [] },
});

class FakeUtterance {
  lang = '';
  rate = 1;
  constructor(public text: string) {}
}
(window as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = FakeUtterance;
