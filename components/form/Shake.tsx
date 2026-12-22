"use client";

import { useEffect, type ReactNode } from "react";
import { useAnimate, useReducedMotion } from "motion/react";

/** Secoue légèrement son contenu à chaque envoi refusé. */
export default function Shake({ trigger, children, className }: { trigger: number; children: ReactNode; className?: string }) {
  const [scope, animate] = useAnimate();
  const reduce = useReducedMotion();
  useEffect(() => {
    if (trigger && !reduce) animate(scope.current, { x: [0, -6, 6, -4, 4, 0] }, { duration: 0.32 });
  }, [trigger, reduce, animate, scope]);
  return (
    <div ref={scope} className={className}>
      {children}
    </div>
  );
}
