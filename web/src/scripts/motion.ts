/**
 * Marca como `.is-in` las piezas [data-reveal] cuando entran en pantalla,
 * una sola vez. Sin IntersectionObserver o con movimiento reducido, todo
 * aparece directamente.
 */
const items = document.querySelectorAll<HTMLElement>('[data-reveal]');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (reduce || !('IntersectionObserver' in window)) {
  items.forEach((el) => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  items.forEach((el) => io.observe(el));
}

export {};
