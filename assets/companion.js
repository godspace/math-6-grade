/* Ключ: настоящий слой поверх сайта.
   Читает только существующий прогресс: MissionStore, vpr_progress и mathBoardData.
   Ничего не записывает в тренажёры. */
(function () {
  'use strict';

  var script = document.currentScript || Array.prototype.slice.call(document.scripts).filter(function (s) {
    return /companion\.js(\?|$)/.test(s.src);
  })[0];
  var base = script ? new URL('.', script.src).href : new URL('/assets/', location.href).href;
  var rootUrl = new URL('../', base).href;

  var SKILLS = [
    { id: 'fraction_addition', trainer: 'fraction_addition', zone: 'paint', title: 'Складывать дроби', icon: '½', url: 'trainers/fractions/addition.html' },
    { id: 'fraction_comparison', trainer: 'fraction_comparison', zone: 'paint', title: 'Сравнивать дроби', icon: '⚖', url: 'trainers/fractions/comparison.html' },
    { id: 'fraction_conversion', trainer: 'fraction_conversion', zone: 'paint', title: 'Переводить дроби', icon: '↔', url: 'trainers/fractions/conversion.html' },
    { id: 'fraction_division', trainer: 'fraction_division', zone: 'paint', title: 'Делить дроби', icon: '÷', url: 'trainers/fractions/division.html' },
    { id: 'fraction_multiplication', trainer: 'fraction_multiplication', zone: 'paint', title: 'Умножать дроби', icon: '×', url: 'trainers/fractions/multiplication.html' },
    { id: 'fraction_mixed', trainer: 'fraction_mixed', zone: 'paint', title: 'Смешанные числа', icon: '1½', url: 'trainers/fractions/mixed.html' },
    { id: 'fraction_mixed_complex', trainer: 'mixed_complex', zone: 'paint', title: 'Смешанные дроби: сложный уровень', icon: '½+', url: 'trainers/fractions/mixed_complex.html' },

    { id: 'opening', trainer: 'opening', zone: 'bench', title: 'Раскрывать скобки', icon: '( )', url: 'trainers/equations/opening.html' },
    { id: 'opening_test', trainer: 'opening_test', zone: 'bench', title: 'Проверочная: скобки', icon: '✓', url: 'trainers/equations/opening-test.html' },
    { id: 'equations_test', trainer: 'equations_test', zone: 'bench', title: 'Итоговая по уравнениям', icon: '=', url: 'trainers/equations/equations-test.html' },
    { id: 'equations_construct', trainer: 'equations_construct', zone: 'bench', title: 'Составлять уравнения', icon: 'x', url: 'trainers/equations/equations_construct.html' },
    { id: 'equations_construct_2', trainer: 'equations_construct_2', zone: 'bench', title: 'Задачи на составление уравнений', icon: 'x+', url: 'trainers/equations/equations_construct-2.html' },

    { id: 'gcd', trainer: 'gcd', zone: 'storage', title: 'Находить НОД', icon: 'НОД', url: 'trainers/divisibility/gcd.html' },
    { id: 'lcm', trainer: 'lcm', zone: 'storage', title: 'Находить НОК', icon: 'НОК', url: 'trainers/divisibility/lcm.html' },
    { id: 'primes', trainer: 'primes', zone: 'storage', title: 'Простые множители', icon: 'p', url: 'trainers/divisibility/primes.html' },
    { id: 'divisibility_signs', trainer: 'divisibility_signs', zone: 'storage', title: 'Признаки делимости', icon: '3', url: 'trainers/divisibility/signs.html' },

    { id: 'perimeter_area', trainer: 'perimeter_area', zone: 'furniture', title: 'Периметр и площадь', icon: '□', url: 'trainers/geometry/perimeter-area.html' },
    { id: 'area_constructor', trainer: 'area_constructor', zone: 'furniture', title: 'Окружность и круг', icon: '○', url: 'trainers/geometry/area.html' },
    { id: 'area_metaphor', trainer: 'area_metaphor', zone: 'furniture', title: 'Площадь круга', icon: 'πr²', url: 'trainers/geometry/area-metaphor.html' },
    { id: 'pi', trainer: 'pi', zone: 'furniture', title: 'Число π', icon: 'π', url: 'trainers/geometry/pi.html' },

    { id: 'percent_of', trainer: 'percent_of', zone: 'showcase', title: 'Процент от числа', icon: '%', url: 'trainers/percents/percent-of.html' },
    { id: 'number_by', trainer: 'number_by', zone: 'showcase', title: 'Число по проценту', icon: '?%', url: 'trainers/percents/number-by.html' },
    { id: 'ratio', trainer: 'ratio', zone: 'showcase', title: 'Доли и отношения', icon: ':', url: 'trainers/percents/ratio.html' },
    { id: 'percent_tiles', trainer: 'percent_tiles', zone: 'showcase', title: 'Проценты на плитке', icon: '▦', url: 'trainers/percents/tiles.html' },
    { id: 'base_change', trainer: 'base_change', zone: 'showcase', title: 'Изменение процентов', icon: '±%', url: 'trainers/percents/base-change.html' },

    { id: 'motion', trainer: 'motion', zone: 'delivery', title: 'Задачи на движение', icon: '→', url: 'trainers/motion/motion.html' },
    { id: 'coordinates_pro', trainer: 'coordinates_pro', zone: 'delivery', title: 'Координатная прямая', icon: '↔', url: 'trainers/rational/coordinates-pro.html' },
    { id: 'phone_balance', trainer: 'phone_balance', zone: 'delivery', title: 'Сложение и вычитание', icon: '+−', url: 'trainers/rational/phone-balance.html' },

    { id: 'vpr', trainer: 'vpr', zone: 'opening', title: 'Подготовка к ВПР', icon: 'ВПР', url: 'trainers/vpr/index.html', special: 'vpr' },
    { id: 'math_board', trainer: 'math_board', zone: 'opening', title: 'Math Board', icon: '📐', url: 'trainers/fractions/math_board.html', special: 'math_board' }
  ];

  var ZONES = [
    { id: 'paint', label: 'Покраска' },
    { id: 'bench', label: 'Верстак' },
    { id: 'storage', label: 'Склад' },
    { id: 'furniture', label: 'Мебель' },
    { id: 'showcase', label: 'Витрина' },
    { id: 'delivery', label: 'Доставка' },
    { id: 'opening', label: 'Открытие' }
  ];

  var STAGES = [
    { id: 'base', label: 'Подмастерье', image: 'klyuch/klyuch.webp', large: 'klyuch/stage-base.webp' },
    { id: 'mechanic', label: 'Механик', image: 'klyuch/klyuch-mechanic.webp', large: 'klyuch/stage-mechanic.webp' },
    { id: 'keeper', label: 'Хранитель', image: 'klyuch/klyuch-keeper.webp', large: 'klyuch/stage-keeper.webp' }
  ];

  var ARTIFACTS = [
    { id: 'paint', zone: 'paint', title: 'Краска', subtitle: 'Дроби', image: 'klyuch/tools/fraction_addition.webp', text: 'Краска появляется вместе с первым навыком по дробям. Она напоминает, что целое можно делить на части и соединять обратно.' },
    { id: 'bench', zone: 'bench', title: 'Весы', subtitle: 'Уравнения', image: 'klyuch/tools/equations_test.webp', text: 'Весы открываются с первым навыком по уравнениям. Равновесие — главный инструмент алгебры.' },
    { id: 'storage', zone: 'storage', title: 'Шестерни', subtitle: 'Делимость', image: 'klyuch/tools/gcd.webp', text: 'Шестерни появляются с первым навыком по делимости. Они показывают, как числа сцепляются друг с другом.' },
    { id: 'furniture', zone: 'furniture', title: 'Рамка', subtitle: 'Геометрия', image: 'klyuch/tools/perimeter_area.webp', text: 'Рамка открывается с первым геометрическим навыком. Она помогает измерять, сравнивать и строить формы.' },
    { id: 'showcase', zone: 'showcase', title: 'Ценник', subtitle: 'Проценты', image: 'klyuch/tools/percent_of.webp', text: 'Ценник появляется с первым навыком по процентам. Он напоминает, что часть всегда можно выразить от целого.' },
    { id: 'delivery', zone: 'delivery', title: 'Колесо', subtitle: 'Движение', image: 'klyuch/tools/motion.webp', text: 'Колесо открывается с первым навыком по движению и координатам. Оно связывает скорость, время и путь.' },
    { id: 'opening', zone: 'opening', title: 'Сертификат', subtitle: 'ВПР', image: 'klyuch/tools/vpr.webp', text: 'Сертификат — первый шаг в подготовке к ВПР или в работе с Math Board. Это не финиш, а приглашение к следующей проверке.' }
  ];

  var MODULES = [
    { id: 'paint_apron', zone: 'paint', title: 'Фартук маляра', subtitle: 'Покраска', image: 'klyuch/modules/paint_apron.webp', text: 'Зона «Покраска» пройдена полностью. На Ключе появляется рабочий фартук с цветными пятнами и латунными заклёпками.' },
    { id: 'bench_harness', zone: 'bench', title: 'Инструментальный держатель', subtitle: 'Верстак', image: 'klyuch/modules/bench_harness.webp', text: 'Зона «Верстак» пройдена. На плече появляется держатель с ключами и отвёртками — всё под рукой.' },
    { id: 'storage_backpack', zone: 'storage', title: 'Ранец-склад', subtitle: 'Склад', image: 'klyuch/modules/storage_backpack.webp', text: 'Зона «Склад» пройдена. За спиной появляется ранец с шестернями и ящиками для деталей.' },
    { id: 'furniture_pads', zone: 'furniture', title: 'Деревянные наплечники', subtitle: 'Мебель', image: 'klyuch/modules/furniture_pads.webp', text: 'Зона «Мебель» пройдена. Плечи Ключа закрывают деревянные накладки с латунной окантовкой.' },
    { id: 'showcase_monocle', zone: 'showcase', title: 'Монокль-визор', subtitle: 'Витрина', image: 'klyuch/modules/showcase_monocle.webp', text: 'Зона «Витрина» пройдена. Ключ получает латунный монокль с бирюзовой линзой — он видит детали точнее.' },
    { id: 'delivery_boots', zone: 'delivery', title: 'Колёсные ботинки', subtitle: 'Доставка', image: 'klyuch/modules/delivery_boots.webp', text: 'Зона «Доставка» пройдена. Ботинки Ключа получают латунные колёсики — теперь он быстрее добирается до новых задач.' },
    { id: 'opening_cape', zone: 'opening', title: 'Плащ мастера', subtitle: 'Открытие', image: 'klyuch/modules/opening_cape.webp', text: 'Зона «Открытие» пройдена. На Ключе появляется плащ мастера с латунной застёжкой и золотой каймой.' }
  ];

  function zoneDone(progress, zoneId) {
    var total = 0, on = 0;
    progress.skills.forEach(function (s) {
      if (s.data.zone !== zoneId) return;
      total += 1;
      if (s.unlocked) on += 1;
    });
    return total > 0 && on === total;
  }

  function readJSON(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function readProgress() {
    var state = readJSON('mg6.progress.v1');
    return state && state.v === 1 && state.m && typeof state.m === 'object' ? state : { v: 1, m: {} };
  }

  function countVpr() {
    var p = readJSON('vpr_progress');
    if (!p || typeof p !== 'object') return 0;
    return Object.keys(p).filter(function (k) { return p[k] === true; }).length;
  }

  function mathBoardHasWork() {
    var b = readJSON('mathBoardData');
    return !!(b && Array.isArray(b.items) && b.items.length > 0);
  }

  function compute() {
    var state = readProgress();
    var vprCount = countVpr();
    var board = mathBoardHasWork();
    var byZone = {};
    byZone.paint = 0; byZone.bench = 0; byZone.storage = 0; byZone.furniture = 0; byZone.showcase = 0; byZone.delivery = 0; byZone.opening = 0;

    var skills = SKILLS.map(function (s) {
      var unlocked = false;
      var at = 0;
      if (s.special === 'vpr') {
        unlocked = vprCount > 0;
        var t = readJSON('vpr_finish_time');
        at = typeof t === 'number' ? t : 0;
      } else if (s.special === 'math_board') {
        unlocked = board;
      } else {
        var e = state.m[s.id] || state.m[s.trainer] || null;
        if (e) {
          unlocked = !!(e.d || (e.w && e.w > 0));
          at = Number(e.d || e.l || 0) || 0;
        }
      }
      if (unlocked) byZone[s.zone] = (byZone[s.zone] || 0) + 1;
      return { data: s, unlocked: unlocked, at: at };
    });

    var unlocked = skills.filter(function (s) { return s.unlocked; });
    var zones = Object.keys(byZone).filter(function (k) { return byZone[k] > 0; }).length;
    var next = skills.filter(function (s) { return !s.unlocked; })[0] || null;
    var last = unlocked.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); })[0] || null;

    var stage = STAGES[0];
    if (unlocked.length >= 20) stage = STAGES[2];
    else if (unlocked.length >= 10) stage = STAGES[1];

    return {
      skills: skills,
      unlocked: unlocked,
      count: unlocked.length,
      zones: zones,
      byZone: byZone,
      next: next,
      last: last,
      stage: stage,
      vprCount: vprCount
    };
  }

  function artUnlocked(artifact, progress) {
    return (progress.byZone[artifact.zone] || 0) > 0;
  }

  function dateText(at) {
    if (!at) return 'недавно';
    try {
      return new Date(at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
    } catch (e) { return 'недавно'; }
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function boot() {
    if (window.__klyuchMounted) return;
    window.__klyuchMounted = true;

    var root = document.createElement('div');
    root.setAttribute('data-klyuch-root', '');
    root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483000;';
    document.body.appendChild(root);
    var shadow = root.attachShadow({ mode: 'open' });

    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = base + 'companion.css';
    shadow.appendChild(link);

    var ui = document.createElement('div');
    ui.innerHTML = [
      '<button class="kl-klyuch" data-kl="toggle" aria-expanded="false" aria-label="Ключ: открыть прогресс" title="Ключ">',
      '  <img src="' + base + 'klyuch/klyuch.webp" alt="" id="kl-character">',
      '</button>',
      '<div class="kl-klyuch-hint" id="kl-hint"></div>',
      '<aside class="kl-panel" id="kl-panel" aria-hidden="true"></aside>',
      '<div class="kl-world" id="kl-world" aria-hidden="true"></div>',
      '<div class="kl-artifact-modal" id="kl-artifact-modal" aria-hidden="true"></div>',
      '<div class="kl-inspector" id="kl-inspector" aria-hidden="true"></div>',
      '<div class="kl-toast" id="kl-toast" role="status" aria-live="polite"></div>'
    ].join('');
    shadow.appendChild(ui);

    var character = shadow.getElementById('kl-character');
    var hint = shadow.getElementById('kl-hint');
    var panel = shadow.getElementById('kl-panel');
    var world = shadow.getElementById('kl-world');
    var artifactModal = shadow.getElementById('kl-artifact-modal');
    var inspector = shadow.getElementById('kl-inspector');
    var inspectorZone = 'all';
    var toast = shadow.getElementById('kl-toast');
    var toastTimer = null;

    function showToast(text) {
      if (!text) return;
      toast.textContent = text;
      toast.classList.add('is-show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('is-show'); }, 2600);
    }

    function setPanel(open) {
      panel.classList.toggle('is-open', open);
      panel.setAttribute('aria-hidden', open ? 'false' : 'true');
      var btn = shadow.querySelector('[data-kl="toggle"]');
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) renderPanel();
      if (open) hint.classList.remove('is-show');
    }

    function setWorld(open) {
      world.classList.toggle('is-open', open);
      world.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (open) { setPanel(false); renderWorld(); }
    }

    function setInspector(open) {
      inspector.classList.toggle('is-open', open);
      inspector.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (open) {
        setPanel(false);
        setWorld(false);
        renderInspector();
      }
    }

    function inspectorDefaultInfo() {
      return '<span class="kl-eyebrow">ДЕТАЛИ</span>' +
        '<h3>Наведи на предмет</h3>' +
        '<p>Каждый пройденный тренажёр добавляет маленький инструмент на пояс. Полностью пройденная зона приносит крупный модуль.</p>' +
        '<p>Нажми на инструмент — откроется его тренажёр. Наведи на модуль — увидишь, какая зона его открыла.</p>';
    }

    function updateInspectorInfo(kind, id) {
      var info = shadow.getElementById('kl-insp-info');
      if (!info) return;
      var p = compute();
      if (kind === 'skill') {
        var skill = p.skills.filter(function (s) { return s.data.id === id; })[0];
        if (!skill || !skill.unlocked) return;
        var zone = ZONES.filter(function (z) { return z.id === skill.data.zone; })[0];
        info.innerHTML = '<span class="kl-eyebrow">' + esc(zone ? zone.label : 'НАВЫК') + '</span>' +
          '<h3>' + esc(skill.data.title) + '</h3>' +
          '<p>Навык открыт. Нажми на инструмент, чтобы открыть тренажёр.</p>';
        return;
      }
      if (kind === 'zone') {
        var mod = MODULES.filter(function (m) { return m.id === id; })[0];
        if (!mod) return;
        info.innerHTML = '<span class="kl-eyebrow">' + esc(mod.subtitle) + '</span>' +
          '<h3>' + esc(mod.title) + '</h3>' +
          '<p>' + esc(mod.text) + '</p>';
      }
    }

    function renderInspector() {
      var p = compute();
      var tabs = '<button type="button" class="kl-insp-tab' + (inspectorZone === 'all' ? ' is-active' : '') + '" data-kl="inspect-filter" data-zone="all">Все</button>' +
        ZONES.map(function (z) {
          return '<button type="button" class="kl-insp-tab' + (inspectorZone === z.id ? ' is-active' : '') + '" data-kl="inspect-filter" data-zone="' + esc(z.id) + '">' + esc(z.label) + '</button>';
        }).join('');
      var modules = MODULES.filter(function (m) {
        return zoneDone(p, m.zone) && (inspectorZone === 'all' || m.zone === inspectorZone);
      }).map(function (m) {
        return '<button type="button" class="kl-insp-module kl-mod-' + esc(m.id) + '" data-kl="inspect-zone" data-module="' + esc(m.id) + '" title="' + esc(m.title + ' — ' + m.subtitle) + '">' +
          '<img src="' + base + m.image + '" alt=""></button>';
      }).join('');
      var shownSkills = p.skills.filter(function (s) { return inspectorZone === 'all' || s.data.zone === inspectorZone; });
      var charms = shownSkills.map(function (s) {
        var d = s.data;
        if (!s.unlocked) {
          return '<span class="kl-insp-charm is-locked" title="Закрыто"></span>';
        }
        return '<button type="button" class="kl-insp-charm is-open" data-kl="inspect-skill" data-skill="' + esc(d.id) + '" title="' + esc(d.title) + '">' +
          '<img src="' + base + 'klyuch/tools/' + esc(d.id) + '.webp" alt="" loading="lazy"></button>';
      }).join('');

      inspector.innerHTML = '<div class="kl-inspector-inner">' +
        '<div class="kl-inspector-head"><div><span class="kl-eyebrow">КРУПНЫЙ ПЛАН</span><h2>Ключ</h2>' +
        '<p>Рассмотри, как меняется Ключ. Маленькие инструменты появляются за тренажёры, крупные модули — за полностью пройденные зоны.</p></div>' +
        '<button type="button" class="kl-x" data-kl="close-inspector" aria-label="Закрыть крупный план">×</button></div>' +
        '<div class="kl-insp-tabs" role="tablist" aria-label="Зоны">' + tabs + '</div>' +
        '<div class="kl-inspector-layout">' +
        '<div class="kl-inspector-stage" aria-label="Ключ крупным планом">' +
        '<img class="kl-insp-base" src="' + base + (p.stage.large || p.stage.image) + '" alt="">' +
        modules +
        '<div class="kl-insp-charms" aria-label="Инструменты на поясе">' + charms + '</div>' +
        '</div>' +
        '<aside class="kl-insp-info" id="kl-insp-info">' + inspectorDefaultInfo() + '</aside>' +
        '</div></div>';
    }

    function openArtifact(id) {
      var artifact = ARTIFACTS.filter(function (a) { return a.id === id; })[0];
      if (!artifact) return;
      var p = compute();
      if (!artUnlocked(artifact, p)) {
        showToast('Этот предмет ещё не открыт');
        return;
      }
      var extra = artifact.zone === 'opening' && p.vprCount > 0
        ? 'Уже решено заданий ВПР: ' + p.vprCount + '.'
        : 'Навык уже открыт в мастерской.';
      artifactModal.innerHTML = '<div class="kl-artifact-dialog">' +
        '<button type="button" class="kl-x" data-kl="close-artifact" aria-label="Закрыть">×</button>' +
        '<img src="' + base + artifact.image + '" alt="">' +
        '<div><span class="kl-eyebrow">' + esc(artifact.subtitle) + '</span><h3>' + esc(artifact.title) + '</h3>' +
        '<p>' + esc(artifact.text) + '</p><p style="margin-top:10px;color:#8ee9f2">' + esc(extra) + '</p></div></div>';
      artifactModal.classList.add('is-open');
      artifactModal.setAttribute('aria-hidden', 'false');
    }

    function closeArtifact() {
      artifactModal.classList.remove('is-open');
      artifactModal.setAttribute('aria-hidden', 'true');
    }

    function renderPanel() {
      var p = compute();
      var artifacts = ARTIFACTS.map(function (a) { return { data: a, on: artUnlocked(a, p) }; });
      var zoneHtml = ZONES.map(function (z) {
        var total = p.skills.filter(function (s) { return s.data.zone === z.id; }).length;
        var on = p.byZone[z.id] || 0;
        var pct = total ? Math.round(on / total * 100) : 0;
        return '<div class="kl-zone-row"><span>' + esc(z.label) + '</span>' +
          '<div class="kl-zone-track"><div class="kl-zone-fill" style="width:' + pct + '%"></div></div>' +
          '<b>' + on + '/' + total + '</b></div>';
      }).join('');
      var artHtml = artifacts.map(function (a) {
        return '<button type="button" class="kl-panel-artifact' + (a.on ? '' : ' is-locked') + '" data-kl="artifact" data-artifact="' + esc(a.data.id) + '" title="' + esc(a.data.title + (a.on ? '' : ' — закрыто')) + '">' +
          '<img src="' + base + a.data.image + '" alt=""><span>' + esc(a.data.title) + '</span></button>';
      }).join('');

      panel.innerHTML = '<div class="kl-panel-head">' +
        '<div><span class="kl-eyebrow">ТВОЙ НАПАРНИК</span><span class="kl-panel-title">КЛЮЧ</span>' +
        '<span class="kl-panel-stage">' + esc(p.stage.label) + '</span></div>' +
        '<button type="button" class="kl-x" data-kl="close-panel" aria-label="Закрыть панель">×</button></div>' +
        '<div class="kl-panel-subhead"><span>ПРОГРЕСС ПО ЗОНАМ</span></div>' +
        '<div class="kl-zone-progress">' + zoneHtml + '</div>' +
        '<div class="kl-panel-subhead"><span>ПРЕДМЕТЫ</span></div>' +
        '<div class="kl-panel-artifacts">' + artHtml + '</div>' +
        '<div class="kl-panel-actions">' +
        '<button type="button" class="kl-world-btn" data-kl="open-inspector">Рассмотреть</button>' +
        '<button type="button" class="kl-inspector-btn" data-kl="open-world">Мастерская</button>' +
        '</div>' +
        '<div class="kl-panel-note">Прогресс хранится в этом браузере.</div>';
    }

    function renderWorld() {
      var p = compute();
      var zoneHtml = ZONES.map(function (z) {
        var on = p.byZone[z.id] || 0;
        return '<button type="button" class="kl-zone" data-kl="zone" data-zone="' + esc(z.id) + '">' +
          '<span>' + esc(z.label) + '</span><em>' + on + ' / ' + p.skills.filter(function (s) { return s.data.zone === z.id; }).length + '</em></button>';
      }).join('');

      var wallHtml = p.skills.map(function (s) {
        var d = s.data;
        var cls = 'kl-slot' + (s.unlocked ? ' is-open' : '');
        var attr = s.unlocked
          ? ' data-kl="skill" data-url="' + esc(d.url) + '" title="' + esc(d.title) + '" role="button" tabindex="0"'
          : ' title="Навык ещё закрыт"';
        return '<div class="' + cls + '"' + attr + ' aria-label="' + esc(d.title + (s.unlocked ? '' : ' — закрыт')) + '">' +
          (s.unlocked ? '<img src="' + base + 'klyuch/tools/' + esc(d.id) + '.webp" alt="" loading="lazy">' : '') + '</div>';
      }).join('');

      var artHtml = ARTIFACTS.map(function (a) {
        var on = artUnlocked(a, p);
        return '<button type="button" class="kl-artifact' + (on ? '' : ' is-locked') + '" data-kl="artifact" data-artifact="' + esc(a.id) + '">' +
          '<img src="' + base + a.image + '" alt="">' +
          '<span><b>' + esc(a.title) + '</b><span>' + esc(a.category || a.subtitle) + (on ? '' : ' · закрыто') + '</span></span></button>';
      }).join('');

      world.innerHTML = '<div class="kl-world-inner">' +
        '<div class="kl-world-head"><div><span class="kl-eyebrow">ВНУТРЕННИЙ МИР</span><h2>Верстак Ключа</h2>' +
        '<p>Каждый предмет появился из тренажёра. Нажми на открытый навык, чтобы перейти к заданию, или на предмет — чтобы вспомнить, откуда он.</p></div>' +
        '<button type="button" class="kl-x" data-kl="close-world" aria-label="Закрыть мастерскую">×</button></div>' +
        '<div class="kl-world-top"><div class="kl-world-topline"><b>' + p.count + ' / 30 навыков</b>' +
        '<span>' + p.zones + ' / 7 зон · ' + esc(p.stage.label) + '</span></div>' +
        '<div class="kl-zone-grid">' + zoneHtml + '</div>' +
        '<div class="kl-wall" aria-label="Стена навыков: ' + p.count + ' из 30">' + wallHtml + '</div></div>' +
        '<div class="kl-artifacts">' + artHtml + '</div>' +
        '<div class="kl-world-note">' + (p.next ? 'Следующий шаг: ' + esc(p.next.data.title) + '.' : 'Все 30 навыков открыты.') +
        ' Ключ читает локальный прогресс; после прохождения тренажёров он обновляется автоматически.</div>' +
        '</div>';
    }

    function syncCookieBanner() {
      try {
        ui.classList.toggle('kl-has-cookie', !!document.getElementById('accept-cookie-btn'));
      } catch (e) {}
    }

    function render() {
      syncCookieBanner();
      var p = compute();
      character.src = base + p.stage.image;
      var toggleBtn = shadow.querySelector('[data-kl="toggle"]');
      if (toggleBtn) toggleBtn.setAttribute('aria-label', 'Ключ: открыть прогресс. Открыто ' + p.count + ' из 30 навыков');
      if (panel.classList.contains('is-open')) renderPanel();
      if (world.classList.contains('is-open') && !artifactModal.classList.contains('is-open')) renderWorld();
    }

    function closePanelFromOutside() {
      // The panel is deliberately modal-like for keyboard accessibility; Esc and the close button are enough.
    }

    shadow.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-kl]') : null;
      if (!el) return;
      var action = el.getAttribute('data-kl');
      if (action === 'toggle') {
        setPanel(!panel.classList.contains('is-open'));
        return;
      }
      if (action === 'close-panel') { setPanel(false); return; }
      if (action === 'open-world') { setWorld(true); return; }
      if (action === 'close-world') { setWorld(false); return; }
      if (action === 'open-inspector') { setInspector(true); return; }
      if (action === 'close-inspector') { setInspector(false); return; }
      if (action === 'inspect-filter') {
        inspectorZone = el.getAttribute('data-zone') || 'all';
        renderInspector();
        return;
      }
      if (action === 'inspect-skill') {
        var skillUrl = el.getAttribute('data-skill');
        var skill = SKILLS.filter(function (s) { return s.id === skillUrl; })[0];
        if (skill) location.href = rootUrl + skill.url;
        return;
      }
      if (action === 'inspect-zone') {
        updateInspectorInfo('zone', el.getAttribute('data-module'));
        return;
      }
      if (action === 'close-artifact') { closeArtifact(); return; }
      if (action === 'zone') {
        var z = ZONES.filter(function (x) { return x.id === el.getAttribute('data-zone'); })[0];
        if (z) {
          var p = compute();
          showToast(z.label + ': ' + (p.byZone[z.id] || 0) + ' из ' + p.skills.filter(function (s) { return s.data.zone === z.id; }).length);
        }
        return;
      }
      if (action === 'skill') {
        var url = el.getAttribute('data-url');
        if (url) location.href = rootUrl + url;
        return;
      }
      if (action === 'artifact') {
        openArtifact(el.getAttribute('data-artifact'));
      }
    });

    function inspectorHover(e) {
      var el = e.target.closest ? e.target.closest('[data-kl="inspect-skill"], [data-kl="inspect-zone"]') : null;
      if (!el) return;
      if (el.getAttribute('data-kl') === 'inspect-skill') {
        updateInspectorInfo('skill', el.getAttribute('data-skill'));
      } else {
        updateInspectorInfo('zone', el.getAttribute('data-module'));
      }
    }
    inspector.addEventListener('pointerover', inspectorHover);
    inspector.addEventListener('focusin', inspectorHover);

    shadow.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var el = e.target.closest ? e.target.closest('[data-kl="skill"]') : null;
      if (!el) return;
      e.preventDefault();
      el.click();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (artifactModal.classList.contains('is-open')) closeArtifact();
      else if (inspector.classList.contains('is-open')) setInspector(false);
      else if (world.classList.contains('is-open')) setWorld(false);
      else if (panel.classList.contains('is-open')) setPanel(false);
    });

    window.addEventListener('storage', function () { render(); });
    setInterval(render, 1800);

    // A short, unobtrusive first-visit hint.
    try {
      if (!sessionStorage.getItem('klyuchHintSeen')) {
        var hp = compute();
        hint.textContent = hp.count > 0 ? 'У меня уже ' + hp.count + ' навыков. Нажми — покажу.' : 'Привет! Я Ключ. Нажми, чтобы посмотреть прогресс.';
        setTimeout(function () {
          hint.classList.add('is-show');
          setTimeout(function () { hint.classList.remove('is-show'); }, 5200);
        }, 900);
        sessionStorage.setItem('klyuchHintSeen', '1');
      }
    } catch (e) {}

    render();
    setPanel(false);
    setWorld(false);
    setInspector(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
