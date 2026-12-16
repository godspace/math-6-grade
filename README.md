# Интерактивные тренажёры по математике — 6 класс

Сайт: https://godspace.github.io/math-6-grade/ — карта миров с прогрессом, 30 миссий и песочница Math Board.

## 🤖 Ключ — напарник в правом нижнем углу

Ключ — визуальный слой поверх тренажёров: он читает реальный прогресс (`mg6.progress.v1`, ВПР, Math Board). Семь учебных зон открывают семь систем, которые по одной встраиваются в корпус. После всех семи зон Ключ собран полностью. Это не смена костюмов и не три абстрактные стадии: база + семь модульных слоёв.

У Ключа своя сюжетная линия: он очнулся в лаборатории без памяти, вокруг — детали и модули, похожие на его собственные запчасти, а в груди — ключ, назначение которого он не знает. Блок низкоуровневой памяти ещё не активирован. Ребёнок выполняет задания, а Ключ учится вместе с ним и постепенно понимает, что происходит.

- Клик по Ключу → панель прогресса → «Герой» (семь установленных систем, активный модуль и общая сборка) / «Мастерская» (Лаборатория: 7 секций-зон, архив из 7 знаковых слепков и 30 чипов по кассетам).
- В «Герое» нет вкладок «Режимы» и трёх стадий: показаны семь систем и корпус, собранный из базы и открытых слоёв.
- «Сборка» и «Лаборатория» адаптируются под высоту экрана: на 1366×768 и ниже робот и слепки уменьшаются, часть декора скрывается — окно открывается без вертикального скролла. Секции и слепки в лаборатории вынесены в горизонтальные «барабаны»: крупные карточки, стрелки, снап и сохранение позиции прокрутки при обновлении.
- Панель прогресса: число чипов и слепков, сборка систем по зонам, кнопки «Сборка» и «Лаборатория».
- Семь систем робота: **Гидроячейки, Балансир, Кассетник, Угломер, Визор, Омниколёса, Порт**. Школьные темы остаются только в подсказках и секциях, но не в названиях модулей.
- «Мастерская» переделана в лабораторию: семь секций (Смесительная, Стенд равновесия, Сборочный цех, Конструкторская, Энергоцентр, Навигационная, Пульт запуска) показывают прогресс зоны и ведут к следующему тренажёру. В центре — архив слепков и чипов, фон — новая лаборатория.
- При первом заходе робот в углу мерцает, привлекая внимание. Первый клик открывает окно-катсцену с одним кинематографическим кадром: целый Ключ в лаборатории, чертежи его систем, семь пустых гнёзд и математические экраны. Текст идёт поверх тёмной левой части кадра; заставку можно послушать, пропустить или войти в лабораторию. Повторно — ссылка «Посмотреть завязку» в панели.
- Названия зон в панели ведут к следующему непройденному тренажёру; закрытые миниатюры модулей в «Герое» тоже ведут к тренажёру своей зоны.
- Корпус в углу сайта собирается из базы и открытых модульных слоёв; после семи зон получается полная сборка. Активная система выделяется свечением.
- При завершении зоны открывается окно поздравления: новый модуль в корпусе и его знаковый слепок. Слепок сначала проявляется с первым навыком зоны, а после прохождения зоны фиксируется.
- Клик по закрытому модулю не уводит сразу: Ключ объясняет, почему система ещё не установлена, называет следующий тренажёр и предупреждает о переходе. Переход — только по кнопке «Перейти к тренажёру».
- Голос не повторяется автоматически: приветствие и статистика звучат при первом открытии или изменении прогресса; реплики предметов — один раз за сессию; статистику можно переслушать кнопкой ▶.
- Голос Ключа: 3 приветствия по прогрессу, 3 реплики лаборатории (пусто / есть первые следы / всё собрано), 30 аудио-объяснений «Как играть?», 7 новых слепков, 7 окон «Новая система», 30 предупреждений о закрытых модулях и статистика панели с активной системой. Файлы лежат в `assets/klyuch/voice/`.
- Рекламная интеграция Фоксфорд: окно награды и подсказка после трёх ошибок оформлены в стиле лаборатории. Реклама не является источником предметов: прогресс и чипы записываются до её показа. Если зона завершена, сначала открывается поздравление Ключа с модулем и слепком, а окно Фоксфорда — после его закрытия. На тренажёре «Конструктор уравнений», который не входит в 30 чипов Ключа, рекламное окно отключено, но прогресс пишется. Партнёрская ссылка, `sub1`, `erid` и юридическая маркировка сохранены; на время показа рекламы/подсказки виджет Ключа скрывается, чтобы не перекрывать окно.
- Презентация: [hackathon/Ключ_презентация.pdf](hackathon/Ключ_презентация.pdf).
- HTML-демка семи модулей: [evolution-demo/index.html](evolution-demo/index.html).
- HTML-демка архива: [archive-demo/index.html](archive-demo/index.html).
- Новогоднее настроение на главной (1 декабря — 14 января): снегопад на canvas и гирлянда; при `prefers-reduced-motion` снегопад отключается. Поздравительную плашку в hero убрали.
- Hero главной: метка «Лаборатория Ключа», подзаголовок с темами, ссылка «К зонам» вместо кнопки «В бой» и тихая ссылка «Поддержать».

