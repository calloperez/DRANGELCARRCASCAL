"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Renderiza ventanas y avisos sobre toda la página (fuera de tarjetas con desenfoque). */
export function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? createPortal(children, document.body) : null;
}
