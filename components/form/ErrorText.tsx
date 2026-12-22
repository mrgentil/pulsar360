"use client";

import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

/** Message d'erreur animé, pour les groupes de champs sans Field. */
export default function ErrorText({ id, message, className }: { id?: string; message?: string; className?: string }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p
          id={id}
          role="alert"
          className={cn("text-sm text-danger", className)}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
