// Draws short electricity bolts that trail the mouse and fade out behind it.
(function () {
  // Skip touch screens, and visitors who ask their system for less motion.
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  var TRAIL_MS = 320;    // how long a bolt lingers behind the mouse
  var FLICKER_MS = 45;   // how often the bolt takes a new shape
  var STEP_PX = 14;      // distance between kinks
  var JITTER_PX = 9;     // how far a kink strays from the mouse path

  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext('2d');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999';
  document.body.appendChild(canvas);

  var trail = [];
  var bolts = [];
  var lastShape = 0;
  var running = false;

  function resize() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * ratio;
    canvas.height = window.innerHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function jitter(size) {
    return (Math.random() - 0.5) * 2 * size;
  }

  // Resample the mouse path at even steps, so fast and slow moves look alike.
  function samplePath() {
    var points = [trail[trail.length - 1]];
    var last = points[0];
    for (var i = trail.length - 2; i >= 0; i--) {
      var target = trail[i];
      var distance = Math.hypot(target.x - last.x, target.y - last.y);
      while (distance >= STEP_PX) {
        var t = STEP_PX / distance;
        last = {
          x: last.x + (target.x - last.x) * t,
          y: last.y + (target.y - last.y) * t,
          time: last.time + (target.time - last.time) * t
        };
        points.push(last);
        distance -= STEP_PX;
      }
    }
    return points;
  }

  function strand(path, spread) {
    return path.map(function (p, i) {
      // The first point stays on the mouse.
      var size = i === 0 ? 0 : spread;
      return { x: p.x + jitter(size), y: p.y + jitter(size), time: p.time };
    });
  }

  function branch(from) {
    var angle = Math.random() * Math.PI * 2;
    var points = [from];
    var steps = 2 + Math.floor(Math.random() * 3);
    for (var i = 1; i <= steps; i++) {
      var prev = points[i - 1];
      angle += jitter(0.7);
      points.push({
        x: prev.x + Math.cos(angle) * 10,
        y: prev.y + Math.sin(angle) * 10,
        time: from.time
      });
    }
    return points;
  }

  function reshape() {
    var path = samplePath();
    bolts = [];
    if (path.length < 2) return;
    var main = strand(path, JITTER_PX);
    bolts.push({ points: main, width: 2 });
    bolts.push({ points: strand(path, JITTER_PX * 1.8), width: 1 });
    for (var i = 1; i < main.length; i++) {
      if (Math.random() < 0.22) bolts.push({ points: branch(main[i]), width: 1 });
    }
  }

  function drawBolt(bolt, now) {
    for (var i = 1; i < bolt.points.length; i++) {
      var a = bolt.points[i - 1];
      var b = bolt.points[i];
      var life = 1 - (now - b.time) / TRAIL_MS;
      if (life <= 0) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      // Wide blue glow, then a bright core on top.
      ctx.strokeStyle = 'rgba(38, 120, 255, ' + 0.35 * life + ')';
      ctx.lineWidth = bolt.width * 5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(70, 160, 255, ' + 0.8 * life + ')';
      ctx.lineWidth = bolt.width * 2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(240, 250, 255, ' + life + ')';
      ctx.lineWidth = bolt.width * 0.8;
      ctx.stroke();
    }
  }

  function frame() {
    var now = performance.now();
    while (trail.length && now - trail[0].time > TRAIL_MS) trail.shift();
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (!trail.length) {
      running = false;   // nothing left to draw, so stop until the mouse moves
      return;
    }
    if (now - lastShape > FLICKER_MS) {
      reshape();
      lastShape = now;
    }
    bolts.forEach(function (bolt) { drawBolt(bolt, now); });
    requestAnimationFrame(frame);
  }

  window.addEventListener('pointermove', function (event) {
    if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
    trail.push({ x: event.clientX, y: event.clientY, time: performance.now() });
    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
  });
  window.addEventListener('resize', resize);

  ctx.lineCap = 'round';
  resize();
})();
