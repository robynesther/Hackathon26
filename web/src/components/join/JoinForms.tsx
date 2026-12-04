/**
 * /unirme: dos caminos («Soy estudiante» y «Tengo un club») como pestañas de
 * react-aria, un formulario real que funciona sin JS (POST a la API) y, con
 * JS, validación, resumen de errores, reintento y pantalla final con sello.
 *
 * URL: `?club=1` abre la pestaña de club; `?clubs=club-upm,club-uc3m`
 * marca esos clubs en el formulario de estudiante.
 */
import { useEffect, useRef, useState, type Key } from 'react';
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components';
import { motion, useReducedMotion } from 'motion/react';
import { relayout } from '~/lib/grid';
import { join as J } from './copy';
import { place, useHydrated } from './ui';
import type { ClubValues, StudentValues } from './validate';
import type { ClubOption, UniOption } from './types';
import StudentForm from './StudentForm';
import ClubForm from './ClubForm';
import Success from './Success';
import '~/lib/auth/global';
import './join.css';

interface Props {
  universities: UniOption[];
  clubs: ClubOption[];
  /** Base de la API o `undefined` (desarrollo, sin envío sin JS). */
  apiUrl?: string;
}

type TabKey = 'student' | 'club';
type Done = { kind: TabKey; email: string } | null;

const emptyStudent: StudentValues = { fullName: '', email: '', universityId: '', studies: '', clubIds: [], unsure: false, consent: false };
const emptyClub: ClubValues = {
  clubName: '',
  universityId: '',
  universityOther: '',
  leadName: '',
  leadEmail: '',
  members: '',
  instagram: '',
  website: '',
  pitch: '',
  consent: false,
};

const EASE = [0.16, 1, 0.3, 1] as const;

export default function JoinForms({ universities, clubs, apiUrl }: Props) {
  const hydrated = useHydrated();
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<TabKey>('student');
  const [student, setStudent] = useState(emptyStudent);
  const [club, setClub] = useState(emptyClub);
  const [done, setDone] = useState<Done>(null);
  const switched = useRef(false);
  const formTop = useRef<HTMLDivElement>(null);

  const action = (path: string) => (apiUrl ? `${apiUrl}${path}` : '#');

  // La URL manda al llegar (el HTML estático no conoce la query).
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.get('club') === '1') setTab('club');
    const pre = (q.get('clubs') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter((id) => clubs.some((c) => c.id === id));
    if (pre.length) setStudent((s) => ({ ...s, clubIds: pre }));
  }, [clubs]);

  useEffect(relayout, [tab, done]);

  const onTab = (k: Key) => {
    const next = k as TabKey;
    if (next === tab) return;
    switched.current = true;
    setTab(next);
    const u = new URL(location.href);
    if (next === 'club') u.searchParams.set('club', '1');
    else u.searchParams.delete('club');
    history.replaceState(history.state, '', u);
  };

  const finish = (kind: TabKey) => (email: string) => {
    setDone({ kind, email });
    formTop.current?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  };

  const dir = tab === 'club' ? 1 : -1;
  const enter = switched.current && !reduce ? { opacity: 0, x: dir * 20 } : false;

  return (
    <div className="blk snap join gi" ref={formTop} style={place({ x: '7/17', y: '1/2', x12: '5/13', y12: '1/2' })}>
      {done ? (
        <Success
          kind={done.kind}
          email={done.email}
          onBack={() => {
            setDone(null);
            requestAnimationFrame(() => document.getElementById(done.kind === 'student' ? 's-email' : 'c-leadEmail')?.focus());
          }}
        />
      ) : (
        <Tabs selectedKey={tab} onSelectionChange={onTab} className="jt">
          <TabList aria-label={J.tabsLabel} className="jt__list">
            <Tab id="student" className="jt__tab">
              <b>{J.tabStudent}</b>
              <span>{J.tabStudentHint}</span>
            </Tab>
            <Tab id="club" className="jt__tab">
              <b>{J.tabClub}</b>
              <span>{J.tabClubHint}</span>
            </Tab>
          </TabList>
          <TabPanel id="student" className="jt__panel">
            <motion.div initial={enter} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28, ease: EASE }}>
              <StudentForm
                values={student}
                onChange={setStudent}
                universities={universities}
                clubs={clubs}
                action={action('/members')}
                hydrated={hydrated}
                onDone={finish('student')}
              />
            </motion.div>
          </TabPanel>
          <TabPanel id="club" className="jt__panel">
            <motion.div initial={enter} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28, ease: EASE }}>
              <ClubForm values={club} onChange={setClub} universities={universities} action={action('/clubs')} hydrated={hydrated} onDone={finish('club')} />
            </motion.div>
          </TabPanel>
        </Tabs>
      )}

      {/* Sin JS no hay pestañas: el formulario de club va debajo. Con JS desaparece al hidratar. */}
      {!hydrated && (
        <div className="join__nojs">
          <h2 className="h4">{J.noJsClubH}</h2>
          <ClubForm idPrefix="nj" values={club} onChange={setClub} universities={universities} action={action('/clubs')} hydrated={false} onDone={() => undefined} />
        </div>
      )}
    </div>
  );
}