## ✖️ Уравнения
- Раскрытие скобок (https://godspace.github.io/math-6-grade/trainers/equations/opening.html)
- Раскрытие скобок: испытание (https://godspace.github.io/math-6-grade/trainers/equations/opening-test.html)
- Решение уравнений (https://godspace.github.io/math-6-grade/trainers/equations/equations.html)
- Решение уравнений: босс-файт (https://godspace.github.io/math-6-grade/trainers/equations/equations-test.html)
- Составление по задаче, drag & drop (https://godspace.github.io/math-6-grade/trainers/equations/equations_construct.html)
- Сборник текстовых задач (https://godspace.github.io/math-6-grade/trainers/equations/equations_construct-2.html)

## 🍰 Дроби
- Перевод дробей (https://godspace.github.io/math-6-grade/trainers/fractions/conversion.html)
- Сравнение дробей (https://godspace.github.io/math-6-grade/trainers/fractions/comparison.html)
- Сложение дробей (https://godspace.github.io/math-6-grade/trainers/fractions/addition.html)
- Умножение дробей (https://godspace.github.io/math-6-grade/trainers/fractions/multiplication.html)
- Деление дробей (https://godspace.github.io/math-6-grade/trainers/fractions/division.html)
- Сложение смешанных (https://godspace.github.io/math-6-grade/trainers/fractions/mixed.html)
- Сложные примеры (https://godspace.github.io/math-6-grade/trainers/fractions/mixed_complex.html)
- Math Board — интерактивная доска и графики по таблице, песочница без прогресса (https://godspace.github.io/math-6-grade/trainers/fractions/math_board.html)

## 🔢 Делимость
- Разложение на простые (https://godspace.github.io/math-6-grade/trainers/divisibility/primes.html)
- Признаки делимости (https://godspace.github.io/math-6-grade/trainers/divisibility/signs.html)
- НОД (https://godspace.github.io/math-6-grade/trainers/divisibility/gcd.html)
- НОК (https://godspace.github.io/math-6-grade/trainers/divisibility/lcm.html)

## 📐 Фигуры и геометрия
- Эксперимент: число π (https://godspace.github.io/math-6-grade/trainers/geometry/pi.html)
- Эксперимент: площадь круга (https://godspace.github.io/math-6-grade/trainers/geometry/area-metaphor.html)
- Конструктор формул (https://godspace.github.io/math-6-grade/trainers/geometry/area.html)
- Периметр и площадь (https://godspace.github.io/math-6-grade/trainers/geometry/perimeter-area.html)

## ⚖️ Проценты и пропорции
- Процент от числа (https://godspace.github.io/math-6-grade/trainers/percents/percent-of.html)
- Число по проценту (https://godspace.github.io/math-6-grade/trainers/percents/number-by.html)
- Отношение в процентах (https://godspace.github.io/math-6-grade/trainers/percents/ratio.html)
- Дроби и проценты (https://godspace.github.io/math-6-grade/trainers/percents/tiles.html)
- Смена базы: проценты и разы (https://godspace.github.io/math-6-grade/trainers/percents/base-change.html)

## 🌡️ Рациональные числа
- Задачи на движение (https://godspace.github.io/math-6-grade/trainers/motion/motion.html)
- Координатная прямая PRO (https://godspace.github.io/math-6-grade/trainers/rational/coordinates-pro.html)
- Баланс телефона (https://godspace.github.io/math-6-grade/trainers/rational/phone-balance.html)

## 🏆 Выживание
- ВПР по математике: подготовка (https://godspace.github.io/math-6-grade/trainers/vpr/index.html)
- Бизнес-симулятор «Игра», внешний сайт (https://godspace.github.io/business/)

## Служебное
- `privacy.html` — политика конфиденциальности
- `sitemap.xml`, `robots.txt` — индексация
- `tools/` — проверки: `check.py` (smoke-тест доски), `seo_audit.py` (SEO), `page_console.py` (консоль страниц), `inventory.py` и `dup_scan.py` (замеры и дубли)
