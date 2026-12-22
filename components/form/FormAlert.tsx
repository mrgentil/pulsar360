"use client";

import { AnimatePresence, motion } from "motion/react";

/** Erreur renvoyée par le serveur, sous le formulaire. */
export default function FormAlert({ message }: { message?: string }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p
          role="alert"
          className="rounded-[10px] border border-danger/25 bg-danger/5 px-3.5 py-2.5 text-danger"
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
