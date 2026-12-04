import { createContext, useContext, type RefObject } from "react";
import { useScroll } from "framer-motion";

/* Scroll offsets read as "[target edge] [viewport edge]", so motion is a pure
   function of scroll position: it plays going down and rewinds going up. */
export type ScrollOffset = NonNullable<Parameters<typeof useScroll>[0]>["offset"];

/** Pages that scroll inside their own panel (the case studies) hand that panel down here,
    so scroll-scrubbed motion reads the panel's scroll instead of the window's. */
export const ScrollContainerContext = createContext<RefObject<HTMLElement | null> | null>(null);

/** useScroll, measured against the nearest scroll panel when there is one. */
export function useScrollProgress(target: RefObject<HTMLElement | null>, offset?: ScrollOffset) {
  const container = useContext(ScrollContainerContext);
  return useScroll({ target, offset, container: container ?? undefined });
}
