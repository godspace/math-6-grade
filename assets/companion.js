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

  var SKINS = [
    { id: 'paint', zone: 'paint', title: 'Покраска', imageLarge: 'klyuch/skins/paint-large.webp', imageSmall: 'klyuch/skins/paint-small.webp', text: 'Первый большой образ: фартук в ярких брызгах краски, палитра на плече, кисти и цветные мазки на броне.' },
    { id: 'bench', zone: 'bench', title: 'Верстак', imageLarge: 'klyuch/skins/bench-large.webp', imageSmall: 'klyuch/skins/bench-small.webp', text: 'Латунные очки-гогглы, кожаный пояс с инструментами и держатель с ключами на плече.' },
    { id: 'storage', zone: 'storage', title: 'Склад', imageLarge: 'klyuch/skins/storage-large.webp', imageSmall: 'klyuch/skins/storage-small.webp', text: 'Компактный ранец с латунными шестернями и двумя ящиками, шестерня-брелок на поясе.' },
    { id: 'furniture', zone: 'furniture', title: 'Мебель', imageLarge: 'klyuch/skins/furniture-large.webp', imageSmall: 'klyuch/skins/furniture-small.webp', text: 'Деревянные наплечники с латунной окантовкой и деревянные вставки на перчатках.' },
    { id: 'showcase', zone: 'showcase', title: 'Витрина', imageLarge: 'klyuch/skins/showcase-large.webp', imageSmall: 'klyuch/skins/showcase-small.webp', text: 'Латунный монокль с бирюзовой линзой, оранжевый ценник на плече и изящная застёжка.' },
    { id: 'delivery', zone: 'delivery', title: 'Доставка', imageLarge: 'klyuch/skins/delivery-large.webp', imageSmall: 'klyuch/skins/delivery-small.webp', text: 'Тяжёлые ботинки с латунными колёсиками и курьерский ранец со свёрнутой картой маршрута.' },
    { id: 'opening', zone: 'opening', title: 'Открытие', imageLarge: 'klyuch/skins/opening-large.webp', imageSmall: 'klyuch/skins/opening-small.webp', text: 'Финальная форма мастера: короткая рабочая куртка с подвёрнутыми рукавами, кожаный фартук, латунные очки, связка ключей и тот же большой ключ в руке.' },
    { id: 'newyear', zone: 'newyear', title: 'Новый год', seasonal: true, imageLarge: 'klyuch/skins/newyear-large.webp', imageSmall: 'klyuch/skins/newyear-small.webp', text: 'Временная новогодняя форма: красный колпак с белой опушкой, вязаный шарф со снежинками, веточка остролиста и латунная снежинка на фартуке.' }
  ];

  var MENU_VOICES = {
    hero: { file: 'klyuch/voice/menu-hero-evolution.ogg', text: 'Это моя эволюция и режимы. Корпус растёт вместе с навыками, а зоны открывают модули. Выбирай, что рассмотреть.' },
    world: { file: 'klyuch/voice/menu-world.ogg', text: 'Это мастерская. Здесь всё, что мы открыли вместе. Я до сих пор удивляюсь, сколько всего уже есть.' }
  };

  var SKIN_VOICES = {
    paint: { file: 'klyuch/voice/skins/paint.ogg', text: 'Покраска. Я до сих пор в краске, и, честно, мне это нравится. Палитра на плече, кисти под рукой.' },
    bench: { file: 'klyuch/voice/skins/bench.ogg', text: 'Верстак. Очки, инструменты, ключи. По-моему, мне идёт быть механиком.' },
    storage: { file: 'klyuch/voice/skins/storage.ogg', text: 'Склад. Ранец с шестернями и ящиками, а на поясе — любимая шестерёнка. Ничего не теряется.' },
    furniture: { file: 'klyuch/voice/skins/furniture.ogg', text: 'Мебель. Деревянные наплечники. Я стал чуть серьёзнее — и, кажется, это мне идёт.' },
    showcase: { file: 'klyuch/voice/skins/showcase.ogg', text: 'Витрина. Монокль и ценник. Не спрашивай, зачем мне ценник. Наверное, я умею считать.' },
    delivery: { file: 'klyuch/voice/skins/delivery.ogg', text: 'Доставка. Ботинки с колёсиками и карта маршрута. Я стал быстрее — и рад, что мы двигаемся дальше.' },
    opening: { file: 'klyuch/voice/skins/opening.ogg', text: 'Открытие. Кожаный фартук, короткая рабочая куртка, латунные очки и связка ключей. Я долго к этому шёл. Спасибо, что мы прошли этот путь вместе.' },
    newyear: { file: 'klyuch/voice/skins/newyear.ogg', text: 'Новый год. Колпак, шарф, снежинки. Кажется, праздник мне идёт.' }
  };

  var ARTIFACT_VOICES = {
    paint: { file: 'klyuch/voice/artifacts/paint.ogg', text: 'Краска. С неё всё началось. Дроби научили меня делить целое на части — и я до сих пор в восторге.' },
    bench: { file: 'klyuch/voice/artifacts/bench.ogg', text: 'Весы. Мы открыли их с уравнениями. Мне нравится, что у всего может быть равновесие.' },
    storage: { file: 'klyuch/voice/artifacts/storage.ogg', text: 'Шестерни. Делимость. Числа сцепляются, как зубцы. Не знал, что математика такая живая.' },
    furniture: { file: 'klyuch/voice/artifacts/furniture.ogg', text: 'Рамка. Геометрия. Помогает мне видеть формы там, где раньше был просто беспорядок.' },
    showcase: { file: 'klyuch/voice/artifacts/showcase.ogg', text: 'Ценник. Проценты. Я стал лучше понимать, сколько чего стоит. Иногда и в математике.' },
    delivery: { file: 'klyuch/voice/artifacts/delivery.ogg', text: 'Колесо. Движение и координаты. Я начал быстрее добираться до новых задач.' },
    opening: { file: 'klyuch/voice/artifacts/opening.ogg', text: 'Сертификат. Первый шаг к ВПР и Math Board. Для меня это не финиш, а дверь. Спасибо, что мы её открыли.' }
  };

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
    { id: 'paint_apron', zone: 'paint', title: 'Фартук маляра', short: 'Фартук', subtitle: 'Покраска', image: 'klyuch/modules/paint_apron.webp', text: 'Зона «Покраска» пройдена полностью. На Ключе появляется рабочий фартук с цветными пятнами и латунными заклёпками.' },
    { id: 'bench_harness', zone: 'bench', title: 'Инструментальный держатель', short: 'Держатель', subtitle: 'Верстак', image: 'klyuch/modules/bench_harness.webp', text: 'Зона «Верстак» пройдена. На плече появляется держатель с ключами и отвёртками — всё под рукой.' },
    { id: 'storage_backpack', zone: 'storage', title: 'Ранец-склад', short: 'Ранец', subtitle: 'Склад', image: 'klyuch/modules/storage_backpack.webp', text: 'Зона «Склад» пройдена. За спиной появляется ранец с шестернями и ящиками для деталей.' },
    { id: 'furniture_pads', zone: 'furniture', title: 'Деревянные наплечники', short: 'Наплечники', subtitle: 'Мебель', image: 'klyuch/modules/furniture_pads.webp', text: 'Зона «Мебель» пройдена. Плечи Ключа закрывают деревянные накладки с латунной окантовкой.' },
    { id: 'showcase_monocle', zone: 'showcase', title: 'Монокль-визор', short: 'Монокль', subtitle: 'Витрина', image: 'klyuch/modules/showcase_monocle.webp', text: 'Зона «Витрина» пройдена. Ключ получает латунный монокль с бирюзовой линзой — он видит детали точнее.' },
    { id: 'delivery_boots', zone: 'delivery', title: 'Колёсные ботинки', short: 'Ботинки', subtitle: 'Доставка', image: 'klyuch/modules/delivery_boots.webp', text: 'Зона «Доставка» пройдена. Ботинки Ключа получают латунные колёсики — теперь он быстрее добирается до новых задач.' },
    { id: 'opening_apron', zone: 'opening', title: 'Фартук мастера', short: 'Фартук мастера', subtitle: 'Открытие', image: 'klyuch/modules/opening_apron.webp', text: 'Зона «Открытие» пройдена. На Ключе появляется кожаный фартук мастера с латунным ключом, инструментами и связкой ключей.' }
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

  function isNewYearSeason() {
    var d = new Date();
    var m = d.getMonth();
    var day = d.getDate();
    return (m === 11 && day >= 1) || (m === 0 && day <= 14);
  }

  function compute() {
    var state = readProgress();
    var vprCount = countVpr();
    var board = mathBoardHasWork();
    var byZone = {};
    var zoneLast = {};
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
      if (unlocked) {
        byZone[s.zone] = (byZone[s.zone] || 0) + 1;
        zoneLast[s.zone] = Math.max(zoneLast[s.zone] || 0, at || 0);
      }
      return { data: s, unlocked: unlocked, at: at };
    });

    var unlocked = skills.filter(function (s) { return s.unlocked; });
    var zones = Object.keys(byZone).filter(function (k) { return byZone[k] > 0; }).length;
    var next = skills.filter(function (s) { return !s.unlocked; })[0] || null;
    var last = unlocked.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); })[0] || null;

    var stage = STAGES[0];
    if (unlocked.length >= 20) stage = STAGES[2];
    else if (unlocked.length >= 10) stage = STAGES[1];

    var completedZones = ZONES.filter(function (z) {
      var total = skills.filter(function (s) { return s.data.zone === z.id; }).length;
      return total > 0 && (byZone[z.id] || 0) === total;
    });
    var activeZone = null;
    if (completedZones.length === ZONES.length) {
      activeZone = 'opening';
    } else {
      var bestAt = -1;
      completedZones.forEach(function (z) {
        var t = zoneLast[z.id] || 0;
        if (t >= bestAt) { bestAt = t; activeZone = z.id; }
      });
    }
    var skin = activeZone ? SKINS.filter(function (s) { return s.zone === activeZone; })[0] || null : null;
    if (isNewYearSeason()) {
      var holidaySkin = SKINS.filter(function (s) { return s.id === 'newyear'; })[0];
      if (holidaySkin) skin = holidaySkin;
    }

    var final = completedZones.length === ZONES.length;
    var finalSkin = final ? SKINS.filter(function (s) { return s.id === 'opening'; })[0] || null : null;
    var mainForm = final ? finalSkin : stage;

    return {
      skills: skills,
      unlocked: unlocked,
      count: unlocked.length,
      zones: zones,
      byZone: byZone,
      next: next,
      last: last,
      stage: stage,
      skin: skin,
      final: final,
      finalSkin: finalSkin,
      mainForm: mainForm,
      completedZones: completedZones,
      formLabel: mainForm ? mainForm.title || mainForm.label : stage.label,
      vprCount: vprCount
    };
  }

  function artUnlocked(artifact, progress) {
    return (progress.byZone[artifact.zone] || 0) > 0;
  }

  function skinAvailable(skin, progress) {
    if (skin.seasonal) return isNewYearSeason();
    if (skin.id === 'opening') return ZONES.every(function (z) { return zoneDone(progress, z.id); });
    return zoneDone(progress, skin.zone);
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
      '<button class="kl-trainer-help" id="kl-trainer-help" data-kl="help" aria-label="Как играть?">Как играть?</button>',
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
    var heroPreviewSkin = null;
    var inspectorTab = 'evolution';
    var voiceEnabled = true;
    var voiceAudio = null;
    var voiceSeq = 0;
    var voiceGreeted = false;
    var voiceStatsSig = '';
    var voiceMenusSeen = {};
    var voiceItemsSeen = {};
    try { if (localStorage.getItem('klyuch.voice') === 'off') voiceEnabled = false; } catch (e) {}
    try { voiceGreeted = sessionStorage.getItem('klyuch.voice.greeted') === '1'; } catch (e) {}
    try { voiceStatsSig = sessionStorage.getItem('klyuch.voice.stats.sig') || ''; } catch (e) {}
    try { voiceMenusSeen = JSON.parse(sessionStorage.getItem('klyuch.voice.menus') || '{}') || {}; } catch (e) {}
    try { voiceItemsSeen = JSON.parse(sessionStorage.getItem('klyuch.voice.items') || '{}') || {}; } catch (e) {}
    var toast = shadow.getElementById('kl-toast');
    var toastTimer = null;
    var trainerHelp = shadow.getElementById('kl-trainer-help');
    var currentTrainer = null;
    try {
      var herePath = location.pathname.replace(/\/index\.html$/, '/');
      SKILLS.forEach(function (s) {
        try {
          var skillPath = new URL(s.url, rootUrl).pathname.replace(/\/index\.html$/, '/');
          if (skillPath === herePath) currentTrainer = s;
        } catch (e) {}
      });
    } catch (e) {}
    if (currentTrainer) trainerHelp.classList.add('is-show');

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
      if (open) {
        renderPanel();
        if (voiceEnabled) playPanelVoice(false);
        hint.classList.remove('is-show');
      } else {
        stopVoice();
      }
    }

    var VOICE_TEXTS = {
      none: 'Привет. Я Ключ, механик из этой мастерской. Пока я только начинаю просыпаться — но уже рад, что ты здесь. Давай посмотрим, что мы сможем собрать.',
      some: 'Привет. Смотри, я уже немного изменился. Это наша с тобой работа. Мне правда интересно, каким я стану дальше.',
      all: 'У нас получилось. Я стал Хранителем, но это не только моя заслуга. Спасибо, что мы прошли этот путь вместе.'
    };
    // Voice files are pre-generated by Yandex SpeechKit (filipp, good, ru-RU).

    function currentVoiceKey() {
      var p = compute();
      if (p.zones === 7) return 'all';
      if (p.zones > 0) return 'some';
      return 'none';
    }

    function stopVoice() {
      voiceSeq += 1;
      if (voiceAudio) { try { voiceAudio.pause(); } catch (e) {} voiceAudio = null; }
      try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
    }

    function browserSpeak(text) {
      try {
        if (!('speechSynthesis' in window)) return;
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'ru-RU'; u.rate = 0.95; u.pitch = 0.9;
        var voices = speechSynthesis.getVoices() || [];
        var ru = voices.filter(function (v) { return /^ru/i.test(v.lang || ''); })[0];
        if (ru) u.voice = ru;
        speechSynthesis.speak(u);
      } catch (e) {}
    }

    function speakAudio(file, text) {
      stopVoice();
      var seq = ++voiceSeq;
      try {
        voiceAudio = new Audio(base + file);
        voiceAudio.volume = 0.9;
        voiceAudio.onerror = function () { if (seq === voiceSeq) browserSpeak(text); };
        var promise = voiceAudio.play();
        if (promise && promise.catch) promise.catch(function () { if (seq === voiceSeq) browserSpeak(text); });
      } catch (e) { if (seq === voiceSeq) browserSpeak(text); }
    }

    function statsItems() {
      var p = compute();
      var count = Math.max(0, Math.min(30, p.count));
      var zones = Math.max(0, Math.min(7, p.zones));
      var formId = p.final ? 'opening' : p.stage.id;
      return [
        { file: 'klyuch/voice/stats/intro.ogg', text: 'Смотри, что у нас уже получилось.' },
        { file: 'klyuch/voice/stats/count-' + count + '.ogg', text: 'Твой прогресс: ' + count + ' из 30 навыков.' },
        { file: 'klyuch/voice/stats/zones-' + zones + '.ogg', text: 'Пройдено зон: ' + zones + ' из 7.' },
        { file: 'klyuch/voice/stats/form-' + formId + '.ogg', text: 'Сейчас я — ' + p.formLabel + '.' },
        { file: 'klyuch/voice/stats/outro.ogg', text: 'Спасибо, что помогаешь мне расти.' }
      ];
    }

    function speakQueue(items) {
      stopVoice();
      var seq = ++voiceSeq;
      var index = 0;
      function next() {
        if (seq !== voiceSeq || index >= items.length) return;
        var item = items[index++];
        var called = false;
        function fallback() {
          if (called || seq !== voiceSeq) return;
          called = true;
          browserSpeak(item.text);
          setTimeout(next, 2600);
        }
        try {
          voiceAudio = new Audio(base + item.file);
          voiceAudio.volume = 0.9;
          voiceAudio.onerror = fallback;
          voiceAudio.onended = function () { if (seq === voiceSeq) setTimeout(next, 180); };
          var promise = voiceAudio.play();
          if (promise && promise.catch) promise.catch(fallback);
        } catch (e) { fallback(); }
      }
      next();
    }

    function statsSignature() {
      var p = compute();
      var formId = p.final ? 'opening' : p.stage.id;
      return p.count + '|' + p.zones + '|' + formId;
    }

    function playPanelVoice(forceGreeting) {
      if (!voiceEnabled) return;
      var needGreeting = forceGreeting || !voiceGreeted;
      var sig = statsSignature();
      var needStats = forceGreeting || sig !== voiceStatsSig;
      if (!needGreeting && !needStats) return;
      var items = [];
      if (needGreeting) {
        voiceGreeted = true;
        try { sessionStorage.setItem('klyuch.voice.greeted', '1'); } catch (e) {}
        var key = currentVoiceKey();
        items.push({ file: 'klyuch/voice/greet-' + key + '.ogg', text: VOICE_TEXTS[key] });
      }
      if (needStats) {
        voiceStatsSig = sig;
        try { sessionStorage.setItem('klyuch.voice.stats.sig', sig); } catch (e) {}
        items = items.concat(statsItems());
      }
      speakQueue(items);
    }

    function playMenuVoiceOnce(key) {
      if (!voiceEnabled || voiceMenusSeen[key] || !MENU_VOICES[key]) return;
      voiceMenusSeen[key] = 1;
      try { sessionStorage.setItem('klyuch.voice.menus', JSON.stringify(voiceMenusSeen)); } catch (e) {}
      playVoiceEntry(MENU_VOICES[key]);
    }

    function playItemVoiceOnce(group, id, entry) {
      if (!voiceEnabled || !entry) return;
      var key = group + ':' + id;
      if (voiceItemsSeen[key]) return;
      voiceItemsSeen[key] = 1;
      try { sessionStorage.setItem('klyuch.voice.items', JSON.stringify(voiceItemsSeen)); } catch (e) {}
      playVoiceEntry(entry);
    }

    function goToZoneNext(zoneId) {
      var p = compute();
      var skill = p.skills.filter(function (s) { return s.data.zone === zoneId && !s.unlocked; })[0] || null;
      var zone = ZONES.filter(function (z) { return z.id === zoneId; })[0];
      if (!skill) {
        showToast('Зона «' + (zone ? zone.label : zoneId) + '» уже пройдена полностью.');
        return;
      }
      location.href = rootUrl + skill.data.url;
    }

    function replayStats() {
      if (!voiceEnabled) {
        showToast('Голос выключен — включите 🔊 в панели.');
        return;
      }
      voiceStatsSig = statsSignature();
      try { sessionStorage.setItem('klyuch.voice.stats.sig', voiceStatsSig); } catch (e) {}
      speakQueue(statsItems());
    }

    function setVoice(on) {
      voiceEnabled = !!on;
      try { localStorage.setItem('klyuch.voice', voiceEnabled ? 'on' : 'off'); } catch (e) {}
      if (!voiceEnabled) stopVoice();
      else playPanelVoice(true);
      renderPanel();
    }

    function playVoiceEntry(entry) {
      if (!voiceEnabled || !entry) return;
      speakAudio(entry.file, entry.text);
    }

    function playTrainerHelp() {
      if (!currentTrainer) return;
      stopVoice();
      var seq = ++voiceSeq;
      try {
        voiceAudio = new Audio(base + 'klyuch/voice/trainers/' + currentTrainer.id + '.ogg');
        voiceAudio.volume = 0.9;
        voiceAudio.onerror = function () { fallbackTrainerText(currentTrainer, seq); };
        var promise = voiceAudio.play();
        if (promise && promise.catch) promise.catch(function () { fallbackTrainerText(currentTrainer, seq); });
      } catch (e) { fallbackTrainerText(currentTrainer, seq); }
    }

    function fallbackTrainerText(skill, seq) {
      if (seq !== voiceSeq || !skill) return;
      fetch(base + 'klyuch/voice/trainer-voice.json')
        .then(function (r) { return r.json(); })
        .then(function (map) {
          if (seq === voiceSeq && map[skill.id] && map[skill.id].text) browserSpeak(map[skill.id].text);
        })
        .catch(function () {
          if (seq === voiceSeq) browserSpeak('Это тренажёр «' + skill.title + '». Прочитай задание, выполни его и нажми «Проверить».');
        });
    }

    function setWorld(open) {
      world.classList.toggle('is-open', open);
      world.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (open) { setPanel(false); renderWorld(); playMenuVoiceOnce('world'); }
      else stopVoice();
    }

    function setInspector(open) {
      inspector.classList.toggle('is-open', open);
      inspector.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (open) {
        setPanel(false);
        setWorld(false);
        heroPreviewSkin = null;
        inspectorTab = 'evolution';
        renderInspector();
        playMenuVoiceOnce('hero');
      } else stopVoice();
    }

    function inspectorDefaultInfo() {
      return '<span class="kl-eyebrow">РЕЖИМЫ</span>' +
        '<h3>Сменные образы</h3>' +
        '<p>Режимы — это особые облики, которые открывают пройденные зоны. Они не заменяют рост корпуса.</p>' +
        '<p>Нажми на картинку открытого режима, чтобы рассмотреть его крупнее. Закрытая картинка или название ведут к следующему непройденному тренажёру зоны.</p>';
    }

    function updateInspectorInfo(kind, id) {
      var info = shadow.getElementById('kl-insp-info');
      if (!info) return;
      var p = compute();
      if (kind === 'skin') {
        var skin = SKINS.filter(function (s) { return s.id === id; })[0];
        if (!skin) return;
        var on = skinAvailable(skin, p);
        var zone = ZONES.filter(function (z) { return z.id === skin.zone; })[0];
        info.innerHTML = '<span class="kl-eyebrow">' + esc(zone ? zone.label : 'РЕЖИМ') + '</span>' +
          '<h3>' + esc(skin.title) + '</h3>' +
          '<p>' + esc(skin.text) + '</p>' +
          '<p>' + (on ? 'Режим открыт.' : 'Зона ещё не пройдена.') + '</p>';
      }
    }

    function renderChassisRail(p) {
      var current = STAGES.indexOf(p.stage);
      var stages = STAGES.map(function (s, i) {
        var on = i <= current;
        var active = !p.final && p.stage.id === s.id;
        return '<div class="kl-insp-skin-thumb' + (on ? '' : ' is-locked') + (active ? ' is-selected' : '') + '" title="' + esc(s.label) + '">' +
          '<div class="kl-insp-skin-preview is-static"><img src="' + base + s.image + '" alt=""></div>' +
          '<span class="kl-insp-skin-name is-static">' + esc(s.label) + '</span></div>';
      }).join('');
      var finalOn = p.final;
      var finalActive = p.final;
      stages += '<div class="kl-insp-skin-thumb' + (finalOn ? '' : ' is-locked') + (finalActive ? ' is-selected' : '') + '" title="Открытие">' +
        '<div class="kl-insp-skin-preview is-static"><img src="' + base + 'klyuch/skins/opening-small.webp" alt=""></div>' +
        '<span class="kl-insp-skin-name is-static">Открытие</span></div>';
      return stages;
    }

    function inspectorEvolutionInfo(p) {
      var stageText = {
        base: 'Подмастерье: базовый корпус, простой фартук и первые инструменты. Каждый навык делает Ключа точнее.',
        mechanic: 'Механик: защитные элементы, очки, набор инструментов и более яркий ключ в груди.',
        keeper: 'Хранитель: короткая рабочая куртка, кожаный держатель инструментов и связка ключей.',
        opening: 'Открытие: полная сборка. Ключ прошёл все семь зон и собрал всё, что было открыто.'
      };
      var title = p.final ? 'Открытие' : p.stage.label;
      var desc = p.final ? stageText.opening : (stageText[p.stage.id] || stageText.base);
      var modulesOn = p.completedZones.length;
      var modules = MODULES.map(function (m) {
        var on = zoneDone(p, m.zone);
        return '<div class="kl-evo-module' + (on ? ' is-open' : ' is-locked') + '" title="' + esc(m.title + (on ? '' : ' — зона ещё не пройдена')) + '">' +
          '<img src="' + base + m.image + '" alt=""><span>' + esc(m.short || m.title) + '</span></div>';
      }).join('');
      var next = '';
      var statusLine;
      if (p.final) {
        statusLine = 'Корпус: <b>' + esc(p.stage.label) + '</b> · все 7 зон собраны · финальная сборка.';
      } else {
        if (p.count < 10) next = 'До Механика: ' + (10 - p.count) + ' навыков.';
        else if (p.count < 20) next = 'До Хранителя: ' + (20 - p.count) + ' навыков.';
        statusLine = 'Корпус: <b>' + esc(p.stage.label) + '</b> · навыков: ' + p.count + '/30' + (next ? ' · ' + esc(next) : '') + '.';
      }
      return '<span class="kl-eyebrow">ЭВОЛЮЦИЯ</span>' +
        '<h3>' + esc(title) + '</h3>' +
        '<p>' + esc(desc) + '</p>' +
        '<p>' + statusLine + '</p>' +
        '<div class="kl-insp-modules-head"><span>МОДУЛИ ЗОН</span><span>' + modulesOn + ' / 7</span></div>' +
        '<div class="kl-evo-modules">' + modules + '</div>' +
        '<p style="margin-top:12px">Режимы — отдельные образы за зоны. Они не заменяют корпус и его рост.</p>';
    }

    function renderInspector() {
      var p = compute();
      var isEvo = inspectorTab !== 'modes';
      var selected = heroPreviewSkin ? SKINS.filter(function (s) { return s.id === heroPreviewSkin; })[0] : p.skin;
      if (!selected) selected = p.skin;
      var selectedImage;
      var selectedBg;
      var rail;
      var info;
      if (isEvo) {
        selectedImage = p.final && p.finalSkin ? p.finalSkin.imageLarge : (p.stage.large || p.stage.image);
        selectedBg = p.final ? 'klyuch/zones/opening.webp' : 'klyuch/workshop.webp';
        rail = renderChassisRail(p);
        info = inspectorEvolutionInfo(p);
      } else {
        selectedImage = selected ? selected.imageLarge : (p.stage.large || p.stage.image);
        selectedBg = selected
          ? (selected.zone === 'newyear' ? 'klyuch/workshop.webp' : 'klyuch/zones/' + selected.zone + '.webp')
          : 'klyuch/workshop.webp';
        var availableSkins = SKINS.filter(function (s) { return !s.seasonal || isNewYearSeason(); });
        rail = availableSkins.map(function (s) {
          var on = skinAvailable(s, p);
          var active = selected && selected.id === s.id;
          var name = s.seasonal
            ? '<span class="kl-insp-skin-name is-static">' + esc(s.title) + '</span>'
            : '<button type="button" class="kl-insp-skin-name" data-kl="zone-next" data-zone="' + esc(s.zone) + '" title="Перейти к следующему непройденному тренажёру зоны">' + esc(s.title) + '</button>';
          return '<div class="kl-insp-skin-thumb' + (on ? '' : ' is-locked') + (active ? ' is-selected' : '') + '">' +
            '<button type="button" class="kl-insp-skin-preview" data-kl="inspect-skin" data-skin="' + esc(s.id) + '" aria-label="' + esc('Рассмотреть режим ' + s.title + (on ? '' : ' — закрыт')) + '">' +
            '<img src="' + base + s.imageSmall + '" alt=""></button>' + name + '</div>';
        }).join('');
        info = inspectorDefaultInfo();
      }
      inspector.style.backgroundImage = 'linear-gradient(90deg,rgba(3,15,23,.93),rgba(3,15,23,.65)),url("' + base + selectedBg + '")';
      inspector.innerHTML = '<div class="kl-inspector-inner">' +
        '<div class="kl-inspector-head"><div><span class="kl-eyebrow">КРУПНЫЙ ПЛАН</span><h2>Ключ</h2>' +
        '<p>Эволюция Ключа: корпус растёт вместе с навыками, а семь зон открывают модули и режимы.</p>' +
        '<div class="kl-insp-tabs">' +
        '<button type="button" class="kl-insp-tab' + (isEvo ? ' is-active' : '') + '" data-kl="insp-tab" data-tab="evolution">Эволюция</button>' +
        '<button type="button" class="kl-insp-tab' + (!isEvo ? ' is-active' : '') + '" data-kl="insp-tab" data-tab="modes">Режимы</button>' +
        '</div></div>' +
        '<button type="button" class="kl-x" data-kl="close-inspector" aria-label="Закрыть крупный план">×</button></div>' +
        '<div class="kl-inspector-layout">' +
        '<div class="kl-insp-skin-rail" aria-label="' + (isEvo ? 'Эволюция корпуса' : 'Режимы Ключа') + '">' + rail + '</div>' +
        '<div class="kl-inspector-stage" aria-label="Ключ крупным планом">' +
        '<img class="kl-insp-base" src="' + base + selectedImage + '" alt="">' +
        '</div>' +
        '<aside class="kl-insp-info" id="kl-insp-info">' + info + '</aside>' +
        '</div>' +
        '</div>';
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
      playItemVoiceOnce('artifact', id, ARTIFACT_VOICES[id]);
    }

    function closeArtifact() {
      artifactModal.classList.remove('is-open');
      artifactModal.setAttribute('aria-hidden', 'true');
      stopVoice();
    }

    function renderPanel() {
      var p = compute();
      var zoneHtml = ZONES.map(function (z) {
        var total = p.skills.filter(function (s) { return s.data.zone === z.id; }).length;
        var on = p.byZone[z.id] || 0;
        var pct = total ? Math.round(on / total * 100) : 0;
        return '<div class="kl-zone-row">' +
          '<button type="button" class="kl-zone-link" data-kl="zone-next" data-zone="' + esc(z.id) + '" title="Перейти к следующему непройденному тренажёру">' + esc(z.label) + '</button>' +
          '<div class="kl-zone-track"><div class="kl-zone-fill" style="width:' + pct + '%"></div></div>' +
          '<b>' + on + '/' + total + '</b></div>';
      }).join('');

      panel.innerHTML = '<div class="kl-panel-head">' +
        '<div><span class="kl-eyebrow">ТВОЙ НАПАРНИК</span><span class="kl-panel-title">КЛЮЧ</span>' +
        '<span class="kl-panel-stage">' + esc(p.formLabel) + '</span></div>' +
        '<div class="kl-head-actions">' +
        '<button type="button" class="kl-voice-btn' + (voiceEnabled ? '' : ' is-off') + '" data-kl="voice" aria-pressed="' + (voiceEnabled ? 'true' : 'false') + '" aria-label="Голос Ключа" title="' + (voiceEnabled ? 'Выключить голос' : 'Включить голос') + '">' + (voiceEnabled ? '🔊' : '🔇') + '</button>' +
        '<button type="button" class="kl-x" data-kl="close-panel" aria-label="Закрыть панель">×</button></div></div>' +
        '<div class="kl-panel-subhead"><span>ПРОГРЕСС ПО ЗОНАМ</span><button type="button" class="kl-stats-play" data-kl="stats" aria-label="Озвучить статистику" title="Озвучить статистику">▶</button></div>' +
        '<div class="kl-zone-progress">' + zoneHtml + '</div>' +
        '<div class="kl-panel-actions">' +
        '<button type="button" class="kl-world-btn" data-kl="open-inspector">Герой</button>' +
        '<button type="button" class="kl-inspector-btn" data-kl="open-world">Мастерская</button>' +
        '</div>' +
        '<div class="kl-panel-note">Прогресс хранится в этом браузере. Названия зон ведут к следующему тренажёру.</div>';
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
        '<span>' + p.zones + ' / 7 зон · ' + esc(p.formLabel) + '</span></div>' +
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
      character.src = base + (p.final && p.finalSkin ? p.finalSkin.imageSmall : p.stage.image);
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
      if (action === 'zone-next') { goToZoneNext(el.getAttribute('data-zone')); return; }
      if (action === 'stats') { replayStats(); return; }
      if (action === 'help') { playTrainerHelp(); return; }
      if (action === 'voice') { setVoice(!voiceEnabled); return; }
      if (action === 'close-panel') { setPanel(false); return; }
      if (action === 'open-world') { setWorld(true); return; }
      if (action === 'close-world') { setWorld(false); return; }
      if (action === 'open-inspector') { setInspector(true); return; }
      if (action === 'close-inspector') { setInspector(false); return; }
      if (action === 'insp-tab') {
        inspectorTab = el.getAttribute('data-tab') === 'modes' ? 'modes' : 'evolution';
        renderInspector();
        return;
      }
      if (action === 'inspect-skin') {
        var skinId = el.getAttribute('data-skin');
        var skin = SKINS.filter(function (s) { return s.id === skinId; })[0];
        if (!skin) return;
        if (skinAvailable(skin, compute())) {
          heroPreviewSkin = skin.id;
          renderInspector();
          updateInspectorInfo('skin', skin.id);
          playItemVoiceOnce('skin', skin.id, SKIN_VOICES[skin.id]);
        } else {
          goToZoneNext(skin.zone);
        }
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
      var el = e.target.closest ? e.target.closest('[data-kl="inspect-skin"]') : null;
      if (!el) return;
      updateInspectorInfo('skin', el.getAttribute('data-skin'));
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
