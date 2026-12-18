import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { App } from '@/app/App';
import { createInitialState, useTodoStore, type TodoStoreState } from '@/store/useTodoStore';

/** 저장소와 스토어를 비우고(필요하면 상태를 심고) App을 렌더링한다 */
export function renderApp(state: Partial<TodoStoreState> = {}) {
  localStorage.clear();
  toast.dismiss(); // 앞 테스트의 토스트가 Sonner 전역 상태에 남지 않게 한다
  useTodoStore.setState({ ...createInitialState(), ...state });
  const user = userEvent.setup();
  return { user, ...render(<App />) };
}

export const store = () => useTodoStore.getState();
