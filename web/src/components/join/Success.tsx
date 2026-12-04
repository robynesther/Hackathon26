import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { relayout } from '~/lib/grid';
import CodeStep from '~/components/account/CodeStep';
import { join as J } from './copy';
import { Arrow } from './ui';
import Stamp from './Stamp';

interface Props {
  kind: 'student' | 'club';
  email: string;
  onBack: () => void;
}

/**
 * Final del alta. Estudiante: sello DENTRO y el código para activar la cuenta
 * en la misma pantalla. Club: sello RECIBIDA y qué pasa ahora.
 */
export default function Success({ kind, email, onBack }: Props) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
    relayout();
  }, [active]);

  const enter = reduce ? false : { opacity: 0, y: 12 };
  const t = { duration: 0.3, ease: [0.16, 1, 0.3, 1] as const };

  if (kind === 'club') {
    return (
      <motion.div className="jok" initial={enter} animate={{ opacity: 1, y: 0 }} transition={t}>
        <div className="jok__head">
          <h2 ref={heading} tabIndex={-1}>
            {J.okClubH}
          </h2>
          <Stamp text={J.okClubStamp} />
        </div>
        <p className="lead">{J.okClubText(email)}</p>
        <p>{J.okClubMore}</p>
        <div className="ctas">
          <a className="btn btn--ink" href="/clubs">
            {J.goClubs} <Arrow />
          </a>
        </div>
      </motion.div>
    );
  }

  if (active) {
    return (
      <motion.div className="jok" initial={enter} animate={{ opacity: 1, y: 0 }} transition={t}>
        <div className="jok__head">
          <h2 ref={heading} tabIndex={-1}>
            {J.activatedH}
          </h2>
          <Stamp text={J.okStamp} />
        </div>
        <p className="lead">{J.activatedText}</p>
        <div className="ctas">
          <a className="btn btn--red" href="/mi-sea">
            {J.goMySea} <Arrow />
          </a>
          <a className="btn btn--ink" href="/eventos">
            {J.goEvents}
          </a>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div className="jok" initial={enter} animate={{ opacity: 1, y: 0 }} transition={t}>
      <div className="jok__head">
        <h2 ref={heading} tabIndex={-1}>
          {J.okStudentH}
        </h2>
        <Stamp text={J.okStamp} />
      </div>
      <p className="lead">{J.okStudentText(email)}</p>
      <CodeStep idPrefix="join" autoFocus={false} submitLabel={J.activate} onDone={() => setActive(true)} />
      <button type="button" className="linkbtn small" onClick={onBack}>
        {J.wrongEmail}
      </button>
    </motion.div>
  );
}
