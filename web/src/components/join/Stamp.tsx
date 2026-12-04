import { motion, useReducedMotion } from 'motion/react';

/**
 * El sello rojo del final (.stamp del design system): cae grande, se aplasta
 * un poco contra el papel y se queda girado. Con movimiento reducido, ya está.
 */
export default function Stamp({ text }: { text: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      className="stamp jstamp"
      aria-hidden="true"
      initial={reduce ? false : { scale: 2.1, opacity: 0, rotate: -18 }}
      animate={{ scale: [2.1, 0.94, 1], opacity: [0, 1, 1], rotate: [-18, -7, -8] }}
      transition={reduce ? { duration: 0 } : { duration: 0.34, times: [0, 0.72, 1], ease: [0.16, 1, 0.3, 1], delay: 0.12 }}
    >
      {text}
    </motion.span>
  );
}
