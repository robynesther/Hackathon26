import { type ReactNode, useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';

interface Props {
  children: ReactNode;
  /** Grados máximos de giro. */
  max?: number;
  className?: string;
}

/**
 * La carta se despega de la pared: sigue al puntero en 3D, deja su sombra
 * dura en la pared (al lado contrario de la luz) y una banda de brillo de
 * bordes duros cruza la superficie. En reposo vuelve a caer sobre la retícula.
 *
 * Expone a sus hijos `--px` / `--py` (0–1, posición de la luz) y `--lift`
 * (0–1) para que cada cara pinte su brillo y su paralaje.
 */
export function Tilt({ children, max = 14, className }: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [lifted, setLifted] = useState(false);

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 220, damping: 22, mass: 0.6 };
  const sx = useSpring(px, spring);
  const sy = useSpring(py, spring);
  const lift = useSpring(0, { stiffness: 300, damping: 26 });

  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const rotateX = useTransform(sy, [0, 1], [max * 0.8, -max * 0.8]);
  // La sombra cae al lado contrario de la luz y crece al despegarse.
  const shadowX = useTransform(() => (10 + (0.5 - sx.get()) * 18) * lift.get());
  const shadowY = useTransform(() => (10 + (0.5 - sy.get()) * 18) * lift.get());
  const scale = useTransform(lift, [0, 1], [1, 1.035]);
  const vars = useMotionTemplate`${sx}`;
  const varsY = useMotionTemplate`${sy}`;

  const move = (e: React.PointerEvent) => {
    if (reduce) return;
    const r = ref.current!.getBoundingClientRect();
    px.set(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
    py.set(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));
  };
  const enter = (e: React.PointerEvent) => {
    if (reduce) return;
    setLifted(true);
    lift.set(1);
    move(e);
  };
  const leave = () => {
    setLifted(false);
    lift.set(0);
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <div
      ref={ref}
      className={`tilt ${className ?? ''}`}
      data-lifted={lifted || undefined}
      onPointerEnter={enter}
      onPointerMove={move}
      onPointerLeave={leave}
      onPointerCancel={leave}
    >
      <motion.div className="tilt__shadow" aria-hidden="true" style={{ x: shadowX, y: shadowY, opacity: lift }} />
      <motion.div
        className="tilt__body"
        style={{ rotateX, rotateY, scale, '--px': vars, '--py': varsY, '--lift': lift } as never}
      >
        {children}
      </motion.div>
    </div>
  );
}
