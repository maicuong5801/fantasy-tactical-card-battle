/* A single entrance timeline per arena, including fighters replaced by a state update. */
(() => {
  const duration = 1500;
  const sessions = new WeakMap();

  function sync(enemy, own, key) {
    const view = enemy?.closest('.view');
    if (!view || !own) return;
    let session = sessions.get(enemy);
    if (!session || session.key !== key) {
      if (session) clearTimeout(session.timer);
      view.classList.remove('battle-entry-menu-locked');
      for (const grid of [enemy, own]) {
        for (const fighter of grid.children) {
          fighter.classList.remove('battle-entry-slide-right', 'battle-entry-slide-left');
          fighter.style.removeProperty('animation-delay');
        }
      }
      sessions.delete(enemy);
      if (!key) return;
      session = {key, start: performance.now(), seen: new WeakSet()};
      sessions.set(enemy, session);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      view.classList.add('battle-entry-menu-locked');
      session.timer = setTimeout(() => view.classList.remove('battle-entry-menu-locked'), duration * 2 + 1000);
    }
    if (!view.classList.contains('battle-entry-menu-locked')) return;
    const elapsed = performance.now() - session.start;
    for (const [grid, start, cls] of [[enemy, 0, 'battle-entry-slide-right'], [own, duration, 'battle-entry-slide-left']]) {
      if (elapsed >= start + duration) continue;
      for (const fighter of grid.children) {
        if (session.seen.has(fighter)) continue;
        session.seen.add(fighter);
        fighter.style.animationDelay = (start - elapsed) + 'ms';
        fighter.classList.add(cls);
        fighter.addEventListener('animationend', function finish(event) {
          if (event.target !== fighter || !event.animationName.startsWith('aetherbound-entry-')) return;
          fighter.removeEventListener('animationend', finish);
          fighter.classList.remove(cls);
          fighter.style.removeProperty('animation-delay');
        });
      }
    }
  }
  window.FTCB_SYNC_BATTLE_ENTRY = sync;
})();
