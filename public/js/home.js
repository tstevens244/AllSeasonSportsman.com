// Brand carousel: arrow buttons and keyboard arrows scroll one "page" sideways.
for (const box of document.querySelectorAll('[data-carousel]')) {
  const track = box.querySelector('[data-track]');
  const prev = box.querySelector('[data-prev]');
  const next = box.querySelector('[data-next]');
  const step = () => Math.max(track.clientWidth - 60, 200);
  const update = () => {
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  };
  prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step(), behavior: 'smooth' }); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step(), behavior: 'smooth' }); }
  });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}
