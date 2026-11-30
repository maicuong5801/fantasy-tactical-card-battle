/* Shared one-time battle entrance: opponents first, then the local team. */
(() => {
  const DURATION_MS = 1500;
  const sessions = new WeakMap();

  function clearGrid(grid) {
    if (!grid) return;
    for (const fighter of grid.children) {
      fighter.classList.remove('battle-entry-slide-right', 'battle-entry-slide-left');
      fighter.style.removeProperty('animation-delay');
      fighter.style.removeProperty('animation-duration');
    }
  }

  function animateGrid(grid, direction, elapsed) {
    if (!grid) return;
    const className = direction === 'right' ? 'battle-entry-slide-right' : 'battle-entry-slide-left';
    for (const fighter of grid.children) {
      fighter.classList.remove(direction === 'right' ? 'battle-entry-slide-left' : 'battle-entry-slide-right');
      fighter.style.animationDuration = DURATION_MS + 'ms';
      fighter.style.animationDelay = '-' + Math.max(0, Math.min(DURATION_MS, elapsed)) + 'ms';
      fighter.classList.add(className);
    }
  }

  function sync(enemyGrid, ownGrid, battleKey) {
    if (!enemyGrid || !ownGrid) return;
    let session = sessions.get(enemyGrid);

    if (!battleKey) {
      if (session) {
        clearGrid(enemyGrid);
        clearGrid(session.ownGrid);
        sessions.delete(enemyGrid);
      document.body.classList.remove('battle-entry-menu-locked');
      }
      return;
    }

    if (!session || session.key !== battleKey) {
      if (session) clearGrid(session.ownGrid);
      clearGrid(enemyGrid);
      clearGrid(ownGrid);
      session = { key: battleKey, ownGrid, startedAt: Date.now(), completed: false };
      sessions.set(enemyGrid, session);
      document.body.classList.add('battle-entry-menu-locked');
      const refresh = () => {
        if (sessions.get(enemyGrid)?.key === battleKey) sync(enemyGrid, ownGrid, battleKey);
      };
      const unlockMenu = () => {
        if (sessions.get(enemyGrid)?.key === battleKey) {
          document.body.classList.remove('battle-entry-menu-locked');
        }
      };
      window.setTimeout(refresh, DURATION_MS + 20);
      window.setTimeout(refresh, DURATION_MS * 2 + 20);
      window.setTimeout(unlockMenu, DURATION_MS * 2 + 1020);
    }

    session.ownGrid = ownGrid;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      clearGrid(enemyGrid);
      clearGrid(ownGrid);
      session.completed = true;
      return;
    }
    if (session.completed) return;

    const elapsed = Date.now() - session.startedAt;
    if (elapsed < DURATION_MS) {
      animateGrid(enemyGrid, 'right', elapsed);
      clearGrid(ownGrid);
    } else if (elapsed < DURATION_MS * 2) {
      clearGrid(enemyGrid);
      animateGrid(ownGrid, 'left', elapsed - DURATION_MS);
    } else {
      clearGrid(enemyGrid);
      clearGrid(ownGrid);
      session.completed = true;
    }
  }

  window.FTCB_SYNC_BATTLE_ENTRY = sync;
})();
