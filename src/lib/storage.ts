/**
 * 저장소 인터페이스. 지금은 localStorage, 이후 IndexedDB나 서버 동기화로 바꿀 때
 * 이 파일만 교체하면 스토어와 UI는 그대로 둘 수 있다.
 */
import type { StateStorage } from 'zustand/middleware';

export const STORAGE_KEY = 'todo-dashboard:v1';

export type StorageErrorHandler = (error: unknown) => void;

/**
 * 쓰기 실패(용량 초과 등)를 삼키고 onError로 알리는 StateStorage.
 * 저장에 실패해도 메모리 상태는 유지된다 (PRD 비기능 요구사항: 데이터 안정성).
 */
export function createSafeStorage(
  onError: StorageErrorHandler,
  backend: () => Storage = () => localStorage,
): StateStorage {
  return {
    getItem: (name) => {
      try {
        return backend().getItem(name);
      } catch (error) {
        onError(error);
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        backend().setItem(name, value);
      } catch (error) {
        onError(error);
      }
    },
    removeItem: (name) => {
      try {
        backend().removeItem(name);
      } catch (error) {
        onError(error);
      }
    },
  };
}
