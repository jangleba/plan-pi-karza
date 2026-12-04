import { createPortal } from "react-dom";
import type { ReactNode } from "react";

/** Pełnoekranowa warstwa nad arkuszami (Sheet jest w body, więc nakładki kamery i analizy muszą być tam też, nad nim). */
export function Overlay({ children }: { children: ReactNode }) {
  return typeof document === "undefined" ? <>{children}</> : createPortal(children, document.body);
}
