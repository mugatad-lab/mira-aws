"use client";

import { useEffect, useRef } from "react";

export function PointerEventsGuard(): null {
  const observerRef = useRef<MutationObserver | null>(null);

  useEffect(() => {
    const targetElements: HTMLElement[] = [
      document.body,
      document.documentElement,
    ];

    const restorePointerEvents = () => {
      for (const el of targetElements) {
        try {
          const inline = el.style?.pointerEvents;
          const hasClass = el.classList?.contains("pointer-events-none");
          if (inline === "none") {
            el.style.pointerEvents = "";
          }
          if (hasClass) {
            el.classList.remove("pointer-events-none");
          }
        } catch {}
      }
    };

    // Initial pass in case something already set it
    restorePointerEvents();

    // Observe changes to attributes that might toggle pointer-events
    const observer = new MutationObserver(() => {
      restorePointerEvents();
    });

    for (const el of targetElements) {
      try {
        observer.observe(el, { attributes: true, attributeFilter: ["style", "class"] });
      } catch {}
    }

    observerRef.current = observer;

    // Fallback timer in case something toggles after animations
    const timers: number[] = [];
    const scheduleSweeps = () => {
      [50, 150, 300, 600].forEach((ms) => {
        const id = window.setTimeout(restorePointerEvents, ms);
        timers.push(id);
      });
    };

    scheduleSweeps();

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      observerRef.current?.disconnect();
    };
  }, []);

  return null;
}

export default PointerEventsGuard;


