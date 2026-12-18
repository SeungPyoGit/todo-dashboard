import { describe, expect, it, vi } from 'vitest';
import { createSafeStorage } from './storage';

function brokenStorage(): Storage {
  const error = new DOMException('quota exceeded', 'QuotaExceededError');
  return {
    length: 0,
    clear: vi.fn(),
    key: vi.fn(),
    getItem: vi.fn(() => {
      throw error;
    }),
    setItem: vi.fn(() => {
      throw error;
    }),
    removeItem: vi.fn(() => {
      throw error;
    }),
  };
}

describe('createSafeStorage', () => {
  it('정상 저장소에서는 그대로 읽고 쓴다', () => {
    const onError = vi.fn();
    const storage = createSafeStorage(onError, () => localStorage);
    storage.setItem('k', 'v');
    expect(storage.getItem('k')).toBe('v');
    storage.removeItem('k');
    expect(storage.getItem('k')).toBeNull();
    expect(onError).not.toHaveBeenCalled();
  });

  it('쓰기 실패를 던지지 않고 onError로 알린다', () => {
    const onError = vi.fn();
    const storage = createSafeStorage(onError, brokenStorage);
    expect(() => storage.setItem('k', 'v')).not.toThrow();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(DOMException);
  });

  it('읽기 실패면 null을 돌려주고 onError로 알린다', () => {
    const onError = vi.fn();
    const storage = createSafeStorage(onError, brokenStorage);
    expect(storage.getItem('k')).toBeNull();
    expect(() => storage.removeItem('k')).not.toThrow();
    expect(onError).toHaveBeenCalledTimes(2);
  });
});
