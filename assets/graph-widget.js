// Файл: assets/graph-widget.js
// Универсальный виджет «График по таблице» для math_board.
// Встраивается как board-item[data-type="graph"]: таблица x/y, точки ставит
// ученик, магнит и мягкая проверка. Состояние — graphData, без eval и формул.
// Подключается обычным <script> до assets/math_board.js.

window.MathBoardGraph = (function () {
    'use strict';

    var seq = 0;
    var MAX_COLS = 8;
    var MIN_COLS = 1;
    var INITIAL_COLS = 4;
    var W = 640;
    var H = 400;
    var PAD = { l: 40, r: 16, t: 16, b: 32 };
    var PLOT_W = W - PAD.l - PAD.r;
    var PLOT_H = H - PAD.t - PAD.b;

    function cardHTML(uid) {
        return [
            '<div class="gw-head">',
            '  <span class="gw-grip">⠿</span>',
            '  <span class="gw-icon">📈</span>',
            '  <div class="gw-head-text"><b>График по таблице</b><small>точки ставит ученик</small></div>',
            '  <span class="gw-saved" id="' + uid + '-saved">сохранено</span>',
            '</div>',
            '<div class="gw-table-wrap">',
            '  <table class="gw-values" id="' + uid + '-valuesTable" aria-label="Таблица значений x и y">',
            '    <thead id="' + uid + '-tableHead"></thead>',
            '    <tbody id="' + uid + '-tableBody"></tbody>',
            '  </table>',
            '</div>',
            '<div class="gw-plot" id="' + uid + '-plotWrap">',
            '  <svg class="gw-graph" id="' + uid + '-graph" viewBox="0 0 640 400" role="img"',
            '       aria-label="График по таблице. Нажимайте на сетку, чтобы отметить точки."></svg>',
            '  <div class="gw-coord" id="' + uid + '-coord" aria-hidden="true">x = —, y = —</div>',
            '</div>',
            '<div class="gw-msg" id="' + uid + '-msg" role="status" aria-live="polite">Заполни таблицу — и отметь точки на графике.</div>',
            '<div class="gw-foot">',
            '  <span class="gw-count" id="' + uid + '-count">0 из 0</span>',
            '  <button type="button" id="' + uid + '-example">Пример</button>',
            '  <button type="button" id="' + uid + '-resetPoints">Сбросить точки</button>',
            '  <button type="button" id="' + uid + '-clearAll" class="danger">Очистить</button>',
            '</div>',
            '<button class="gw-resize" id="' + uid + '-resizeHandle" type="button"',
            '        title="Потяните, чтобы увеличить график" aria-label="Изменить размер графика">◢</button>'
        ].join('\n');
    }

    function clampInt(value, min, max) {
        var n = Number(value);
        if (!isFinite(n)) return min;
        return Math.max(min, Math.min(max, Math.round(n)));
    }

    function build(host, graphData, options) {
        var opts = options || {};
        var uid = 'gw' + (++seq);
        var widget = document.createElement('div');
        widget.className = 'graph-widget';
        widget.innerHTML = cardHTML(uid);
        host.appendChild(widget);

        function $(name) { return widget.querySelector('#' + uid + '-' + name); }

        var svg = $('graph');
        var table = $('valuesTable');
        var plotWrap = $('plotWrap');
        var msgEl = $('msg');
        var coordEl = $('coord');
        var countEl = $('count');
        var resizeHandle = $('resizeHandle');
        var errorTimer = null;

        var source = graphData || {};
        var cols = [];
        if (source.cols && source.cols.length) {
            source.cols.slice(0, MAX_COLS).forEach(function (col) {
                cols.push({
                    x: col && col.x !== undefined && col.x !== null ? String(col.x) : '',
                    y: col && col.y !== undefined && col.y !== null ? String(col.y) : ''
                });
            });
        }
        if (!cols.length) {
            for (var i = 0; i < INITIAL_COLS; i++) cols.push({ x: '', y: '' });
        }

        var placed = cols.map(function (col, index) {
            return !!(source.placed && source.placed[index]);
        });

        var state = {
            cols: cols,
            placed: placed,
            width: clampInt(source.width || 440, 280, 760),
            hoverTarget: null,
            hoverCol: null,
            pointGoalSent: false,
            completedGoalSent: false,
            lastPx: 0,
            lastPy: 0,
            lastTol: 0,
            view: { xMin: 0, xMax: 5, yMin: 0, yMax: 5 }
        };

        function parseCell(value) {
            var text = String(value).replace(',', '.').replace(/\s+/g, '');
            if (!text) return null;
            var number = Number(text);
            return isFinite(number) ? number : NaN;
        }

        function fmt(n) {
            var r = Math.round(n * 1000) / 1000;
            if (Math.abs(r) < 1e-10) r = 0;
            return String(r).replace('.', ',');
        }

        function escapeAttr(value) {
            return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
        }

        function niceStep(range, target) {
            var raw = range / target;
            if (!isFinite(raw) || raw <= 0) return 1;
            var pow = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
            var n = raw / pow;
            var mult = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
            return Number((mult * pow).toPrecision(12));
        }

        function axisRange(values) {
            var min = 0, max = 0;
            values.forEach(function (v) {
                if (v < min) min = v;
                if (v > max) max = v;
            });
            if (min === 0 && max === 0) return [0, 1];
            var pad = (max - min) * 0.08;
            if (min >= 0) return [0, max + pad];
            if (max <= 0) return [min - pad, 0];
            return [min - pad, max + pad];
        }

        function equalizeRanges(xr, yr, aspect) {
            var xMin = xr[0], xMax = xr[1], yMin = yr[0], yMax = yr[1];
            var xRange = xMax - xMin;
            var yRange = yMax - yMin;
            if (xRange / yRange < aspect) {
                var newX = yRange * aspect;
                var cx = (xMin + xMax) / 2;
                xMin = cx - newX / 2;
                xMax = cx + newX / 2;
            } else {
                var newY = xRange / aspect;
                var cy = (yMin + yMax) / 2;
                yMin = cy - newY / 2;
                yMax = cy + newY / 2;
            }
            return [xMin, xMax, yMin, yMax];
        }

        function sx(x) {
            return PAD.l + (x - state.view.xMin) / (state.view.xMax - state.view.xMin) * PLOT_W;
        }

        function sy(y) {
            return H - PAD.b - (y - state.view.yMin) / (state.view.yMax - state.view.yMin) * PLOT_H;
        }

        function gridStepFor(range) {
            if (range <= 30) return 0.5;
            if (range <= 60) return 1;
            return 2;
        }

        function labelStepFor(range) {
            if (range <= 18) return 1;
            if (range <= 40) return 2;
            if (range <= 100) return 5;
            if (range <= 200) return 10;
            if (range <= 500) return 20;
            if (range <= 1000) return 50;
            return niceStep(range, 8);
        }

        function tickValues(min, max, step) {
            var out = [];
            if (!(step > 0) || (max - min) / step > 160) step = niceStep(max - min, 6);
            for (var n = Math.ceil(min / step - 1e-9); n <= Math.floor(max / step + 1e-9); n++) {
                out.push(n * step);
            }
            return out;
        }

        function polylinePath(points) {
            return points.map(function (p, index) {
                return (index ? 'L' : 'M') + sx(p.x).toFixed(1) + ' ' + sy(p.y).toFixed(1);
            }).join(' ');
        }

        // Монотонная кубическая интерполяция: проходит через точки, но без
        // «зигзагов» и выбросов на крутых участках (важно для 1/x).
        function smoothPath(points) {
            var pts = points.slice().sort(function (a, b) { return a.x - b.x; });
            if (pts.length === 2) return polylinePath(pts);
            for (var i = 1; i < pts.length; i++) {
                if (Math.abs(pts[i].x - pts[i - 1].x) < 1e-9) return polylinePath(pts);
            }

            var n = pts.length;
            var slopes = [];
            var tangents = [];
            var i;
            for (i = 0; i < n - 1; i++) {
                slopes[i] = (pts[i + 1].y - pts[i].y) / (pts[i + 1].x - pts[i].x);
            }
            tangents[0] = slopes[0];
            tangents[n - 1] = slopes[n - 2];
            for (i = 1; i < n - 1; i++) {
                if (slopes[i - 1] * slopes[i] <= 0) {
                    tangents[i] = 0;
                } else {
                    tangents[i] = (slopes[i - 1] + slopes[i]) / 2;
                    var limit = 3 * Math.min(Math.abs(slopes[i - 1]), Math.abs(slopes[i]));
                    if (Math.abs(tangents[i]) > limit) {
                        tangents[i] = (tangents[i] > 0 ? 1 : -1) * limit;
                    }
                }
            }

            var d = 'M' + sx(pts[0].x).toFixed(1) + ' ' + sy(pts[0].y).toFixed(1);
            for (i = 0; i < n - 1; i++) {
                var dx = (pts[i + 1].x - pts[i].x) / 3;
                var c1x = pts[i].x + dx;
                var c1y = pts[i].y + tangents[i] * dx;
                var c2x = pts[i + 1].x - dx;
                var c2y = pts[i + 1].y - tangents[i + 1] * dx;
                d += 'C' + sx(c1x).toFixed(1) + ' ' + sy(c1y).toFixed(1) +
                    ' ' + sx(c2x).toFixed(1) + ' ' + sy(c2y).toFixed(1) +
                    ' ' + sx(pts[i + 1].x).toFixed(1) + ' ' + sy(pts[i + 1].y).toFixed(1);
            }
            return d;
        }

        function buildTable() {
            var head = '<tr><th class="gw-corner"></th>';
            state.cols.forEach(function (col, index) {
                head += '<th class="gw-col" data-col="' + index + '">' +
                    '<span class="gw-num">' + (index + 1) + '</span>' +
                    '<i class="gw-dot" data-dot="' + index + '"></i>' +
                '</th>';
            });
            head += '<th class="gw-actions">' +
                '<button type="button" data-act="add" title="Добавить столбец" aria-label="Добавить столбец"' + (state.cols.length >= MAX_COLS ? ' disabled' : '') + '>＋</button>' +
                '<button type="button" data-act="remove" title="Убрать последний столбец" aria-label="Убрать последний столбец"' + (state.cols.length <= MIN_COLS ? ' disabled' : '') + '>−</button>' +
            '</th></tr>';

            function row(axis, label, valueKey) {
                var html = '<tr><th class="gw-axis-label" scope="row">' + label + '</th>';
                state.cols.forEach(function (col, index) {
                    html += '<td><input data-col="' + index + '" data-axis="' + axis + '" type="text" inputmode="decimal" autocomplete="off" aria-label="' + label + ', столбец ' + (index + 1) + '" value="' + escapeAttr(col[valueKey]) + '"></td>';
                });
                html += '<td></td></tr>';
                return html;
            }

            $('tableHead').innerHTML = head;
            $('tableBody').innerHTML = row('x', 'x', 'x') + row('y', 'y', 'y');
            state.hoverCol = null;
            table.style.minWidth = state.cols.length > 4
                ? Math.min(420, 70 + state.cols.length * 38) + 'px'
                : '0';
            syncTableOverflow();
            updateDots();
        }

        function syncTableOverflow() {
            var wrap = widget.querySelector('.gw-table-wrap');
            if (!wrap) return;
            wrap.classList.remove('many');
            if (wrap.scrollWidth > wrap.clientWidth + 6) wrap.classList.add('many');
        }

        function setHoverCol(index) {
            if (state.hoverCol === index) return;
            state.hoverCol = index;
            state.cols.forEach(function (col, i) {
                var th = table.querySelector('th[data-col="' + i + '"]');
                if (th) th.classList.toggle('hover', i === index);
            });
        }

        function updateDots() {
            state.cols.forEach(function (col, index) {
                var dot = table.querySelector('[data-dot="' + index + '"]');
                if (!dot) return;
                var th = table.querySelector('th[data-col="' + index + '"]');
                var point = validPoint(col);
                var invalid = (col.x.trim() && isNaN(parseCell(col.x))) || (col.y.trim() && isNaN(parseCell(col.y)));
                var done = !!(state.placed[index] && point);
                dot.className = 'gw-dot' + (done ? ' on' : (invalid ? ' bad' : ''));
                if (th) {
                    th.classList.toggle('done', done);
                    th.classList.toggle('bad', !!invalid);
                    th.title = done ? 'Точка отмечена' : (invalid ? 'Ошибка ввода' : 'Точка не отмечена');
                }
            });
        }

        function validPoint(col) {
            var x = parseCell(col.x);
            var y = parseCell(col.y);
            if (x === null || y === null || isNaN(x) || isNaN(y)) return null;
            return { x: x, y: y };
        }

        function expectedPoints() {
            var out = [];
            state.cols.forEach(function (col, index) {
                var point = validPoint(col);
                if (point) out.push({ x: point.x, y: point.y, index: index });
            });
            return out;
        }

        function renderGraph() {
            var expected = expectedPoints();
            var xr = [0, 5], yr = [0, 5];
            if (expected.length) {
                var xs = [0], ys = [0];
                expected.forEach(function (p) { xs.push(p.x); ys.push(p.y); });
                xr = axisRange(xs);
                yr = axisRange(ys);
            }
            var eq = equalizeRanges(xr, yr, PLOT_W / PLOT_H);
            xr = [eq[0], eq[1]];
            yr = [eq[2], eq[3]];
            state.view = { xMin: xr[0], xMax: xr[1], yMin: yr[0], yMax: yr[1] };

            var step = gridStepFor(Math.max(xr[1] - xr[0], yr[1] - yr[0]));
            var labelStepX = Math.max(step, labelStepFor(xr[1] - xr[0]));
            var labelStepY = Math.max(step, labelStepFor(yr[1] - yr[0]));
            var s = '<defs><marker id="' + uid + '-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#64748b"/></marker></defs>' +
                '<desc>Координатная сетка. Отмечено ' + placedCount() + ' из ' + expected.length + ' точек.</desc>';

            tickValues(xr[0], xr[1], step).forEach(function (x) {
                var major = Math.abs(x / labelStepX - Math.round(x / labelStepX)) < 1e-9;
                s += '<line class="gw-grid' + (major ? ' major' : '') + '" x1="' + sx(x) + '" y1="' + sy(yr[0]) + '" x2="' + sx(x) + '" y2="' + sy(yr[1]) + '"/>';
            });
            tickValues(yr[0], yr[1], step).forEach(function (y) {
                var major = Math.abs(y / labelStepY - Math.round(y / labelStepY)) < 1e-9;
                s += '<line class="gw-grid' + (major ? ' major' : '') + '" x1="' + sx(xr[0]) + '" y1="' + sy(y) + '" x2="' + sx(xr[1]) + '" y2="' + sy(y) + '"/>';
            });

            if (yr[0] <= 0 && yr[1] >= 0) {
                s += '<line class="gw-axis" x1="' + sx(xr[0]) + '" y1="' + sy(0) + '" x2="' + sx(xr[1]) + '" y2="' + sy(0) + '" marker-end="url(#' + uid + '-arrow)"/>';
            }
            if (xr[0] <= 0 && xr[1] >= 0) {
                s += '<line class="gw-axis" x1="' + sx(0) + '" y1="' + sy(yr[0]) + '" x2="' + sx(0) + '" y2="' + sy(yr[1]) + '" marker-end="url(#' + uid + '-arrow)"/>';
            }

            tickValues(xr[0], xr[1], labelStepX).forEach(function (x) {
                s += '<text class="gw-tick" x="' + sx(x) + '" y="' + (sy(0) + 15) + '" text-anchor="middle">' + fmt(x) + '</text>';
            });
            tickValues(yr[0], yr[1], labelStepY).forEach(function (y) {
                if (Math.abs(y) < 1e-9) return;
                s += '<text class="gw-tick" x="' + (sx(0) - 8) + '" y="' + (sy(y) + 3) + '" text-anchor="end">' + fmt(y) + '</text>';
            });

            var xTitleY = sy(0) - 6;
            if (xTitleY < PAD.t + 12) xTitleY = sy(0) + 28;
            s += '<text class="gw-axis-title" x="' + (W - 2) + '" y="' + xTitleY + '" text-anchor="end">x</text>';
            s += '<text class="gw-axis-title" x="10" y="' + (H / 2) + '" text-anchor="middle" transform="rotate(-90 10 ' + (H / 2) + ')">y</text>';

            if (!expected.length) {
                s += '<text class="gw-empty" x="' + (PAD.l + PLOT_W / 2) + '" y="' + (PAD.t + PLOT_H / 2) + '" text-anchor="middle">Заполни таблицу</text>';
            } else if (placedCount() === 0) {
                s += '<text class="gw-empty" x="' + (PAD.l + PLOT_W / 2) + '" y="' + (PAD.t + PLOT_H / 2 - 16) + '" text-anchor="middle">Кликни по точке из таблицы</text>';
                s += '<text class="gw-empty" x="' + (PAD.l + PLOT_W / 2) + '" y="' + (PAD.t + PLOT_H / 2 + 8) + '" text-anchor="middle" font-size="14">на пересечении сетки</text>';
            }

            var placedPoints = [];
            state.cols.forEach(function (col, index) {
                if (!state.placed[index]) return;
                var point = validPoint(col);
                if (point) placedPoints.push(point);
            });
            if (placedPoints.length >= 2) {
                s += '<path class="gw-line" d="' + smoothPath(placedPoints) + '"/>';
            }

            state.cols.forEach(function (col, index) {
                if (!state.placed[index]) return;
                var point = validPoint(col);
                if (!point) return;
                s += '<circle class="gw-dot-point" cx="' + sx(point.x) + '" cy="' + sy(point.y) + '" r="6.5"/>';
                s += '<text class="gw-dot-label" x="' + (sx(point.x) + 9) + '" y="' + (sy(point.y) - 8) + '">' + (index + 1) + '</text>';
            });

            svg.innerHTML = s;
            updateDots();
            updateCount(expected);
            updateDefaultMessage(expected);
        }

        function placedCount() {
            return state.cols.reduce(function (sum, col, index) {
                return sum + (state.placed[index] && validPoint(col) ? 1 : 0);
            }, 0);
        }

        function updateCount(expected) {
            countEl.textContent = placedCount() + ' из ' + expected.length;
        }

        function plural(n, forms) {
            var mod10 = n % 10;
            var mod100 = n % 100;
            if (mod10 === 1 && mod100 !== 11) return forms[0];
            if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
            return forms[2];
        }

        function updateDefaultMessage(expected) {
            if (!expected.length) {
                setMessage('Заполни таблицу — и отметь точки на графике.', '');
                return;
            }
            var done = placedCount();
            if (done === expected.length) {
                setMessage(expected.length === 1
                    ? 'Точка отмечена.'
                    : 'Все ' + expected.length + ' ' + plural(expected.length, ['точка', 'точки', 'точек']) + ' отмечены.', 'ok');
            } else if (done > 0) {
                setMessage('Отмечено ' + done + ' из ' + expected.length + '. Осталось ' + (expected.length - done) + '.', '');
            } else {
                setMessage('Отметь ' + expected.length + ' ' + plural(expected.length, ['точку', 'точки', 'точек']) + ' по таблице.', '');
            }
        }

        function setMessage(text, type) {
            msgEl.textContent = text;
            msgEl.className = 'gw-msg' + (type ? ' ' + type : '');
        }

        function clearError() {
            clearTimeout(errorTimer);
            plotWrap.classList.remove('error');
            var ring = svg.querySelector('.gw-error-ring');
            if (ring) ring.remove();
        }

        function showError(px, py) {
            clearError();
            plotWrap.classList.add('error');
            svg.insertAdjacentHTML('beforeend', '<circle class="gw-error-ring" cx="' + px + '" cy="' + py + '" r="5"/>');
            setMessage('✕ Не та точка: сверься с таблицей.', 'err');
            errorTimer = setTimeout(function () {
                plotWrap.classList.remove('error');
                var ring = svg.querySelector('.gw-error-ring');
                if (ring) ring.remove();
            }, 900);
        }

        function nearestExpected(px, py, onlyUnplaced, tolerance) {
            var best = null;
            var bestDistance = tolerance;
            expectedPoints().forEach(function (p) {
                if (onlyUnplaced && state.placed[p.index]) return;
                var dx = sx(p.x) - px;
                var dy = sy(p.y) - py;
                var distance = Math.sqrt(dx * dx + dy * dy);
                if (distance <= bestDistance) {
                    bestDistance = distance;
                    best = p;
                }
            });
            return best;
        }

        function drawMagnet(target) {
            var old = svg.querySelectorAll('.gw-magnet, .gw-magnet-dot');
            Array.prototype.forEach.call(old, function (el) { el.remove(); });
            if (!target) return;
            svg.insertAdjacentHTML('beforeend',
                '<circle class="gw-magnet" cx="' + sx(target.x) + '" cy="' + sy(target.y) + '" r="11"/>' +
                '<circle class="gw-magnet-dot" cx="' + sx(target.x) + '" cy="' + sy(target.y) + '" r="2.2"/>');
        }

        function updateCoord(event) {
            var rect = svg.getBoundingClientRect();
            var px = (event.clientX - rect.left) * (W / rect.width);
            var py = (event.clientY - rect.top) * (H / rect.height);
            state.lastPx = px;
            state.lastPy = py;
            if (px < PAD.l || px > W - PAD.r || py < PAD.t || py > H - PAD.b) {
                state.lastTol = 0;
                state.hoverTarget = null;
                setHoverCol(null);
                coordEl.textContent = 'x = —, y = —';
                coordEl.classList.remove('on', 'magnet');
                drawMagnet(null);
                return null;
            }

            var tolerance = (event.pointerType === 'touch' ? 26 : 18) * (W / rect.width);
            state.lastTol = tolerance;
            var target = nearestExpected(px, py, true, tolerance);
            state.hoverTarget = target;

            if (target) {
                coordEl.textContent = 'x = ' + fmt(target.x) + ', y = ' + fmt(target.y);
                coordEl.classList.add('magnet');
                drawMagnet(target);
                setHoverCol(target.index);
            } else {
                var x = state.view.xMin + ((px - PAD.l) / PLOT_W) * (state.view.xMax - state.view.xMin);
                var y = state.view.yMax - ((py - PAD.t) / PLOT_H) * (state.view.yMax - state.view.yMin);
                x = Math.round(x * 10) / 10;
                y = Math.round(y * 10) / 10;
                coordEl.textContent = 'x = ' + fmt(x) + ', y = ' + fmt(y);
                coordEl.classList.remove('magnet');
                drawMagnet(null);
                setHoverCol(null);
            }
            coordEl.classList.add('on');
            return target;
        }

        function hasTableValues() {
            return state.cols.some(function (col) { return col.x.trim() || col.y.trim(); });
        }

        function applyWidth(value) {
            var maxW = Math.min(760, Math.max(260, window.innerWidth - 40));
            var minW = Math.min(280, maxW);
            state.width = clampInt(value, minW, maxW);
            widget.style.width = state.width + 'px';
            syncTableOverflow();
        }

        function flashSaved() {
            var el = $('saved');
            if (!el) return;
            el.classList.add('on');
            setTimeout(function () { el.classList.remove('on'); }, 1200);
        }

        function changed() {
            flashSaved();
            if (typeof opts.onChange === 'function') opts.onChange();
        }

        function trackGraphGoal(goal) {
            if (typeof window.trackGoal === 'function') {
                window.trackGoal(goal, { trainer: 'math_board_graph' });
            }
        }

        function getData() {
            return {
                v: 1,
                cols: state.cols.map(function (col) { return { x: col.x, y: col.y }; }),
                placed: state.placed.slice(0, state.cols.length),
                width: state.width
            };
        }

        /* ── События таблицы ── */

        table.addEventListener('keydown', function (event) {
            if (event.key !== 'Enter' || !event.target || event.target.tagName !== 'INPUT') return;
            event.preventDefault();
            var input = event.target;
            var col = Number(input.dataset.col);
            var axis = input.dataset.axis;
            var next = axis === 'x'
                ? table.querySelector('input[data-col="' + col + '"][data-axis="y"]')
                : table.querySelector('input[data-col="' + (col + 1) + '"][data-axis="x"]');
            if (next) {
                next.focus();
                next.select();
            }
        });

        table.addEventListener('input', function (event) {
            var input = event.target;
            if (!input || input.tagName !== 'INPUT') return;
            clearError();
            setHoverCol(null);
            var index = Number(input.dataset.col);
            var axis = input.dataset.axis;
            state.cols[index][axis] = input.value;
            state.placed[index] = false;
            input.classList.remove('bad');
            var point = validPoint(state.cols[index]);
            if (!point && (state.cols[index].x.trim() || state.cols[index].y.trim())) {
                if (state.cols[index].x.trim() && isNaN(parseCell(state.cols[index].x))) input.classList.add('bad');
                if (state.cols[index].y.trim() && isNaN(parseCell(state.cols[index].y))) input.classList.add('bad');
            }
            renderGraph();
            changed();
        });

        table.addEventListener('click', function (event) {
            var button = event.target.closest('button[data-act]');
            if (!button || button.disabled) return;
            clearError();
            setHoverCol(null);
            if (button.dataset.act === 'add') {
                if (state.cols.length >= MAX_COLS) return;
                state.cols.push({ x: '', y: '' });
                state.placed.push(false);
            } else if (button.dataset.act === 'remove') {
                if (state.cols.length <= MIN_COLS) return;
                state.cols.pop();
                state.placed.pop();
            }
            buildTable();
            renderGraph();
            changed();
        });

        /* ── Кнопки ── */

        $('example').addEventListener('click', function () {
            if (hasTableValues() && !window.confirm('Заменить таблицу примером?')) return;
            clearError();
            setHoverCol(null);
            state.cols = [
                { x: '-2', y: '4' },
                { x: '-1', y: '1' },
                { x: '0', y: '0' },
                { x: '1', y: '1' }
            ];
            state.placed = state.cols.map(function () { return false; });
            buildTable();
            renderGraph();
            changed();
        });

        $('resetPoints').addEventListener('click', function () {
            clearError();
            setHoverCol(null);
            state.placed = state.cols.map(function () { return false; });
            renderGraph();
            changed();
        });

        $('clearAll').addEventListener('click', function () {
            if ((hasTableValues() || placedCount() > 0) && !window.confirm('Очистить таблицу и отмеченные точки?')) return;
            clearError();
            setHoverCol(null);
            state.cols = [];
            for (var i = 0; i < INITIAL_COLS; i++) state.cols.push({ x: '', y: '' });
            state.placed = state.cols.map(function () { return false; });
            buildTable();
            renderGraph();
            changed();
        });

        /* ── График ── */

        svg.addEventListener('pointermove', updateCoord);
        svg.addEventListener('pointerleave', function () {
            coordEl.textContent = 'x = —, y = —';
            coordEl.classList.remove('on', 'magnet');
            state.hoverTarget = null;
            state.lastTol = 0;
            setHoverCol(null);
            drawMagnet(null);
        });

        svg.addEventListener('pointerdown', function (event) {
            var expected = expectedPoints();
            if (!expected.length) {
                setMessage('Сначала заполни таблицу.', 'warn');
                return;
            }
            var target = updateCoord(event);
            if (!state.lastTol) return;

            if (target) {
                clearError();
                state.placed[target.index] = true;
                state.hoverTarget = null;
                setHoverCol(null);
                renderGraph();
                if (placedCount() !== expected.length) {
                    setMessage('Точка (' + fmt(target.x) + '; ' + fmt(target.y) + ') отмечена.', 'ok');
                }
                changed();
                if (!state.pointGoalSent) {
                    state.pointGoalSent = true;
                    trackGraphGoal('graph_point_placed');
                }
                if (!state.completedGoalSent && placedCount() === expected.length) {
                    state.completedGoalSent = true;
                    trackGraphGoal('graph_completed');
                }
                return;
            }

            var already = nearestExpected(state.lastPx, state.lastPy, false, state.lastTol);
            if (already) {
                setMessage('Эта точка уже отмечена.', 'warn');
                return;
            }

            showError(state.lastPx, state.lastPy);
        });

        /* ── Растягивание ── */

        var resize = null;
        resizeHandle.addEventListener('pointerdown', function (event) {
            event.stopPropagation();
            event.preventDefault();
            resize = {
                id: event.pointerId,
                startX: event.clientX,
                startW: state.width,
                scale: (widget.getBoundingClientRect().width / widget.offsetWidth) || 1
            };
            resizeHandle.setPointerCapture(event.pointerId);
        });
        resizeHandle.addEventListener('pointermove', function (event) {
            if (!resize || event.pointerId !== resize.id) return;
            applyWidth(resize.startW + (event.clientX - resize.startX) / resize.scale);
        });
        resizeHandle.addEventListener('pointerup', function () {
            if (!resize) return;
            resize = null;
            changed();
        });
        resizeHandle.addEventListener('pointercancel', function () { resize = null; });
        resizeHandle.addEventListener('dblclick', function () {
            applyWidth(440);
            changed();
        });

        /* ── Старт ── */

        buildTable();
        renderGraph();
        applyWidth(state.width);
        setTimeout(function () {
            applyWidth(widget.offsetWidth || state.width);
            syncTableOverflow();
        }, 0);
        window.addEventListener('resize', function () {
            applyWidth(widget.offsetWidth || state.width);
            syncTableOverflow();
        });

        return { getData: getData };
    }

    return { build: build };
})();
