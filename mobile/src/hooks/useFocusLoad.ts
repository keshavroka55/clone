import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";

/**
 * Runs `load` every time the screen gains focus (so lists are fresh after
 * returning from a form) and exposes pull-to-refresh state.
 */
export function useFocusLoad(load: () => Promise<unknown> | void) {
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void load();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  return { refreshing, refresh };
}
