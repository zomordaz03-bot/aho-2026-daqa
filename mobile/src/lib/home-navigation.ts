export { mainHomeSearch } from "../../../shared/home-navigation";

const listeners = new Set<() => void>();
export function subscribeHomePress(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function notifyHomePress() {
  listeners.forEach((listener) => listener());
}