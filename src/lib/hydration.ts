import { useSyncExternalStore } from "react";

/*
 * Built pages arrive prerendered, and main.tsx hydrates them: React adopts the HTML
 * already on screen instead of redrawing it. That only works if the first render in
 * the browser matches the build's render exactly. Anything that depends on the
 * visitor (a saved draft, today's date, a random reference, a motion preference)
 * must render the build's value first and switch to the real one straight after.
 */

const noSubscription = () => () => {};

/**
 * False at build time and during the render that adopts the prerendered HTML; true
 * from the next render on, and from the start for anything mounted later (in-app
 * navigation), so those never show the placeholder value at all.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}

let motionQuery: MediaQueryList | undefined;
const reducedMotionQuery = () =>
  (motionQuery ??= window.matchMedia?.("(prefers-reduced-motion: reduce)"));

/** The visitor's reduced-motion setting, kept live. Always false at build time. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = reducedMotionQuery();
      query?.addEventListener("change", onChange);
      return () => query?.removeEventListener("change", onChange);
    },
    () => reducedMotionQuery()?.matches ?? false,
    () => false,
  );
}
