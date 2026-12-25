"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { LP_EASE } from "@/components/MotionProvider";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

/** Fades and lifts content into view once as it scrolls into the viewport. */
export function Reveal({ children, delay = 0, y = 18, className }: RevealProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, delay, ease: LP_EASE }}
    >
      {children}
    </motion.div>
  );
}
