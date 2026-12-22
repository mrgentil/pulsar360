"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";

/** Les animations s'effacent si le système demande moins de mouvement. */
export default function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
