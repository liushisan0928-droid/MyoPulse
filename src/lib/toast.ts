/** 极简 toast store（Sonner 语义）：模块级 toast() 随处调用，<Toaster/> 单点挂载。 */
export interface ToastItem {
  id: number;
  text: string;
  kind: 'ok' | 'warn' | 'error';
}

type Listener = () => void;

let toasts: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getToasts(): ToastItem[] {
  return toasts;
}

export function toast(text: string, kind: ToastItem['kind'] = 'ok'): number {
  const id = nextId++;
  toasts = [...toasts.slice(-2), { id, text, kind }];
  emit();
  return id;
}

export function dismissToast(id: number): void {
  toasts = toasts.filter((item) => item.id !== id);
  emit();
}