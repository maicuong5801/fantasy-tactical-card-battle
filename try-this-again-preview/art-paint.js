'use strict';

// The rig caches the painted sprites. Keep the brush independent of their
// canvas size, transform and attachment points.
const ArtPaint = (() => {
  function bounds(points) {
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }

  function path(context, points) {
    context.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
  }

  function outline(context, color, width) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineJoin = 'round';
    context.lineCap = 'round';
    context.stroke();
  }

  function surface(context, box, colors, material = 'matte') {
    const [x, y, right, bottom] = box;
    const width = right - x;
    const height = bottom - y;
    const metal = material === 'metal';
    const gradient = context.createLinearGradient(
      x, y, x + width * (metal ? .92 : .65), bottom
    );

    colors.forEach((color, index) => {
      const stop = index / Math.max(1, colors.length - 1);
      gradient.addColorStop(stop, color);
    });
    context.fillStyle = gradient;
    context.fill();

    if (width < 7 || height < 7 || colors.length === 1) return;
    context.save();
    context.clip();

    // Broken planes sit inside the original ink edge, with the light at the upper left.
    const facet = new Path2D();
    facet.moveTo(x, y);
    facet.lineTo(right, y);
    facet.lineTo(x + width * .68, y + height * .29);
    facet.lineTo(x + width * .31, y + height * .39);
    facet.lineTo(x, y + height * .68);
    facet.closePath();
    context.fillStyle = metal ? '#f4e8cb26' : '#e5d1ab16';
    context.fill(facet);

    let seed = (x * 137 + y * 59 + 71) | 0;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const marks = Math.floor(width * height * (metal ? .075 : .14));
    for (let i = 0; i < marks; i++) {
      const light = random() > .48;
      if (metal) context.fillStyle = light ? '#eee2c51c' : '#25292a16';
      else context.fillStyle = light ? '#f0d9ad26' : '#32271e20';
      context.fillRect(x + random() * width, y + random() * height, 1 + random(), 1);
    }
    context.restore();
  }

  function polygon(context, points, colors, ink, width, material = 'matte') {
    const box = bounds(points);
    context.save();
    path(context, points);
    surface(context, box, colors, material);
    if (material === 'metal' && width > 1.8) {
      const [, top, , bottom] = box;
      context.save();
      context.clip();
      context.beginPath();
      points.forEach(([x, y], i) => {
        const [previousX, previousY] = points.at(i - 1);
        if ((y + previousY) / 2 > top + (bottom - top) * .46) return;
        context.moveTo(previousX, previousY);
        context.lineTo(x, y);
      });
      outline(context, '#f5e7c45c', width + 2.5);
      context.restore();
    }
    path(context, points);
    outline(context, ink, width);
    context.restore();
  }

  function silhouette(context, commands, box, colors, ink, width, material = 'matte') {
    const path = new Path2D(commands);
    const [x, y, right, bottom] = box;
    context.save();
    context.clip(path);
    context.beginPath();
    context.rect(x, y, right - x, bottom - y);
    surface(context, box, colors, material);
    context.restore();
    context.save();
    context.strokeStyle = ink;
    context.lineWidth = width;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.stroke(path);
    context.restore();
  }

  function layer(width, height, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d'));
    return canvas;
  }

  function line(context, commands, color, width = 1.8) {
    context.save();
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.stroke(new Path2D(commands));
    context.restore();
  }

  return { surface, polygon, outline, silhouette, layer, line };
})();
