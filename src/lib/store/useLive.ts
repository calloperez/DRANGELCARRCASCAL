"use client";

import { useCallback, useEffect, useState } from "react";
import { onStoreChange } from "./db";

/**
 * Carga datos del almacenamiento y los recarga cuando cambia alguno de los
 * almacenes indicados. Devuelve undefined mientras carga.
 */
export function useLive<T>(load: () => Promise<T>, stores: string[], deps: unknown[] = []) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps);

  useEffect(() => {
    let alive = true;
    const go = () =>
      run()
        .then((d) => alive && (setData(d), setError(null)))
        .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "No se pudieron cargar los datos"));
    go();
    const off = onStoreChange((s) => {
      if (stores.includes(s)) go();
    });
    return () => {
      alive = false;
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, stores.join(",")]);

  return { data, error, loading: data === undefined && !error };
}
