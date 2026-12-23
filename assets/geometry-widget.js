/* Файл: assets/geometry-widget.js
   Конструктор прямоугольников и треугольников для Math Board.
   1 клетка = 1 см; всё хранится в geoData элемента доски. */
window.MathBoardGeometry = (function () {
    'use strict';

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const VB_W = 520;
    const VB_H = 360;
    const COLS = 12;
    const ROWS = 8;
    const CELL = 40;
    const OX = 20;
    const OY = 340;

    const HINTS = {
        rect: 'Прямоугольник: нажми на два противоположных угла.',
        square: 'Квадрат: нажми на два противоположных угла.',
        point: 'Точка: нажми на клетку — появится точка.',
        segment: 'Отрезок: нажми на первую точку, затем на вторую.',
        triangle: 'Треугольник: нажми на три точки — он появится сам.',
        label: 'Подпись: нажми на точку и введи букву.'
    };

    function esc(value) {
        return String(value).replace(/[&<>"']/g, function (ch) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
        });
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function fmt(value) {
        const rounded = Math.round(value * 100) / 100;
        return String(rounded).replace('.', ',');
    }

    function svgX(x) { return OX + x * CELL; }
    function svgY(y) { return OY - y * CELL; }

    function normalizeData(data) {
        const points = [];
        const idMap = new Map();
        const usedLabels = new Set();
        const rawPoints = data && Array.isArray(data.points) ? data.points : [];

        rawPoints.forEach(function (raw, index) {
            if (!raw) return;
            const x = Number(raw.x);
            const y = Number(raw.y);
            if (!Number.isFinite(x) || !Number.isFinite(y)) return;
            const oldId = raw.id !== undefined ? String(raw.id) : String(index + 1);
            const id = points.length + 1;
            let label = String(raw.label || String.fromCharCode(65 + (index % 26)));
            if (usedLabels.has(label)) {
                let n = 1;
                while (usedLabels.has(label + n)) n++;
                label += n;
            }
            usedLabels.add(label);
            idMap.set(oldId, id);
            points.push({
                id: id,
                x: clamp(x, 0, COLS),
                y: clamp(y, 0, ROWS),
                label: label
            });
        });

        const segments = [];
        const rawSegments = data && Array.isArray(data.segments) ? data.segments : [];
        rawSegments.forEach(function (raw) {
            if (!raw) return;
            const a = idMap.get(String(raw.a));
            const b = idMap.get(String(raw.b));
            if (!a || !b || a === b) return;
            if (segments.some(function (s) { return (s.a === a && s.b === b) || (s.a === b && s.b === a); })) return;
            segments.push({ a: a, b: b });
        });

        const shapes = [];
        const rawShapes = data && Array.isArray(data.shapes) ? data.shapes : [];
        rawShapes.forEach(function (raw) {
            if (!raw || !Array.isArray(raw.pts)) return;
            if (raw.type !== 'rect' && raw.type !== 'square' && raw.type !== 'triangle') return;
            const need = raw.type === 'triangle' ? 3 : 4;
            if (raw.pts.length !== need) return;
            const ids = raw.pts.map(function (id) { return idMap.get(String(id)); });
            if (ids.some(function (id) { return !id; })) return;
            shapes.push({ type: raw.type, pts: ids });
        });

        return {
            points: points,
            segments: segments,
            shapes: shapes,
            nextPointId: points.length + 1
        };
    }

    function areaOf(points) {
        let sum = 0;
        for (let i = 0; i < points.length; i++) {
            const a = points[i];
            const b = points[(i + 1) % points.length];
            sum += a.x * b.y - b.x * a.y;
        }
        return Math.abs(sum) / 2;
    }

    function build(host, initialData, options) {
        const onChange = options && typeof options.onChange === 'function' ? options.onChange : function () {};
        const state = normalizeData(initialData);
        let mode = 'rect';
        let pending = [];
        let previewPos = null;
        let editorPointId = null;

        const root = document.createElement('div');
        root.className = 'geo-container';

        const head = document.createElement('div');
        head.className = 'geo-head';
        const title = document.createElement('span');
        title.className = 'geo-title';
        title.textContent = 'Конструктор фигур';
        const scale = document.createElement('span');
        scale.className = 'geo-scale';
        scale.textContent = '1 клетка = 1 см';
        const drag = document.createElement('span');
        drag.className = 'geo-drag';
        drag.title = 'Перетащить виджет';
        drag.setAttribute('aria-hidden', 'true');
        drag.textContent = '⠿';
        head.appendChild(title);
        head.appendChild(scale);
        head.appendChild(drag);
        root.appendChild(head);

        const tools = document.createElement('div');
        tools.className = 'geo-tools';
        tools.setAttribute('role', 'toolbar');
        tools.setAttribute('aria-label', 'Инструменты геометрии');
        const toolDefs = [
            ['rect', 'Прямоугольник', 'Прямоугольник по двум противоположным углам'],
            ['square', 'Квадрат', 'Квадрат по двум противоположным углам'],
            ['point', 'Точка', 'Поставить точку на клетку'],
            ['segment', 'Отрезок', 'Соединить две точки отрезком'],
            ['triangle', 'Треугольник', 'Треугольник по трём точкам'],
            ['label', 'Подпись', 'Подписать или переименовать точку']
        ];
        const toolButtons = {};
        toolDefs.forEach(function (def) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'geo-tool';
            btn.dataset.tool = def[0];
            btn.textContent = def[1];
            btn.title = def[2];
            btn.setAttribute('aria-label', def[2]);
            tools.appendChild(btn);
            toolButtons[def[0]] = btn;
        });
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'geo-tool geo-clear';
        clearBtn.textContent = 'Очистить всё';
        tools.appendChild(clearBtn);
        root.appendChild(tools);

        const canvasWrap = document.createElement('div');
        canvasWrap.className = 'geo-canvas-wrap';
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('class', 'geo-svg');
        svg.setAttribute('viewBox', '0 0 ' + VB_W + ' ' + VB_H);
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Сетка для построения геометрических фигур');
        canvasWrap.appendChild(svg);
        const labelEditor = document.createElement('input');
        labelEditor.type = 'text';
        labelEditor.className = 'geo-label-editor';
        labelEditor.maxLength = 4;
        labelEditor.hidden = true;
        labelEditor.setAttribute('aria-label', 'Обозначение точки');
        canvasWrap.appendChild(labelEditor);
        root.appendChild(canvasWrap);

        const hint = document.createElement('div');
        hint.className = 'geo-hint';
        root.appendChild(hint);

        host.appendChild(root);

        function findPoint(id) {
            return state.points.find(function (p) { return p.id === Number(id); });
        }

        function nextLabel() {
            const used = new Set(state.points.map(function (p) { return p.label; }));
            for (let i = 0; i < 26; i++) {
                const letter = String.fromCharCode(65 + i);
                if (!used.has(letter)) return letter;
            }
            let n = 1;
            while (used.has('P' + n)) n++;
            return 'P' + n;
        }

        function addPoint(x, y, label) {
            const id = state.nextPointId++;
            const point = {
                id: id,
                x: clamp(x, 0, COLS),
                y: clamp(y, 0, ROWS),
                label: label || nextLabel()
            };
            state.points.push(point);
            return id;
        }

        function addRect(a, b) {
            const left = Math.min(a.x, b.x);
            const right = Math.max(a.x, b.x);
            const bottom = Math.min(a.y, b.y);
            const top = Math.max(a.y, b.y);
            if (left === right || bottom === top) return false;
            const ids = [
                addPoint(left, top),
                addPoint(right, top),
                addPoint(right, bottom),
                addPoint(left, bottom)
            ];
            state.shapes.push({ type: 'rect', pts: ids });
            return true;
        }

        function addSquare(a, b) {
            if (a.x === b.x && a.y === b.y) return false;
            const cx = (a.x + b.x) / 2;
            const cy = (a.y + b.y) / 2;
            const hx = (b.x - a.x) / 2;
            const hy = (b.y - a.y) / 2;
            const rx = -hy;
            const ry = hx;
            const vertices = [
                { x: a.x, y: a.y },
                { x: cx + rx, y: cy + ry },
                { x: b.x, y: b.y },
                { x: cx - rx, y: cy - ry }
            ];
            if (vertices.some(function (p) { return p.x < 0 || p.x > COLS || p.y < 0 || p.y > ROWS; })) return false;
            const ids = vertices.map(function (p) { return addPoint(p.x, p.y); });
            state.shapes.push({ type: 'square', pts: ids });
            return true;
        }

        function segmentIntersection(a, b, c, d) {
            const rx = b.x - a.x;
            const ry = b.y - a.y;
            const sx = d.x - c.x;
            const sy = d.y - c.y;
            const denominator = rx * sy - ry * sx;
            if (Math.abs(denominator) < 1e-9) return null;
            const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / denominator;
            const u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / denominator;
            if (t <= 1e-6 || t >= 1 - 1e-6 || u <= 1e-6 || u >= 1 - 1e-6) return null;
            return { x: a.x + t * rx, y: a.y + t * ry };
        }

        function addSegment(a, b) {
            if (!a || !b || a === b) return false;
            if (state.segments.some(function (s) { return (s.a === a && s.b === b) || (s.a === b && s.b === a); })) return true;
            const existing = state.segments.slice();
            state.segments.push({ a: a, b: b });
            const pa = findPoint(a);
            const pb = findPoint(b);
            existing.forEach(function (s) {
                const pc = findPoint(s.a);
                const pd = findPoint(s.b);
                if (!pa || !pb || !pc || !pd) return;
                const cross = segmentIntersection(pa, pb, pc, pd);
                if (!cross) return;
                if (state.points.some(function (p) { return Math.abs(p.x - cross.x) < 1e-6 && Math.abs(p.y - cross.y) < 1e-6; })) return;
                addPoint(cross.x, cross.y);
            });
            return true;
        }

        function addTriangle(ids) {
            if (ids.length !== 3) return;
            const unique = Array.from(new Set(ids));
            if (unique.length !== 3) return;
            state.shapes.push({ type: 'triangle', pts: unique });
        }

        function eventToGrid(evt) {
            const rect = svg.getBoundingClientRect();
            const px = (evt.clientX - rect.left) * VB_W / rect.width;
            const py = (evt.clientY - rect.top) * VB_H / rect.height;
            return {
                x: clamp(Math.round((px - OX) / CELL), 0, COLS),
                y: clamp(Math.round((OY - py) / CELL), 0, ROWS)
            };
        }

        function pointIdFromEvent(evt) {
            const target = evt.target;
            const el = target && target.closest ? target.closest('[data-point-id]') : null;
            return el ? Number(el.getAttribute('data-point-id')) : null;
        }

        function changed() {
            render();
            onChange();
        }

        function clearAll() {
            if (!state.points.length && !state.shapes.length && !state.segments.length) return;
            if (!window.confirm('Очистить все построения?')) return;
            state.points = [];
            state.shapes = [];
            state.segments = [];
            state.nextPointId = 1;
            pending = [];
            editorPointId = null;
            labelEditor.hidden = true;
            changed();
        }

        function selectedPointClass(id) {
            return pending.indexOf(id) >= 0 ? ' is-selected' : '';
        }

        function shapePoints(shape) {
            return shape.pts.map(findPoint).filter(Boolean);
        }

        function measureText(x, y, text, cls) {
            return '<text x="' + x + '" y="' + y + '" class="geo-measure ' + (cls || '') + '">' + esc(text) + '</text>';
        }

        function renderShapes() {
            let polygons = '';
            let labels = '';
            state.shapes.forEach(function (shape) {
                const pts = shapePoints(shape);
                if (pts.length < 3) return;
                const svgPoints = pts.map(function (p) { return svgX(p.x) + ',' + svgY(p.y); }).join(' ');
                if (shape.type === 'triangle') {
                    const area = areaOf(pts);
                    const cx = pts.reduce(function (s, p) { return s + svgX(p.x); }, 0) / pts.length;
                    const cy = pts.reduce(function (s, p) { return s + svgY(p.y); }, 0) / pts.length;
                    polygons += '<polygon points="' + svgPoints + '" class="geo-shape geo-shape-triangle"></polygon>';
                    labels += measureText(cx, cy + 4, fmt(area) + ' см²', 'is-triangle');
                } else {
                    const xs = pts.map(function (p) { return svgX(p.x); });
                    const ys = pts.map(function (p) { return svgY(p.y); });
                    const minX = Math.min.apply(null, xs);
                    const maxX = Math.max.apply(null, xs);
                    const minY = Math.min.apply(null, ys);
                    const maxY = Math.max.apply(null, ys);
                    const w = (maxX - minX) / CELL;
                    const h = (maxY - minY) / CELL;
                    polygons += '<polygon points="' + svgPoints + '" class="geo-shape geo-shape-rect"></polygon>';
                    if (shape.type === 'rect') {
                        labels += measureText((minX + maxX) / 2, minY - 5, fmt(w) + ' см', 'is-side');
                        labels += '<text x="' + (minX - 6) + '" y="' + ((minY + maxY) / 2) + '" class="geo-measure is-side" text-anchor="end">' + esc(fmt(h) + ' см') + '</text>';
                    }
                    labels += measureText(minX + 7, minY + 15, 'S = ' + fmt(areaOf(pts)) + ' см²', 'is-area');
                }
            });
            return { polygons: polygons, labels: labels };
        }

        function renderGrid() {
            let html = '<rect x="0" y="0" width="' + VB_W + '" height="' + VB_H + '" fill="#f8fbfe"></rect>';
            for (let i = 0; i <= COLS; i++) {
                const x = svgX(i);
                html += '<line x1="' + x + '" y1="' + svgY(ROWS) + '" x2="' + x + '" y2="' + svgY(0) + '" class="geo-grid-line"></line>';
                html += '<text x="' + x + '" y="354" class="geo-axis-label" text-anchor="middle">' + i + '</text>';
            }
            for (let j = 0; j <= ROWS; j++) {
                const y = svgY(j);
                html += '<line x1="' + svgX(0) + '" y1="' + y + '" x2="' + svgX(COLS) + '" y2="' + y + '" class="geo-grid-line"></line>';
                html += '<text x="9" y="' + (y + 3) + '" class="geo-axis-label" text-anchor="middle">' + j + '</text>';
            }
            html += '<line x1="' + svgX(0) + '" y1="' + svgY(0) + '" x2="' + svgX(COLS) + '" y2="' + svgY(0) + '" class="geo-axis"></line>';
            html += '<line x1="' + svgX(0) + '" y1="' + svgY(0) + '" x2="' + svgX(0) + '" y2="' + svgY(ROWS) + '" class="geo-axis"></line>';
            return html;
        }

        function renderPoints() {
            let html = '';
            state.points.forEach(function (p) {
                const x = svgX(p.x);
                const y = svgY(p.y);
                const selected = selectedPointClass(p.id);
                html += '<g class="geo-point-group' + selected + '" data-point-id="' + p.id + '">' +
                    '<circle cx="' + x + '" cy="' + y + '" r="12" class="geo-point-hit"></circle>' +
                    '<circle cx="' + x + '" cy="' + y + '" r="4" class="geo-point"></circle>' +
                    '<text x="' + (x + 7) + '" y="' + (y - 7) + '" class="geo-point-label" data-point-id="' + p.id + '">' + esc(p.label) + '</text>' +
                    '</g>';
            });
            return html;
        }

        function renderPreview() {
            if (!previewPos || !pending.length) return '';
            if (mode === 'rect') {
                const a = pending[0];
                const x = Math.min(svgX(a.x), svgX(previewPos.x));
                const y = Math.min(svgY(a.y), svgY(previewPos.y));
                const w = Math.abs(svgX(a.x) - svgX(previewPos.x));
                const h = Math.abs(svgY(a.y) - svgY(previewPos.y));
                if (w < 1 || h < 1) return '';
                return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="geo-preview"></rect>';
            }
            if (mode === 'square') {
                const a = pending[0];
                return '<line x1="' + svgX(a.x) + '" y1="' + svgY(a.y) + '" x2="' + svgX(previewPos.x) + '" y2="' + svgY(previewPos.y) + '" class="geo-preview"></line>';
            }
            if (mode === 'segment') {
                const a = findPoint(pending[0]);
                if (!a) return '';
                return '<line x1="' + svgX(a.x) + '" y1="' + svgY(a.y) + '" x2="' + svgX(previewPos.x) + '" y2="' + svgY(previewPos.y) + '" class="geo-preview"></line>';
            }
            if (mode === 'triangle') {
                return pending.map(function (id) {
                    const p = findPoint(id);
                    if (!p) return '';
                    return '<line x1="' + svgX(p.x) + '" y1="' + svgY(p.y) + '" x2="' + svgX(previewPos.x) + '" y2="' + svgY(previewPos.y) + '" class="geo-preview"></line>';
                }).join('');
            }
            return '';
        }

        function render() {
            svg.innerHTML = renderGrid();
            const base = svg.innerHTML;
            const shapeParts = renderShapes();
            svg.innerHTML = base +
                '<g class="geo-shapes">' + shapeParts.polygons + '</g>' +
                '<g class="geo-segments">' + state.segments.map(function (s) {
                    const a = findPoint(s.a);
                    const b = findPoint(s.b);
                    if (!a || !b) return '';
                    return '<line x1="' + svgX(a.x) + '" y1="' + svgY(a.y) + '" x2="' + svgX(b.x) + '" y2="' + svgY(b.y) + '" class="geo-segment"></line>';
                }).join('') + '</g>' +
                '<g class="geo-measures">' + shapeParts.labels + '</g>' +
                '<g class="geo-preview-layer">' + renderPreview() + '</g>' +
                '<g class="geo-points">' + renderPoints() + '</g>';

            Object.keys(toolButtons).forEach(function (key) {
                toolButtons[key].classList.toggle('is-active', key === mode);
                toolButtons[key].setAttribute('aria-pressed', key === mode ? 'true' : 'false');
            });

            if (pending.length && (mode === 'rect' || mode === 'square')) {
                const p = pending[0];
                svg.innerHTML += '<circle cx="' + svgX(p.x) + '" cy="' + svgY(p.y) + '" r="5" class="geo-pending-point"></circle>';
            }

            if (pending.length === 1 && mode === 'rect') hint.textContent = 'Теперь нажми на противоположный угол.';
            else if (pending.length === 1 && mode === 'square') hint.textContent = 'Теперь нажми на второй угол квадрата.';
            else if (pending.length === 1 && mode === 'segment') hint.textContent = 'Теперь нажми на вторую точку.';
            else if (pending.length === 2 && mode === 'triangle') hint.textContent = 'Осталось выбрать третью точку.';
            else if (pending.length === 1 && mode === 'triangle') hint.textContent = 'Теперь выбери вторую точку.';
            else hint.textContent = HINTS[mode];
        }

        function positionEditor(point) {
            const svgRect = svg.getBoundingClientRect();
            const wrapRect = canvasWrap.getBoundingClientRect();
            const sx = svgRect.left - wrapRect.left + svgX(point.x) * svgRect.width / VB_W;
            const sy = svgRect.top - wrapRect.top + svgY(point.y) * svgRect.height / VB_H;
            labelEditor.style.left = sx + 'px';
            labelEditor.style.top = sy + 'px';
        }

        function finishEditor(commit) {
            if (!editorPointId) return;
            const id = editorPointId;
            editorPointId = null;
            const point = findPoint(id);
            const value = labelEditor.value.trim();
            labelEditor.hidden = true;
            if (commit && point && value && value !== point.label) {
                point.label = value.slice(0, 4);
                changed();
            }
        }

        function openEditor(pointId) {
            const point = findPoint(pointId);
            if (!point) return;
            finishEditor(true);
            editorPointId = point.id;
            positionEditor(point);
            labelEditor.value = point.label;
            labelEditor.hidden = false;
            labelEditor.focus();
            labelEditor.select();
        }

        function setMode(nextMode) {
            mode = nextMode;
            pending = [];
            previewPos = null;
            finishEditor(false);
            render();
        }

        toolDefs.forEach(function (def) {
            toolButtons[def[0]].addEventListener('click', function () { setMode(def[0]); });
        });
        clearBtn.addEventListener('click', clearAll);

        svg.addEventListener('click', function (evt) {
            const pointId = pointIdFromEvent(evt);
            if (mode === 'label') {
                if (pointId) openEditor(pointId);
                return;
            }

            if (mode === 'point') {
                const pos = eventToGrid(evt);
                if (state.points.some(function (p) { return p.x === pos.x && p.y === pos.y; })) return;
                addPoint(pos.x, pos.y);
                changed();
                return;
            }

            if (mode === 'rect' || mode === 'square') {
                const pos = eventToGrid(evt);
                if (!pending.length) {
                    pending = [pos];
                    render();
                    return;
                }
                const first = pending[0];
                const made = mode === 'rect' ? addRect(first, pos) : addSquare(first, pos);
                if (made) {
                    pending = [];
                    changed();
                } else {
                    hint.textContent = mode === 'rect'
                        ? 'Нужны две разные вершины по ширине и высоте.'
                        : 'Нужны две разные вершины, и квадрат должен помещаться в сетку.';
                }
                return;
            }

            if (!pointId) return;
            if (mode === 'segment') {
                if (!pending.length) {
                    pending = [pointId];
                    render();
                    return;
                }
                if (pending[0] === pointId) {
                    pending = [];
                    render();
                    return;
                }
                addSegment(pending[0], pointId);
                pending = [];
                changed();
                return;
            }

            if (mode === 'triangle') {
                if (pending.indexOf(pointId) >= 0) return;
                pending.push(pointId);
                if (pending.length === 3) {
                    addTriangle(pending.slice());
                    pending = [];
                    changed();
                } else {
                    render();
                }
            }
        });

        svg.addEventListener('pointermove', function (evt) {
            if (!pending.length || mode === 'point' || mode === 'label') return;
            const pid = (mode === 'segment' || mode === 'triangle') ? pointIdFromEvent(evt) : null;
            const point = pid ? findPoint(pid) : null;
            previewPos = point || eventToGrid(evt);
            render();
        });
        svg.addEventListener('pointerleave', function () {
            if (previewPos) {
                previewPos = null;
                render();
            }
        });

        svg.addEventListener('dblclick', function (evt) {
            const pointId = pointIdFromEvent(evt);
            if (pointId) openEditor(pointId);
        });

        labelEditor.addEventListener('keydown', function (evt) {
            if (evt.key === 'Enter') {
                evt.preventDefault();
                finishEditor(true);
            } else if (evt.key === 'Escape') {
                evt.preventDefault();
                finishEditor(false);
            }
        });
        labelEditor.addEventListener('blur', function () { finishEditor(true); });
        labelEditor.addEventListener('mousedown', function (evt) { evt.stopPropagation(); });
        labelEditor.addEventListener('touchstart', function (evt) { evt.stopPropagation(); }, { passive: false });

        // Внутренние взаимодействия не должны перетаскивать элемент доски;
        // для перемещения виджета остаётся ручка .geo-drag.
        root.addEventListener('mousedown', function (evt) {
            if (!evt.target.closest('.geo-drag')) evt.stopPropagation();
        });
        root.addEventListener('touchstart', function (evt) {
            if (!evt.target.closest('.geo-drag')) evt.stopPropagation();
        }, { passive: false });

        render();

        return {
            getData: function () {
                return {
                    points: state.points.map(function (p) { return { id: p.id, x: p.x, y: p.y, label: p.label }; }),
                    shapes: state.shapes.map(function (s) { return { type: s.type, pts: s.pts.slice() }; }),
                    segments: state.segments.map(function (s) { return { a: s.a, b: s.b }; })
                };
            }
        };
    }

    return { build: build };
})();
