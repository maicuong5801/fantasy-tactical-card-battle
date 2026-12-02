(() => {
  'use strict';

  const scriptUrl = new URL(document.currentScript.src);
  const assetRoot = new URL('./creatures/', scriptUrl);
  const frames = {
    slime: [232, 172],
    spider: [370, 250],
    straw: [333, 300],
    golem: [330, 291],
    goblin: [290, 284],
    leviathant: [382, 283],
    kindora: [410, 304],
    slattern: [402, 295]
  };
  const sprites = new Map();

  function source(id, tier) {
    const folder = tier === 'elite' ? 'elite' : tier === 'boss' ? 'boss' : 'normal';
    const url = new URL(folder + '/' + id + '.webp', assetRoot);
    url.search = scriptUrl.search;
    return url.href;
  }

  function load(id, tier, refresh) {
    const url = source(id, tier);
    if (sprites.has(url)) return sprites.get(url);

    const image = new Image();
    const sprite = { image, status: 'loading' };
    sprites.set(url, sprite);
    image.onload = () => {
      sprite.status = 'ready';
      refresh();
    };
    image.onerror = () => {
      sprite.status = 'error';
      refresh();
    };
    image.src = url;
    return sprite;
  }

  function paint(context, { id, tier, x, baseline, size, time, attack }, refresh) {
    const { image, status } = load(id, tier, refresh);
    if (status !== 'ready') return status;

    const [maxWidth, maxHeight] = frames[id];
    const fit = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
    const width = image.naturalWidth * fit;
    const height = image.naturalHeight * fit;
    const pulse = Math.sin(time * 1.7) * .012;
    const slime = id === 'slime';

    context.save();
    context.translate(x + (slime ? 0 : attack * 10 * size), baseline);
    context.scale(
      size * (1 + (slime ? pulse + attack * .09 : pulse * .25)),
      size * (1 - pulse - attack * (slime ? .12 : .025))
    );
    if (!slime) context.rotate(attack * .035);
    context.drawImage(image, -width / 2, -height, width, height);
    context.restore();
    return status;
  }

  window.CreatureSprites = { source, paint };
})();
