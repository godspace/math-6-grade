/* Новогоднее настроение на главной: 1 декабря — 14 января. */
(function () {
  'use strict';
  var now = new Date();
  var month = now.getMonth();
  var day = now.getDate();
  var active = (month === 11 && day >= 1) || (month === 0 && day <= 14);
  if (!active) return;

  var hero = document.querySelector('.hero-lobby');
  if (!hero) return;

  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  // Поздравление
  var greeting = document.createElement('div');
  greeting.className = 'ny-greeting';
  greeting.innerHTML = '<span aria-hidden="true">❄</span><span>' +
    (month === 0 ? 'С Новым годом!' : 'С наступающим Новым годом!') +
    '</span><span aria-hidden="true">❄</span>';
  hero.insertBefore(greeting, hero.firstChild);

  // Гирлянда
  var garland = document.createElement('div');
  garland.className = 'ny-garland';
  garland.setAttribute('aria-hidden', 'true');
  for (var i = 0; i < 11; i++) garland.appendChild(document.createElement('i'));
  hero.appendChild(garland);

  if (reduced) return;

  // Снегопад
  var canvas = document.createElement('canvas');
  canvas.id = 'ny-snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var flakes = [];
  var width = 0;
  var height = 0;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeFlakes() {
    flakes = [];
    var count = Math.max(28, Math.min(60, Math.round(width * height / 26000)));
    for (var j = 0; j < count; j++) {
      flakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1 + Math.random() * 2.2,
        vx: -0.12 + Math.random() * 0.24,
        vy: 0.35 + Math.random() * 0.8,
        a: 0.28 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);
    for (var k = 0; k < flakes.length; k++) {
      var f = flakes[k];
      f.phase += 0.01;
      f.x += f.vx + Math.sin(f.phase) * 0.12;
      f.y += f.vy;
      if (f.y > height + 5) { f.y = -5; f.x = Math.random() * width; }
      if (f.x < -5) f.x = width + 5;
      if (f.x > width + 5) f.x = -5;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,' + f.a + ')';
      ctx.fill();
    }
    window.requestAnimationFrame(tick);
  }

  resize();
  makeFlakes();
  window.addEventListener('resize', function () { resize(); makeFlakes(); });
  window.requestAnimationFrame(tick);
})();
