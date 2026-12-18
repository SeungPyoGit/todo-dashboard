import { useEffect, useSyncExternalStore } from 'react';
import type { ThemePreference } from '@/types';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribeSystem(callback: () => void) {
  const mq = window.matchMedia(DARK_QUERY);
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

const getSystemDark = () => window.matchMedia(DARK_QUERY).matches;

export type ResolvedTheme = 'light' | 'dark';

export function resolveTheme(preference: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (preference === 'system') return systemDark ? 'dark' : 'light';
  return preference;
}

/** 다음 테마: 시스템 → 라이트 → 다크 → 시스템 */
export function nextTheme(current: ThemePreference): ThemePreference {
  return current === 'system' ? 'light' : current === 'light' ? 'dark' : 'system';
}

/**
 * 다크 모드 적용 (F-14): 시스템 설정을 따르되 수동으로 고른 값이 있으면 그것을 쓴다.
 * <html>에 .dark 클래스를 붙이고, 시스템 설정이 바뀌면 즉시 반영한다.
 */
export function useApplyTheme(preference: ThemePreference): ResolvedTheme {
  const systemDark = useSyncExternalStore(subscribeSystem, getSystemDark, () => false);
  const resolved = resolveTheme(preference, systemDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolved === 'dark');
    root.style.colorScheme = resolved;
  }, [resolved]);

  return resolved;
}
