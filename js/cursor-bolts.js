// Shoots small yellow lightning bolts out from behind the moving mouse.
(function () {
  // Skip touch screens, and visitors who ask their system for less motion.
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  var LIFE_MS = 550;       // how long each bolt lasts
  var SPACING_PX = 16;     // mouse travel between bolts
  var MIN_SIZE = 9;        // bolt length in pixels
  var MAX_SIZE = 15;
  var SPREAD = 30 * Math.PI / 180;   // full width of the cone they shoot into
  var MIN_REACH = 50;      // how far a bolt flies, in pixels
  var MAX_REACH = 130;
  var FILL = '#FFCC33';    // same gold as the site's links
  var OUTLINE = '#E08A00'; // keeps bolts visible on light backgrounds

  // Bolt outline, centered on 0,0 and one unit tall.
  var SHAPE = [
    [0.16, -0.5], [-0.32, 0.08], [-0.04, 0.08],
    [-0.16, 0.5], [0.32, -0.1], [0.04, -0.1]
  ];

  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext('2d');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999';
  document.body.appendChild(canvas);

  var bolts = [];
  var last = null;             // where the most recent bolt was fired
  var heading = { x: 0, y: 0 };   // smoothed direction of mouse travel
  var running = false;

  function resize() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * ratio;
    canvas.height = window.innerHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function between(min, max) {
    return min + Math.random() * (max - min);
  }

  function addBolt(x, y) {
    var backward = Math.atan2(-heading.y, -heading.x);
    bolts.push({
      x: x,
      y: y,
      angle: backward + between(-SPREAD / 2, SPREAD / 2),
      reach: between(MIN_REACH, MAX_REACH),
      size: between(MIN_SIZE, MAX_SIZE),
      born: performance.now()
    });
  }

  function drawBolt(bolt, now) {
    var age = (now - bolt.born) / LIFE_MS;
    var size = bolt.size * (1 - 0.4 * age);
    var flown = bolt.reach * (1 - Math.pow(1 - age, 3));   // fast at first, then slows
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age * age);
    ctx.translate(
      bolt.x + Math.cos(bolt.angle) * flown,
      bolt.y + Math.sin(bolt.angle) * flown
    );
    ctx.rotate(bolt.angle - Math.PI / 2);   // point the bolt the way it flies
    ctx.beginPath();
    SHAPE.forEach(function (point) {
      ctx.lineTo(point[0] * size, point[1] * size);
    });
    ctx.closePath();
    ctx.fillStyle = FILL;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  function frame() {
    var now = performance.now();
    bolts = bolts.filter(function (bolt) { return now - bolt.born < LIFE_MS; });
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    bolts.forEach(function (bolt) { drawBolt(bolt, now); });
    running = bolts.length > 0;   // stop drawing until the mouse moves again
    if (running) requestAnimationFrame(frame);
  }

  window.addEventListener('pointermove', function (event) {
    if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
    var x = event.clientX;
    var y = event.clientY;
    if (!last) last = { x: x, y: y };
    var distance = Math.hypot(x - last.x, y - last.y);
    if (distance >= SPACING_PX) {
      heading.x = heading.x * 0.5 + (x - last.x) / distance;
      heading.y = heading.y * 0.5 + (y - last.y) / distance;
    }
    // Fill in fast moves so there are no gaps.
    while (distance >= SPACING_PX) {
      last.x += (x - last.x) * SPACING_PX / distance;
      last.y += (y - last.y) * SPACING_PX / distance;
      addBolt(last.x, last.y);
      distance -= SPACING_PX;
    }
    if (bolts.length && !running) {
      running = true;
      requestAnimationFrame(frame);
    }
  });

  // Forget the position on exit, so re-entering elsewhere draws no line across.
  document.documentElement.addEventListener('mouseleave', function () {
    last = null;
    heading = { x: 0, y: 0 };
  });
  window.addEventListener('resize', resize);
  resize();
})();
