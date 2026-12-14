(function () {
  'use strict';

  var stage = document.getElementById('stage');
  var klyuch = document.getElementById('klyuch');
  var panel = document.getElementById('panel');
  var world = document.getElementById('world');
  var artifactModal = document.getElementById('artifact-modal');
  var wallModal = document.getElementById('wall-modal');
  var hint = document.getElementById('klyuch-hint');

  var ARTIFACTS = {
    paint: {
      kicker: 'ПОКРАСКА',
      title: 'Сложение дробей',
      text: 'Ты научился соединять части. Ключ смешал краску и покрасил вывеску.',
      img: 'assets/artifact-paint.png'
    },
    scale: {
      kicker: 'ВЕРСТАК',
      title: 'Уравнения',
      text: 'Ты научился держать равновесие. Ключ выровнял станок и запустил двигатель.',
      img: 'assets/artifact-scale.png'
    },
    ruler: {
      kicker: 'МЕБЕЛЬ',
      title: 'Периметр и площадь',
      text: 'Ты научился строить формы. Ключ вырезал полку точно по размеру.',
      img: 'assets/artifact-ruler.png'
    },
    certificate: {
      kicker: 'ВПР',
      title: 'Сертификат мастера',
      text: 'Экзамен сдан. Дверь мастерской открыта, а вместе с ней — своё дело.',
      img: 'assets/artifact-certificate.png'
    }
  };

  function fit() {
    var s = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    stage.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit);
  fit();

  function setPanel(open) {
    panel.classList.toggle('is-open', open);
    panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    klyuch.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) hint.classList.add('is-hidden');
  }

  function setWorld(open) {
    world.classList.toggle('is-open', open);
    world.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) setPanel(false);
  }

  function openModal(el) {
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
  }

  function closeModal(el) {
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
  }

  function toast(text) {
    var el = document.getElementById('toast');
    el.textContent = text;
    el.classList.add('is-show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('is-show'); }, 1400);
  }

  klyuch.addEventListener('click', function (e) {
    e.stopPropagation();
    setPanel(!panel.classList.contains('is-open'));
  });

  document.getElementById('panel-close').addEventListener('click', function () { setPanel(false); });
  document.getElementById('open-world').addEventListener('click', function () { setWorld(true); });
  document.getElementById('world-close').addEventListener('click', function () { setWorld(false); });

  document.querySelectorAll('.stage').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      document.querySelectorAll('.stage').forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      var src = btn.getAttribute('data-img');
      var label = btn.getAttribute('data-label');
      document.getElementById('klyuch-img').src = src;
      document.getElementById('stage-label').textContent = label;
      toast('Этап: ' + label);
    });
  });

  document.querySelectorAll('.artifact').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var key = btn.getAttribute('data-artifact');
      var a = ARTIFACTS[key];
      if (!a) return;
      document.getElementById('artifact-img').src = a.img;
      document.getElementById('artifact-kicker').textContent = a.kicker;
      document.getElementById('artifact-title').textContent = a.title;
      document.getElementById('artifact-text').textContent = a.text;
      openModal(artifactModal);
    });
  });

  document.getElementById('artifact-close').addEventListener('click', function () { closeModal(artifactModal); });
  artifactModal.addEventListener('click', function (e) { if (e.target === artifactModal) closeModal(artifactModal); });

  document.querySelectorAll('.zone').forEach(function (btn) {
    btn.addEventListener('click', function () {
      toast(btn.getAttribute('data-zone') + ': ' + (btn.classList.contains('is-done') ? 'зона открыта' : 'ещё можно открыть'));
    });
  });

  var wallIcons = ['½', '=', '÷', '△', '%', '➤', '✓', '½', '=', '÷', '△', '%', '➤'];
  document.getElementById('tool-wall').addEventListener('click', function () {
    var grid = document.getElementById('wall-grid');
    if (!grid.childElementCount) {
      for (var i = 0; i < 30; i++) {
        var slot = document.createElement('div');
        slot.className = 'slot' + (i < 12 ? ' is-done' : '');
        slot.textContent = i < 12 ? (wallIcons[i] || '•') : '';
        grid.appendChild(slot);
      }
    }
    openModal(wallModal);
  });
  document.getElementById('wall-close').addEventListener('click', function () { closeModal(wallModal); });
  wallModal.addEventListener('click', function (e) { if (e.target === wallModal) closeModal(wallModal); });

  document.addEventListener('click', function (e) {
    if (!panel.classList.contains('is-open')) return;
    if (panel.contains(e.target) || klyuch.contains(e.target)) return;
    setPanel(false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (artifactModal.classList.contains('is-open')) closeModal(artifactModal);
      else if (wallModal.classList.contains('is-open')) closeModal(wallModal);
      else if (world.classList.contains('is-open')) setWorld(false);
      else setPanel(false);
    }
    if (e.key.toLowerCase() === 'f') {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
      else document.exitFullscreen && document.exitFullscreen();
    }
  });

  setTimeout(function () { hint.classList.add('is-hidden'); }, 4200);

  // Debug routes for screenshots.
  var params = new URLSearchParams(location.search);
  if (params.get('panel') === '1') setPanel(true);
  if (params.get('world') === '1') setWorld(true);
  if (params.get('artifact')) {
    setWorld(true);
    setTimeout(function () {
      var btn = document.querySelector('.artifact[data-artifact="' + params.get('artifact') + '"]');
      if (btn) btn.click();
    }, 120);
  }
})();
