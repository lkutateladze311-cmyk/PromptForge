import { createContext, useContext, useState } from "react";
export const AppState = createContext(null);
export const useApp = () => useContext(AppState);
export function useTask() {
  const { notify } = useApp(),
    [busy, set] = useState(false);
  return [
    busy,
    async (task) => {
      if (busy) return;
      set(true);
      try {
        await task();
      } catch (e) {
        notify(e.message, true);
      } finally {
        set(false);
      }
    },
  ];
}
