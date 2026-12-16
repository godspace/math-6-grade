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
    { id: 'paint', label: 'Дроби' },
    { id: 'bench', label: 'Уравнения' },
    { id: 'storage', label: 'Делимость' },
    { id: 'furniture', label: 'Геометрия' },
    { id: 'showcase', label: 'Проценты' },
    { id: 'delivery', label: 'Движение' },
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
    hero: { file: 'klyuch/voice/menu-hero-evolution.ogg', text: 'Это моя эволюция. Семь зон открывают семь систем. Выбирай модуль, чтобы рассмотреть. Если система ещё не установлена, я сначала предупрежу, куда мы пойдём.' },
    'world-none': { file: 'klyuch/voice/menu-world-none.ogg', text: 'Это лаборатория. Пока здесь пусто: только мои детали на столе, пустые гнёзда и ни одного чипа. Здесь будет собираться мой корпус. Начнём с первого задания?' },
    'world-some': { file: 'klyuch/voice/menu-world-some.ogg', text: 'Это лаборатория. Здесь уже появились первые следы работы: чипы, пластины, детали. Но не все системы ещё собраны. Продолжим?' },
    'world-all': { file: 'klyuch/voice/menu-world-all.ogg', text: 'Это лаборатория. Все семь систем на месте. Здесь собрано всё, что мы прошли: слепки и чипы. Я собрал себя. Спасибо, что был рядом.' }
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
    paint: { file: 'klyuch/voice/artifacts/plate-paint.ogg', text: 'Доли. Знак зоны «Дроби». Целое можно разделить на части — и снова собрать.' },
    bench: { file: 'klyuch/voice/artifacts/plate-bench.ogg', text: 'Равновесие. Знак зоны «Уравнения». Что делаешь с одной стороной, делаешь с другой.' },
    storage: { file: 'klyuch/voice/artifacts/plate-storage.ogg', text: 'Кратность. Знак зоны «Делимость». Числа состоят из кратных блоков, и это можно увидеть.' },
    furniture: { file: 'klyuch/voice/artifacts/plate-furniture.ogg', text: 'Форма. Знак зоны «Геометрия». Форма — это отношения размеров и углов.' },
    showcase: { file: 'klyuch/voice/artifacts/plate-showcase.ogg', text: 'Сотая доля. Знак зоны «Проценты». Процент — это доля, которую договорились считать от ста.' },
    delivery: { file: 'klyuch/voice/artifacts/plate-delivery.ogg', text: 'Вектор. Знак зоны «Движение». У движения есть направление, путь и время.' },
    opening: { file: 'klyuch/voice/artifacts/plate-opening.ogg', text: 'Сборка. Полная схема Ключа. Семь идей сошлись в одного инженера.' }
  };

  var MODULE_VOICES = {
    paint: { file: 'klyuch/voice/modules/paint.ogg?v=20261216m', text: 'Новая система «Гидроячейки» установлена. Пластина «Доли» завершена и заняла своё место в архиве.' },
    bench: { file: 'klyuch/voice/modules/bench.ogg?v=20261216m', text: 'Новая система «Балансир» установлена. Пластина «Равновесие» — в архиве.' },
    storage: { file: 'klyuch/voice/modules/storage.ogg?v=20261216m', text: 'Новая система «Кассетник» установлена. Пластина «Кратность» — в архиве.' },
    furniture: { file: 'klyuch/voice/modules/furniture.ogg?v=20261216m', text: 'Новая система «Угломер» установлена. Пластина «Форма» — в архиве.' },
    showcase: { file: 'klyuch/voice/modules/showcase.ogg?v=20261216m', text: 'Новая система «Визор» установлена. Пластина «Сотая доля» — в архиве.' },
    delivery: { file: 'klyuch/voice/modules/delivery.ogg?v=20261216m', text: 'Новая система «Омниколёса» установлена. Пластина «Вектор» — в архиве.' },
    opening: { file: 'klyuch/voice/modules/opening.ogg?v=20261216m', text: 'Новая система «Порт» установлена. Пластина «Сборка» завершает архив. Ключ собран.' }
  };

  var ARTIFACTS = [
    { id: 'paint', zone: 'paint', title: 'Доли', subtitle: 'Слепок зоны «Дроби»', image: 'klyuch/artifacts/plates/paint.webp', text: 'Круг, разделённый на сектора. Первый знак памяти о том, что целое можно делить на части и снова собирать.' },
    { id: 'bench', zone: 'bench', title: 'Равновесие', subtitle: 'Слепок зоны «Уравнения»', image: 'klyuch/artifacts/plates/bench.webp', text: 'Коромысло с двумя грузами. Знак того, что уравнение — это равновесие, а не приказ.' },
    { id: 'storage', zone: 'storage', title: 'Кратность', subtitle: 'Слепок зоны «Делимость»', image: 'klyuch/artifacts/plates/storage.webp', text: 'Соты из групп. Знак того, что числа состоят из кратных блоков, и это можно увидеть.' },
    { id: 'furniture', zone: 'furniture', title: 'Форма', subtitle: 'Слепок зоны «Геометрия»', image: 'klyuch/artifacts/plates/furniture.webp', text: 'Треугольник, дуги и угол. Знак того, что форма — это отношения размеров и углов.' },
    { id: 'showcase', zone: 'showcase', title: 'Сотая доля', subtitle: 'Слепок зоны «Проценты»', image: 'klyuch/artifacts/plates/showcase.webp', text: 'Сетка из ста клеток. Знак того, что процент — это доля, которую договорились считать от ста.' },
    { id: 'delivery', zone: 'delivery', title: 'Вектор', subtitle: 'Слепок зоны «Движение»', image: 'klyuch/artifacts/plates/delivery.webp', text: 'Стрелка на траектории. Знак того, что у движения есть направление, путь и время.' },
    { id: 'opening', zone: 'opening', title: 'Сборка', subtitle: 'Слепок зоны «Открытие»', image: 'klyuch/artifacts/plates/opening.webp', text: 'Полная схема Ключа. Семь идей сошлись в одного инженера; это не финиш, а допуск к следующей задаче.' }
  ];

  var MODULES = [
    { id: 'paint', zone: 'paint', layer: 'fractions', title: 'Гидроячейки', subtitle: 'Смешение', image: 'klyuch/evolution/thumbs/fractions.png', text: 'Две измерительные ячейки с синей и янтарной жидкостью. Ключ смешивает компоненты в точных долях.' },
    { id: 'bench', zone: 'bench', layer: 'equations', title: 'Балансир', subtitle: 'Равновесие', image: 'klyuch/evolution/thumbs/equations.png', text: 'Тонкая балансировочная полоса на корпусе. Ключ находит неизвестное и удерживает равновесие.' },
    { id: 'storage', zone: 'storage', layer: 'divisibility', title: 'Кассетник', subtitle: 'Кассеты', image: 'klyuch/evolution/thumbs/divisibility.png', text: 'Бокс с четырьмя кассетами. Ключ раскладывает детали на группы и кратные модули.' },
    { id: 'furniture', zone: 'furniture', layer: 'geometry', title: 'Угломер', subtitle: 'Углы', image: 'klyuch/evolution/thumbs/geometry.png', text: 'Дуги-транспортиры на плечах. Ключ измеряет углы, размеры и строит форму.' },
    { id: 'showcase', zone: 'showcase', layer: 'percents', title: 'Визор', subtitle: 'Оптика', image: 'klyuch/evolution/thumbs/percents.png', text: 'Улучшенный визор с HUD и кольцевым датчиком. Ключ видит долю, скидку и стоимость.' },
    { id: 'delivery', zone: 'delivery', layer: 'motion', title: 'Омниколёса', subtitle: 'Привод', image: 'klyuch/evolution/thumbs/motion.png', text: 'Ботинки с колёсами. Ключ быстрее добирается до задачи по координатам.' },
    { id: 'opening', zone: 'opening', layer: 'opening', title: 'Порт', subtitle: 'Доступ', image: 'klyuch/evolution/thumbs/opening.png', text: 'Экран-интерфейс на предплечье. Ключ открывает мастерскую и завершает сборку.' }
  ];
  var SECTION_NAMES = {
    paint: 'Смесительная',
    bench: 'Стенд равновесия',
    storage: 'Сборочный цех',
    furniture: 'Конструкторская',
    showcase: 'Энергоцентр',
    delivery: 'Навигационная',
    opening: 'Пульт запуска'
  };
  var SECTION_ARTS = {
    paint: 'mixing', bench: 'balance', storage: 'assembly', furniture: 'design',
    showcase: 'energy', delivery: 'navigation', opening: 'launch'
  };
  var activeModuleId = null;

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

    var completedZones = ZONES.filter(function (z) {
      var total = skills.filter(function (s) { return s.data.zone === z.id; }).length;
      return total > 0 && (byZone[z.id] || 0) === total;
    });
    var final = completedZones.length === ZONES.length;

    var defaultZone = null;
    if (final) {
      defaultZone = 'opening';
    } else {
      var bestAt = -1;
      completedZones.forEach(function (z) {
        var t = zoneLast[z.id] || 0;
        if (t >= bestAt) { bestAt = t; defaultZone = z.id; }
      });
    }
    var completedById = {};
    completedZones.forEach(function (z) { completedById[z.id] = true; });
    var activeModule = null;
    if (activeModuleId && completedById[activeModuleId]) {
      activeModule = MODULES.filter(function (m) { return m.id === activeModuleId; })[0] || null;
    }
    if (!activeModule && defaultZone) {
      activeModule = MODULES.filter(function (m) { return m.zone === defaultZone; })[0] || null;
    }

    return {
      skills: skills,
      unlocked: unlocked,
      count: unlocked.length,
      zones: zones,
      byZone: byZone,
      next: next,
      last: last,
      final: final,
      completedZones: completedZones,
      activeZone: activeModule ? activeModule.zone : null,
      activeModule: activeModule,
      formLabel: final ? 'Открытие' : (activeModule ? activeModule.title : 'Прототип'),
      vprCount: vprCount
    };
  }

  function artUnlocked(artifact, progress) {
    return (progress.byZone[artifact.zone] || 0) > 0;
  }

  function artComplete(artifact, progress) {
    return zoneDone(progress, artifact.zone);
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
    link.href = base + 'companion.css?v=20261216u';
    shadow.appendChild(link);

    var ui = document.createElement('div');
    ui.innerHTML = [
      '<button class="kl-klyuch" data-kl="toggle" aria-expanded="false" aria-label="Ключ: открыть прогресс" title="Ключ">',
      '  <span class="kl-avatar" id="kl-character" aria-hidden="true"></span>',
      '</button>',
      '<div class="kl-klyuch-hint" id="kl-hint"></div>',
      '<button class="kl-trainer-help" id="kl-trainer-help" data-kl="help" aria-label="Как играть?">Как играть?</button>',
      '<aside class="kl-panel" id="kl-panel" aria-hidden="true"></aside>',
      '<div class="kl-world" id="kl-world" aria-hidden="true"></div>',
      '<div class="kl-artifact-modal" id="kl-artifact-modal" aria-hidden="true"></div>',
      '<div class="kl-module-modal" id="kl-module-modal" aria-hidden="true"></div>',
      '<div class="kl-lock-modal" id="kl-lock-modal" aria-hidden="true"></div>',
      '<div class="kl-intro" id="kl-intro" aria-hidden="true"></div>',
      '<div class="kl-inspector" id="kl-inspector" aria-hidden="true"></div>',
      '<div class="kl-toast" id="kl-toast" role="status" aria-live="polite"></div>'
    ].join('');
    shadow.appendChild(ui);

    var character = shadow.getElementById('kl-character');
    var hint = shadow.getElementById('kl-hint');
    var panel = shadow.getElementById('kl-panel');
    var world = shadow.getElementById('kl-world');
    var artifactModal = shadow.getElementById('kl-artifact-modal');
    var moduleModal = shadow.getElementById('kl-module-modal');
    var lockModal = shadow.getElementById('kl-lock-modal');
    var intro = shadow.getElementById('kl-intro');
    var introScene = 0;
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
      none: 'Привет. Я Ключ. Память не загрузилась: блок низкоуровневой памяти ещё не активирован. Зато лаборатория вокруг выглядит так, будто здесь разбирали именно меня. Детали, модули, разъёмы — всё сходится. Либо я на ремонте, либо меня не дособрали. В груди — ключ. Что он открывает — без понятия. И как всё это работает, я тоже пока не знаю. Но рядом есть задания. Ты ведь умеешь решать? Давай проверим на первом — и посмотрим, что изменится.',
      some: 'Привет. Я Ключ. Ты уже запустил часть систем. Я всё ещё не знаю, кто я, но, кажется, дело идёт. Продолжим?',
      all: 'Привет. Я Ключ. Все семь систем на месте. Я собрал себя — но всё ещё не знаю, кто я. Зато теперь могу это выяснить. Спасибо, что прошёл этот путь со мной.'
    };
    // Voice files are pre-generated by Yandex SpeechKit (ermil, good, ru-RU).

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
      var activeKey = p.final ? 'final' : (p.activeModule ? p.activeModule.id : 'base');
      var activeText = p.final
        ? 'Все семь систем установлены. Ключ собран полностью.'
        : (p.activeModule ? 'Сейчас активна система «' + p.activeModule.title + '».' : 'Корпус пока пуст. Первая система ещё впереди.');
      return [
        { file: 'klyuch/voice/stats/intro.ogg', text: 'Смотри, что у нас уже получилось.' },
        { file: 'klyuch/voice/stats/count-' + count + '.ogg', text: 'Твой прогресс: ' + count + ' из 30 навыков.' },
        { file: 'klyuch/voice/stats/zones-' + zones + '.ogg', text: 'Пройдено зон: ' + zones + ' из 7.' },
        { file: 'klyuch/voice/stats/active-' + activeKey + '.ogg?v=20261216m', text: activeText },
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
      var active = p.final ? 'final' : (p.activeModule ? p.activeModule.id : 'base');
      return p.count + '|' + p.zones + '|' + active;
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
        items.push({ file: 'klyuch/voice/greet-' + key + '.ogg?v=20261216i', text: VOICE_TEXTS[key] });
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

    function worldVoiceKey() {
      var p = compute();
      if (p.final) return 'world-all';
      if (p.count > 0) return 'world-some';
      return 'world-none';
    }

    function setWorld(open) {
      world.classList.toggle('is-open', open);
      world.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (open) { setPanel(false); renderWorld(); playMenuVoiceOnce(worldVoiceKey()); }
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

    function avatarLayerHtml(p, activeId, kind) {
      var baseClass = kind === 'hero' ? 'kl-insp-image' : 'kl-avatar-base';
      var layerClass = kind === 'hero' ? 'kl-insp-image' : 'kl-avatar-layer';
      var html = '<img class="' + baseClass + '" src="' + base + 'klyuch/evolution/rig/base.png" alt="">';
      MODULES.forEach(function (m) {
        if (!zoneDone(p, m.zone)) return;
        html += '<img class="' + layerClass + (m.id === activeId ? ' is-active' : '') + '" src="' + base + 'klyuch/evolution/rig/' + m.layer + '.png" alt="">';
      });
      return html;
    }

    function moduleRailHtml(p, activeId) {
      return MODULES.map(function (m) {
        var on = zoneDone(p, m.zone);
        var active = m.id === activeId;
        return '<div class="kl-insp-skin-thumb' + (on ? '' : ' is-locked') + (active ? ' is-selected' : '') + '">' +
          '<button type="button" class="kl-insp-skin-preview" data-kl="inspect-module" data-module="' + esc(m.id) + '" aria-label="' + esc('Система ' + m.title + (on ? '' : ' — закрыта')) + '" title="' + esc(m.title + (on ? '' : ' — зона ещё не пройдена')) + '">' +
          '<img src="' + base + m.image + '" alt=""></button></div>';
      }).join('');
    }

    function inspectorModuleInfo(p, active) {
      if (!active) {
        return '<span class="kl-eyebrow">ПРОТОТИП</span>' +
          '<h3>Память не загружена</h3>' +
          '<p>Пройди первую зону, и я начну собираться.</p>' +
          '<p>Установлено систем: <b>0 / 7</b>. Активная система: нет.</p>';
      }
      var count = p.completedZones.length;
      var title = p.final ? 'Полная сборка' : active.title;
      var lead = p.final ? 'Все семь систем установлены и работают вместе.' : active.text;
      var status = p.final
        ? 'Установлено систем: <b>7 / 7</b>. Активная система — ' + active.title + '.'
        : 'Установлено систем: <b>' + count + ' / 7</b>. Активная система — ' + active.title + '.';
      return '<span class="kl-eyebrow">' + (p.final ? 'ФИНАЛЬНАЯ СБОРКА' : 'ЭВОЛЮЦИЯ') + '</span>' +
        '<h3>' + esc(title) + '</h3>' +
        '<p>' + esc(lead) + '</p>' +
        '<p>' + status + '</p>';
    }

    function renderInspector() {
      var p = compute();
      var active = p.activeModule;
      var activeId = active ? active.id : null;
      var selectedBg = 'klyuch/lab.webp';
      inspector.style.backgroundImage = 'linear-gradient(90deg,rgba(3,15,23,.93),rgba(3,15,23,.65)),url("' + base + selectedBg + '")';
      inspector.innerHTML = '<div class="kl-inspector-inner">' +
        '<div class="kl-inspector-head"><div><span class="kl-eyebrow">КРУПНЫЙ ПЛАН</span><h2>Ключ</h2>' +
        '<p>Семь систем. Один корпус. Один ключ в груди.</p></div>' +
        '<button type="button" class="kl-x" data-kl="close-inspector" aria-label="Закрыть крупный план">×</button></div>' +
        '<div class="kl-inspector-layout">' +
        '<div class="kl-insp-skin-rail" aria-label="Системы Ключа">' + moduleRailHtml(p, activeId) + '</div>' +
        '<div class="kl-inspector-stage" aria-label="Ключ крупным планом">' +
        '<div class="kl-insp-stack">' + avatarLayerHtml(p, activeId, 'hero') + '</div>' +
        '</div>' +
        '<aside class="kl-insp-info" id="kl-insp-info">' + inspectorModuleInfo(p, active) + '</aside>' +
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
      var extra = artComplete(artifact, p)
        ? 'Слепок завершён и закреплён в архиве.'
        : (artifact.zone === 'opening' && p.vprCount > 0
          ? 'Уже решено заданий ВПР: ' + p.vprCount + '. Слепок ещё проявляется.'
          : 'Слепок ещё проявляется: зона не завершена.');
      artifactModal.innerHTML = '<div class="kl-artifact-dialog kl-plate-dialog">' +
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

    var CELEBRATED_KEY = 'klyuch.celebrated.v1';

    function readCelebrated() {
      try {
        var raw = localStorage.getItem(CELEBRATED_KEY);
        if (raw == null) return null;
        var val = JSON.parse(raw);
        return Array.isArray(val) ? val : null;
      } catch (e) { return null; }
    }

    function writeCelebrated(list) {
      try { localStorage.setItem(CELEBRATED_KEY, JSON.stringify(list)); } catch (e) {}
    }

    function initCelebrations() {
      if (readCelebrated() !== null) return;
      var p = compute();
      writeCelebrated(p.completedZones.map(function (z) { return z.id; }));
    }

    function findModuleForZone(zoneId) {
      return MODULES.filter(function (m) { return m.zone === zoneId; })[0] || null;
    }

    function findArtifactForZone(zoneId) {
      return ARTIFACTS.filter(function (a) { return a.zone === zoneId; })[0] || null;
    }

    function showModuleCelebration(zoneId) {
      var p = compute();
      var mod = findModuleForZone(zoneId);
      var art = findArtifactForZone(zoneId);
      if (!mod || !art) return;
      moduleModal.innerHTML = '<div class="kl-module-dialog">' +
        '<button type="button" class="kl-x" data-kl="close-module" aria-label="Закрыть поздравление">×</button>' +
        '<div class="kl-module-stage" aria-label="Новый модуль Ключа"><div class="kl-module-stack">' + avatarLayerHtml(p, mod.id, 'hero') + '</div></div>' +
        '<div class="kl-module-copy"><span class="kl-eyebrow">НОВАЯ СИСТЕМА</span>' +
        '<h3>' + esc(mod.title) + '</h3>' +
        '<img class="kl-module-plate" src="' + base + art.image + '" alt="Слепок «' + esc(art.title) + '»">' +
        '<p>' + esc(mod.text) + '</p>' +
        '<p>Система встала в корпус. Пластина «' + esc(art.title) + '» завершена и закреплена в архиве.</p>' +
        '<button type="button" class="kl-module-continue" data-kl="close-module">Продолжить</button>' +
        '</div></div>';
      moduleModal.classList.add('is-open');
      moduleModal.setAttribute('aria-hidden', 'false');
      playItemVoiceOnce('module', zoneId, MODULE_VOICES[zoneId]);
    }

    function closeModuleCelebration() {
      moduleModal.classList.remove('is-open');
      moduleModal.setAttribute('aria-hidden', 'true');
      maybeCelebrate();
      if (!moduleModal.classList.contains('is-open') && window.RewardSystem && typeof window.RewardSystem.flushPendingAd === 'function') {
        window.RewardSystem.flushPendingAd();
      }
    }

    function maybeCelebrate() {
      if (document.body.classList.contains('kl-ad-open')) return;
      if (moduleModal.classList.contains('is-open')) return;
      var seen = readCelebrated();
      if (!seen) return;
      var p = compute();
      var next = p.completedZones.filter(function (z) { return seen.indexOf(z.id) < 0; })[0];
      if (!next) return;
      seen.push(next.id);
      writeCelebrated(seen);
      showModuleCelebration(next.id);
    }

    window.Klyuch = window.Klyuch || {};
    window.Klyuch.hasPendingCelebration = function () {
      var seen = readCelebrated();
      if (!seen) return false;
      var p = compute();
      return p.completedZones.some(function (z) { return seen.indexOf(z.id) < 0; });
    };

    function openLockModal(mod) {
      var p = compute();
      var zone = ZONES.filter(function (z) { return z.id === mod.zone; })[0];
      if (!zone) return;
      var remaining = p.skills.filter(function (s) { return s.data.zone === mod.zone && !s.unlocked; });
      var next = remaining[0];
      if (!next) return;
      var voiceText = 'Модуль «' + mod.title + '» ещё не установлен. Зона «' + zone.label +
        '» не завершена. Следующий тренажёр — «' + next.data.title + '». Нажми «Перейти», если готов.';
      lockModal.innerHTML = '<div class="kl-lock-dialog">' +
        '<button type="button" class="kl-x" data-kl="close-lock" aria-label="Закрыть предупреждение">×</button>' +
        '<span class="kl-eyebrow">СИСТЕМА ЕЩЁ НЕ УСТАНОВЛЕНА</span>' +
        '<h3>«' + esc(mod.title) + '»</h3>' +
        '<p>Модуль появится, когда зона «' + esc(zone.label) + '» будет пройдена полностью. Осталось навыков: <b>' + remaining.length + '</b>.</p>' +
        '<p>Следующий тренажёр: <b>«' + esc(next.data.title) + '»</b>.</p>' +
        '<p class="kl-lock-warning">Ты сейчас перейдёшь на страницу этого тренажёра. Можно остаться в архиве и вернуться позже.</p>' +
        '<div class="kl-lock-actions">' +
        '<button type="button" class="kl-lock-stay" data-kl="close-lock">Остаться</button>' +
        '<button type="button" class="kl-lock-go" data-kl="confirm-zone" data-url="' + esc(next.data.url) + '">Перейти к тренажёру</button>' +
        '</div></div>';
      lockModal.classList.add('is-open');
      lockModal.setAttribute('aria-hidden', 'false');
      if (voiceEnabled) speakAudio('klyuch/voice/locked/' + next.data.id + '.ogg?v=20261216m', voiceText);
    }

    function closeLockModal() {
      lockModal.classList.remove('is-open');
      lockModal.setAttribute('aria-hidden', 'true');
      stopVoice();
    }

    function introSeen() {
      try { return localStorage.getItem('klyuch.intro.seen.v1') === '1'; } catch (e) { return false; }
    }

    function updateAttract() {
      if (!character) return;
      character.classList.toggle('is-attracting', !introSeen());
    }

    function showIntro() {
      stopVoice();
      intro.innerHTML = '<div class="kl-intro-inner kl-intro-single">' +
        '<button type="button" class="kl-intro-skip" data-kl="close-intro" aria-label="Пропустить завязку">Пропустить</button>' +
        '<div class="kl-intro-copy">' +
        '<span class="kl-eyebrow">ЗАВЯЗКА</span><h1>Ключ</h1><p class="kl-intro-sub">Прототип инженерного робота</p>' +
        '<div class="kl-intro-dialogue"><span class="kl-intro-speaker">КЛЮЧ</span>' +
        '<p>Привет. Я Ключ. Память не загрузилась: блок низкоуровневой памяти ещё не активирован.</p>' +
        '<p>Зато лаборатория вокруг выглядит так, будто здесь разбирали именно меня. Детали, модули, разъёмы — всё сходится. Либо я на ремонте, либо меня не дособрали.</p>' +
        '<p>В груди — ключ. Что он открывает — без понятия.</p>' +
        '<p>И как всё это работает, я тоже пока не знаю. Но рядом есть задания. Ты ведь умеешь решать? Давай проверим на первом — и посмотрим, что изменится.</p></div>' +
        '<div class="kl-intro-actions"><button type="button" class="kl-intro-listen" data-kl="intro-voice">▶ Послушать Ключа</button>' +
        '<button type="button" class="kl-intro-enter" data-kl="close-intro">Войти в лабораторию</button></div>' +
        '<span class="kl-intro-voice-note" id="kl-intro-voice-note"></span>' +
        '</div></div>';
      intro.classList.add('is-open'); intro.setAttribute('aria-hidden', 'false');
      try { localStorage.setItem('klyuch.intro.seen.v1', '1'); } catch (e) {}
      updateAttract();
    }

    function closeIntro() {
      intro.classList.remove('is-open'); intro.setAttribute('aria-hidden', 'true');
      stopVoice();
      updateAttract();
    }

    function introVoice() {
      var note = shadow.getElementById('kl-intro-voice-note');
      if (!voiceEnabled) {
        if (note) note.textContent = 'Голос выключен — включи 🔊 в панели.';
        return;
      }
      voiceGreeted = true;
      try { sessionStorage.setItem('klyuch.voice.greeted', '1'); } catch (e) {}
      if (note) note.textContent = 'Ключ говорит…';
      speakAudio('klyuch/voice/greet-none.ogg?v=20261216i', VOICE_TEXTS.none);
    }

    function maybeShowIntro() {
      if (!/\/$/.test(location.pathname) && !/\/index\.html$/.test(location.pathname)) return;
      try { if (localStorage.getItem('klyuch.intro.seen.v1') === '1') return; } catch (e) {}
      showIntro();
    }


    function renderPanel() {
      var p = compute();
      var systems = p.completedZones.length;
      var memory = systems === 7 ? 'восстановлена' : (systems ? 'восстанавливается' : 'не активна');
      var keyState = systems === 7 ? 'проворачивается' : (systems ? 'ждёт полной сборки' : 'не проворачивается');
      var stageText = systems === 7 ? 'Сборка завершена' : (systems ? 'Системы: ' + systems + ' / 7' : 'Память не загружена');
      var zoneHtml = ZONES.map(function (z) {
        var total = p.skills.filter(function (s) { return s.data.zone === z.id; }).length;
        var on = p.byZone[z.id] || 0;
        var pct = total ? Math.round(on / total * 100) : 0;
        var mod = MODULES.filter(function (m) { return m.zone === z.id; })[0];
        var label = mod ? mod.title : z.label;
        return '<div class="kl-zone-row">' +
          '<button type="button" class="kl-zone-link" data-kl="zone-next" data-zone="' + esc(z.id) + '" title="' + esc(label + ' · ' + z.label + ' — перейти к следующему тренажёру') + '">' + esc(label) + '</button>' +
          '<div class="kl-zone-track"><div class="kl-zone-fill" style="width:' + pct + '%"></div></div>' +
          '<b>' + on + '/' + total + '</b></div>';
      }).join('');

      panel.innerHTML = '<div class="kl-panel-head">' +
        '<div><span class="kl-eyebrow">ПРОТОТИП</span><span class="kl-panel-title">КЛЮЧ</span>' +
        '<span class="kl-panel-stage' + (systems === 7 ? ' is-ready' : '') + '">' + esc(stageText) + '</span></div>' +
        '<div class="kl-head-actions">' +
        '<button type="button" class="kl-voice-btn' + (voiceEnabled ? '' : ' is-off') + '" data-kl="voice" aria-pressed="' + (voiceEnabled ? 'true' : 'false') + '" aria-label="Голос Ключа" title="' + (voiceEnabled ? 'Выключить голос' : 'Включить голос') + '">' + (voiceEnabled ? '🔊' : '🔇') + '</button>' +
        '<button type="button" class="kl-x" data-kl="close-panel" aria-label="Закрыть панель">×</button></div></div>' +
        '<div class="kl-panel-protocol">' +
        '<div class="kl-protocol-row' + (systems ? ' is-ok' : ' is-warn') + '"><span>Память</span><b>' + esc(memory) + '</b></div>' +
        '<div class="kl-protocol-row' + (systems === 7 ? ' is-ok' : ' is-warn') + '"><span>Ключ в груди</span><b>' + esc(keyState) + '</b></div>' +
        '</div>' +
        '<div class="kl-panel-collection"><span>Чипы: <b>' + p.count + ' / 30</b></span><span>Слепки: <b>' + systems + ' / 7</b></span></div>' +
        '<div class="kl-panel-subhead"><span>СБОРКА СИСТЕМ</span><button type="button" class="kl-stats-play" data-kl="stats" aria-label="Озвучить статистику" title="Озвучить статистику">▶</button></div>' +
        '<div class="kl-zone-progress">' + zoneHtml + '</div>' +
        '<div class="kl-panel-actions">' +
        '<button type="button" class="kl-world-btn" data-kl="open-inspector">Сборка</button>' +
        '<button type="button" class="kl-inspector-btn" data-kl="open-world">Лаборатория</button>' +
        '</div>' +
        '<div class="kl-panel-note">Память Ключа хранится в этом браузере. Названия зон ведут к следующему тренажёру.</div>' +
        '<div class="kl-panel-links"><button type="button" class="kl-intro-link" data-kl="intro">Посмотреть завязку</button></div>';
    }

    function chipIcon(data) {
      if (data.id === 'coordinates_pro') return '⌖';
      if (data.id === 'math_board') return '⊞';
      if (data.id === 'gcd') return '∩';
      if (data.id === 'lcm') return '∪';
      if (data.id === 'primes') return '◆';
      return data.icon;
    }

    function renderWorld() {
      var p = compute();
      var prevSections = world.querySelector('.kl-lab-sections');
      var prevSigns = world.querySelector('.kl-sign-row');
      var sectionsLeft = prevSections ? prevSections.scrollLeft : 0;
      var signsLeft = prevSigns ? prevSigns.scrollLeft : 0;
      var worldTop = world.scrollTop;
      var doneSigns = ARTIFACTS.filter(function (a) { return artComplete(a, p); }).length;

      var signHtml = ARTIFACTS.map(function (a) {
        var on = artUnlocked(a, p);
        var done = artComplete(a, p);
        var state = done ? 'завершён' : (on ? 'проявляется' : 'закрыт');
        return '<button type="button" class="kl-sign' + (on ? ' is-on' : ' is-locked') + (done ? ' is-done' : '') + '" data-kl="artifact" data-artifact="' + esc(a.id) + '" aria-label="' + esc('Слепок «' + a.title + '» — ' + state) + '" title="' + esc('Слепок «' + a.title + '» — ' + state) + '">' +
          '<img class="kl-sign-back" src="' + base + a.image + '" alt="" aria-hidden="true" loading="lazy">' +
          '<img class="kl-sign-front" src="' + base + a.image + '" alt="" loading="lazy">' +
          '<span class="kl-sign-state">' + esc(state) + '</span></button>';
      }).join('');

      var sectionHtml = ZONES.map(function (z) {
        var skills = p.skills.filter(function (s) { return s.data.zone === z.id; });
        var onCount = skills.filter(function (s) { return s.unlocked; }).length;
        var done = onCount === skills.length;
        var next = skills.filter(function (s) { return !s.unlocked; })[0] || null;
        var mod = MODULES.filter(function (m) { return m.zone === z.id; })[0] || null;
        var pct = skills.length ? Math.round(onCount / skills.length * 100) : 0;
        var state = done ? 'готово' : (onCount ? 'в работе' : 'пусто');
        return '<div class="kl-section' + (done ? ' is-done' : (onCount ? ' is-working' : ' is-empty')) + '">' +
          '<div class="kl-section-head">' + (mod ? '<img src="' + base + mod.image + '" alt="">' : '') +
          '<div class="kl-section-titles"><span class="kl-section-area">' + esc(SECTION_NAMES[z.id] || z.label) + '</span><b>' + esc(z.label) + '</b></div></div>' +
          '<div class="kl-section-bar"><span style="width:' + pct + '%"></span></div>' +
          '<div class="kl-section-foot"><span>' + onCount + ' / ' + skills.length + ' · ' + state + '</span>' +
          (done ? '<span class="kl-section-go is-done">зона пройдена</span>' : '<button type="button" class="kl-section-go" data-kl="zone-next" data-zone="' + esc(z.id) + '" title="' + esc(next ? 'Следующий тренажёр: ' + next.data.title : 'Перейти к зоне') + '" aria-label="' + esc('Перейти к следующему тренажёру зоны «' + z.label + '»') + '">К тренажёру</button>') +
          '</div></div>';
      }).join('');

      var trayHtml = ZONES.map(function (z) {
        var skills = p.skills.filter(function (s) { return s.data.zone === z.id; });
        var onCount = skills.filter(function (s) { return s.unlocked; }).length;
        var chips = skills.map(function (s) {
          var d = s.data;
          if (s.unlocked) {
            return '<button type="button" class="kl-chip is-open" data-kl="skill" data-url="' + esc(d.url) + '" aria-label="' + esc(d.title) + '" title="' + esc(d.title) + '"><span class="kl-chip-glyph">' + esc(chipIcon(d)) + '</span></button>';
          }
          return '<span class="kl-chip is-locked" aria-label="' + esc(d.title + ' — закрыт') + '" title="' + esc(d.title + ' — закрыт') + '"></span>';
        }).join('');
        return '<section class="kl-tray" aria-label="' + esc('Кассета зоны «' + z.label + '»') + '">' +
          '<div class="kl-tray-head"><span>' + esc(z.label) + '</span><b>' + onCount + ' / ' + skills.length + '</b></div>' +
          '<div class="kl-chips">' + chips + '</div></section>';
      }).join('');

      world.innerHTML = '<div class="kl-world-inner">' +
        '<div class="kl-world-head"><div><span class="kl-eyebrow">МАСТЕРСКАЯ</span><h2>Лаборатория Ключа</h2>' +
        '<p>Семь секций-зон, и в центре — архив слепков и чипов. Секция ведёт к своему следующему тренажёру, архив хранит память о пройденном.</p></div>' +
        '<button type="button" class="kl-x" data-kl="close-world" aria-label="Закрыть лабораторию">×</button></div>' +
        '<div class="kl-drum" data-drum="sections">' +
        '<button type="button" class="kl-drum-arrow kl-drum-prev" data-kl="drum-prev" data-drum="sections" aria-label="Пролистать секции влево">‹</button>' +
        '<div class="kl-drum-viewport"><div class="kl-lab-sections" aria-label="Семь секций лаборатории">' + sectionHtml + '</div></div>' +
        '<button type="button" class="kl-drum-arrow kl-drum-next" data-kl="drum-next" data-drum="sections" aria-label="Пролистать секции вправо">›</button></div>' +
        '<div class="kl-world-top"><div class="kl-world-topline"><b>' + p.count + ' / 30 чипов</b>' +
        '<span>' + p.zones + ' / 7 зон · ' + esc(p.formLabel) + '</span></div>' +
        '<div class="kl-archive-head"><span class="kl-eyebrow">ЗНАКОВЫЕ СЛЕПКИ</span><span>' + doneSigns + ' / 7</span></div>' +
        '<div class="kl-drum" data-drum="signs">' +
        '<button type="button" class="kl-drum-arrow kl-drum-prev" data-kl="drum-prev" data-drum="signs" aria-label="Пролистать слепки влево">‹</button>' +
        '<div class="kl-drum-viewport"><div class="kl-sign-row">' + signHtml + '</div></div>' +
        '<button type="button" class="kl-drum-arrow kl-drum-next" data-kl="drum-next" data-drum="signs" aria-label="Пролистать слепки вправо">›</button></div>' +
        '<div class="kl-archive-lens' + (doneSigns === 7 ? ' is-full' : '') + '"><span class="kl-lens-core"></span><span class="kl-lens-label">' + doneSigns + ' / 7</span></div></div>' +
        '<div class="kl-trays">' + trayHtml + '</div>' +
        '<div class="kl-world-note">' + (p.next ? 'Следующий шаг: ' + esc(p.next.data.title) + '. ' : 'Все 30 навыков открыты. ') +
        'Архив читает локальный прогресс; после прохождения тренажёров он обновляется автоматически.</div>' +
        '</div>';
      var nextSections = world.querySelector('.kl-lab-sections');
      var nextSigns = world.querySelector('.kl-sign-row');
      if (nextSections) nextSections.scrollLeft = sectionsLeft;
      if (nextSigns) nextSigns.scrollLeft = signsLeft;
      world.scrollTop = worldTop;
    }
    function syncCookieBanner() {
      try {
        ui.classList.toggle('kl-has-cookie', !!document.getElementById('accept-cookie-btn'));
      } catch (e) {}
    }

    function render() {
      syncCookieBanner();
      var p = compute();
      character.innerHTML = avatarLayerHtml(p, p.activeModule ? p.activeModule.id : null, 'avatar');
      updateAttract();
      maybeCelebrate();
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
        if (!introSeen()) { showIntro(); return; }
        setPanel(!panel.classList.contains('is-open'));
        return;
      }
      if (action === 'zone-next') { goToZoneNext(el.getAttribute('data-zone')); return; }
      if (action === 'drum-prev' || action === 'drum-next') {
        var drumKey = el.getAttribute('data-drum');
        var track = shadow.querySelector(drumKey === 'sections' ? '.kl-lab-sections' : '.kl-sign-row');
        if (!track) return;
        var direction = action === 'drum-next' ? 1 : -1;
        var step = Math.max(220, Math.round(track.clientWidth * 0.68));
        if (typeof track.scrollBy === 'function') track.scrollBy({ left: direction * step, behavior: 'smooth' });
        else track.scrollLeft += direction * step;
        return;
      }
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
      if (action === 'inspect-module') {
        var moduleId = el.getAttribute('data-module');
        var mod = MODULES.filter(function (m) { return m.id === moduleId; })[0];
        if (!mod) return;
        var p = compute();
        if (zoneDone(p, mod.zone)) {
          activeModuleId = mod.id;
          renderInspector();
          render();
        } else {
          openLockModal(mod);
        }
        return;
      }
      if (action === 'close-artifact') { closeArtifact(); return; }
      if (action === 'close-module') { closeModuleCelebration(); return; }
      if (action === 'close-lock') { closeLockModal(); return; }
      if (action === 'close-intro') { closeIntro(); return; }
      if (action === 'intro-voice') { introVoice(); return; }

      if (action === 'intro') { showIntro(); return; }
      if (action === 'confirm-zone') {
        var url = el.getAttribute('data-url');
        if (url) { stopVoice(); location.href = rootUrl + url; }
        return;
      }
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
        hint.textContent = !introSeen() ? 'Нажми на меня — расскажу, кто я.' : (hp.count > 0 ? 'У меня уже ' + hp.count + ' навыков. Нажми — покажу.' : 'Привет! Я Ключ. Нажми, чтобы посмотреть прогресс.');
        setTimeout(function () {
          hint.classList.add('is-show');
          setTimeout(function () { hint.classList.remove('is-show'); }, 5200);
        }, 900);
        sessionStorage.setItem('klyuchHintSeen', '1');
      }
    } catch (e) {}

    initCelebrations();
    render();
    setPanel(false);
    setWorld(false);
    setInspector(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
