/* =========================================================================
   Hackathon AWS x SEA · comportamiento v1.0
   1. Retícula: cada bloque .snap mide casillas enteras y la cuadrícula de
      fondo arranca en el borde de la columna (en móvil).
   2. Módulos (.trk): un número enseña su módulo en el panel.
   3. Entrada (.ticket): la checklist recuerda lo marcado.
   4. Cuenta atrás (.clock[data-until]).
   Sin dependencias. Cárgalo con defer.
   ========================================================================= */
(() => {
  const root = document.documentElement;
  const page = document.querySelector('.page');

  /* 1. Retícula ---------------------------------------------------------- */
  if (page) {
    let raf = 0, busy = false;
    const unit = () => parseFloat(getComputedStyle(root).getPropertyValue('--u')) || 48;
    const cells = (h, u) => Math.max(1, Math.ceil((h - 0.5) / u)) * u;

    const layout = () => {
      if (busy) return;
      busy = true;
      const u = unit();
      const wide = matchMedia('(min-width: 816px)').matches;

      // En móvil la columna no mide casillas enteras: alinea la cuadrícula con su borde.
      const col = page.querySelector('.col');
      if (col && !wide) {
        const left = col.getBoundingClientRect().left - page.getBoundingClientRect().left;
        root.style.setProperty('--gx', `${left % u}px`);
      } else {
        root.style.removeProperty('--gx');
      }

      // Alturas a casillas enteras: medir todo, luego escribir todo.
      const snaps = [...page.querySelectorAll('.snap')];
      page.classList.add('is-measuring');
      snaps.forEach((el) => { el.style.minHeight = ''; });
      const hs = snaps.map((el) => el.getBoundingClientRect().height);
      snaps.forEach((el, i) => { el.style.minHeight = `${cells(hs[i], u)}px`; });
      page.classList.remove('is-measuring');

      // Filas de las rejillas a casillas enteras.
      page.querySelectorAll('.grid').forEach((g) => {
        g.style.gridTemplateRows = '';
        if (!wide) return;
        const rows = getComputedStyle(g).gridTemplateRows.split(' ').map(parseFloat).filter((n) => n > 0);
        if (rows.some((h) => Math.abs(h / u - Math.round(h / u)) > 0.01)) {
          g.style.gridTemplateRows = rows.map((h) => `${cells(h, u)}px`).join(' ');
        }
      });

      // La página entera también: el pie acaba en una línea.
      page.style.minHeight = '';
      page.style.minHeight = `${cells(page.getBoundingClientRect().height, u)}px`;
      busy = false;
    };

    const queue = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); };
    layout();
    addEventListener('resize', queue);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
    if ('ResizeObserver' in window) new ResizeObserver(queue).observe(page);
    page.addEventListener('toggle', queue, true); // <details> que se abren
    window.seaLayout = queue;
  }

  /* 2. Módulos ----------------------------------------------------------- */
  document.querySelectorAll('.trk').forEach((w) => {
    const bs = [...w.querySelectorAll('.trk__b')];
    const ds = [...w.querySelectorAll('.trk__d')];
    let pinned = null;
    const show = (i) => {
      if (i == null) w.removeAttribute('data-a'); else w.dataset.a = i;
      bs.forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.i === String(i))));
      ds.forEach((d) => d.classList.toggle('is-on', d.dataset.i === String(i)));
    };
    bs.forEach((b) => {
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('mouseenter', () => show(b.dataset.i));
      b.addEventListener('focus', () => show(b.dataset.i));
      b.addEventListener('click', () => { pinned = b.dataset.i; show(pinned); });
    });
    w.addEventListener('mouseleave', () => { if (!w.contains(document.activeElement)) show(pinned); });
    w.addEventListener('keydown', (e) => {
      const k = bs.indexOf(document.activeElement);
      if (k < 0) return;
      const next = e.key === 'ArrowRight' ? k + 1 : e.key === 'ArrowLeft' ? k - 1 : null;
      if (next == null) return;
      e.preventDefault();
      bs[(next + bs.length) % bs.length].focus();
    });
  });

  /* 3. Entrada ----------------------------------------------------------- */
  document.querySelectorAll('.ticket').forEach((t) => {
    const key = t.dataset.store || 'sea-ticket';
    const boxes = [...t.querySelectorAll('input[type="checkbox"][data-k]')];
    const out = t.querySelector('[data-done]');
    let st = {};
    try { st = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { st = {}; }
    const upd = () => { if (out) out.textContent = boxes.filter((b) => b.checked).length; };
    boxes.forEach((b) => {
      b.checked = !!st[b.dataset.k];
      b.addEventListener('change', () => {
        st[b.dataset.k] = b.checked;
        try { localStorage.setItem(key, JSON.stringify(st)); } catch (e) { /* sin almacenamiento */ }
        upd();
      });
    });
    upd();
  });

  /* 4. Cuenta atrás ------------------------------------------------------ */
  document.querySelectorAll('.clock[data-until]').forEach((el) => {
    const end = new Date(el.dataset.until).getTime();
    const done = el.dataset.done || '¡Ya ha empezado!';
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const s = Math.floor((end - Date.now()) / 1000);
      if (!(s > 0)) { el.textContent = done; return false; }
      const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
      el.innerHTML = (d ? `${d}<small>d</small>` : '') + `${pad(h)}<small>h</small>${pad(m)}<small>min</small>`;
      return true;
    };
    if (tick()) { const id = setInterval(() => { if (!tick()) clearInterval(id); }, 15000); }
  });
})();
