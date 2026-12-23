/* Файл: assets/geometry-widget.js
   Универсальный конструктор фигур для Math Board.
   1 клетка = 1 см; geoData v2 хранит точки, отрезки, фигуры и производные точки пересечений. */
window.MathBoardGeometry = (function () {
    'use strict';

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const CELL = 36;
    const COLS = 30;
    const ROWS = 20;
    const OX = 20;
    const OY = 20 + ROWS * CELL;
    const VB_W = OX * 2 + COLS * CELL;
    const VB_H = OY + 20;
    const TOL = 1e-6;

    const TOOL_DEFS = [
        ['select', 'Выбор', 'Выбрать фигуру, отрезок или точку'],
        ['rect', 'Прямоугольник', 'Прямоугольник по двум противоположным углам'],
        ['square', 'Квадрат', 'Квадрат по стороне или по диагонали'],
        ['point', 'Точка', 'Поставить точку на клетку или на отрезок'],
        ['segment', 'Отрезок', 'Соединить две точки отрезком'],
        ['triangle', 'Треугольник', 'Треугольник по трём точкам'],
        ['polygon', 'Многоугольник', 'Многоугольник по готовым точкам: от 3 до 8 вершин'],
        ['label', 'Подпись', 'Подписать или переименовать точку']
    ];

    const HINTS = {
        select: 'Выбор: нажми на фигуру, отрезок или точку.',
        rect: 'Прямоугольник: нажми на два противоположных угла.',
        point: 'Точка: нажми на клетку или на отрезок — точка прилипнет к нему.',
        segment: 'Отрезок: нажми на первую точку, затем на вторую.',
        triangle: 'Треугольник: нажми на три точки — он появится сам.',
        polygon: 'Многоугольник: нажми на вершины по порядку. Закончить — нажми на первую точку.',
        label: 'Подпись: нажми на точку и введи букву.'
    };

    const SQUARE_HINTS = {
        side: 'Квадрат: нажми на два соседних угла — они задают сторону.',
        diagonal: 'Квадрат по диагонали: нажми на два противоположных угла.'
    };

    function esc(value) {
        return String(value).replace(/[&<>"']/g, function (ch) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
        });
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function near(a, b) {
        return Math.abs(a.x - b.x) < TOL && Math.abs(a.y - b.y) < TOL;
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
            let label = raw.label !== undefined
                ? String(raw.label)
                : String.fromCharCode(65 + (points.length % 26));
            if (label && usedLabels.has(label)) {
                let n = 1;
                while (usedLabels.has(label + n)) n++;
                label += n;
            }
            if (label) usedLabels.add(label);
            idMap.set(oldId, id);
            const rawAttach = raw.attach;
            let attach = null;
            if (rawAttach && (rawAttach.kind === 'segment' || rawAttach.kind === 'shape')) {
                attach = {
                    kind: rawAttach.kind,
                    id: rawAttach.id,
                    edge: Number(rawAttach.edge) || 0,
                    t: clamp(Number(rawAttach.t) || 0, 0, 1)
                };
            }
            points.push({
                id: id,
                x: clamp(x, 0, COLS),
                y: clamp(y, 0, ROWS),
                label: label,
                labelVisible: raw.labelVisible !== undefined ? !!raw.labelVisible : !!label,
                derived: !!raw.derived,
                attach: attach
            });
        });

        const segments = [];
        const segmentIdMap = new Map();
        const rawSegments = data && Array.isArray(data.segments) ? data.segments : [];
        rawSegments.forEach(function (raw) {
            if (!raw) return;
            const a = idMap.get(String(raw.a));
            const b = idMap.get(String(raw.b));
            if (!a || !b || a === b) return;
            if (segments.some(function (s) { return (s.a === a && s.b === b) || (s.a === b && s.b === a); })) return;
            let id = raw.id !== undefined && Number.isFinite(Number(raw.id)) ? Number(raw.id) : null;
            if (id === null || segments.some(function (s) { return s.id === id; })) {
                id = segments.length + 1;
                while (segments.some(function (s) { return s.id === id; })) id++;
            }
            if (raw.id !== undefined) segmentIdMap.set(String(raw.id), id);
            segments.push({ id: id, a: a, b: b });
        });

        const shapes = [];
        const shapeIdMap = new Map();
        const rawShapes = data && Array.isArray(data.shapes) ? data.shapes : [];
        rawShapes.forEach(function (raw) {
            if (!raw || !Array.isArray(raw.pts)) return;
            if (raw.type !== 'rect' && raw.type !== 'square' && raw.type !== 'triangle' && raw.type !== 'polygon') return;
            if (raw.type === 'polygon' && (raw.pts.length < 3 || raw.pts.length > 8)) return;
            const need = raw.type === 'triangle' ? 3 : 4;
            if (raw.type !== 'polygon' && raw.pts.length !== need) return;
            const ids = raw.pts.map(function (id) { return idMap.get(String(id)); });
            if (ids.some(function (id) { return !id; })) return;
            let id = raw.id !== undefined && Number.isFinite(Number(raw.id)) ? Number(raw.id) : null;
            if (id === null || shapes.some(function (s) { return s.id === id; })) {
                id = shapes.length + 1;
                while (shapes.some(function (s) { return s.id === id; })) id++;
            }
            if (raw.id !== undefined) shapeIdMap.set(String(raw.id), id);
            shapes.push({
                id: id,
                type: raw.type,
                pts: ids,
                construction: raw.construction || (raw.type === 'square' ? 'diagonal' : '')
            });
        });

        points.forEach(function (point) {
            if (!point.attach) return;
            if (point.attach.kind === 'segment') {
                const mapped = segmentIdMap.get(String(point.attach.id));
                point.attach.id = mapped === undefined ? null : mapped;
            } else if (point.attach.kind === 'shape') {
                const mapped = shapeIdMap.get(String(point.attach.id));
                point.attach.id = mapped === undefined ? null : mapped;
            }
            if (point.attach.id === null) point.attach = null;
        });

        const maxSegmentId = segments.reduce(function (max, s) { return Math.max(max, s.id); }, 0);
        const maxShapeId = shapes.reduce(function (max, s) { return Math.max(max, s.id); }, 0);

        return {
            v: 2,
            labelsVisible: !(data && data.labelsVisible === false),
            points: points,
            segments: segments,
            shapes: shapes,
            nextPointId: points.length + 1,
            nextSegmentId: maxSegmentId + 1,
            nextShapeId: maxShapeId + 1
        };
    }

    function build(host, initialData, options) {
        const onChange = options && typeof options.onChange === 'function' ? options.onChange : function () {};
        const state = normalizeData(initialData);

        let mode = 'rect';
        let squareMode = 'side';
        let pending = [];
        let previewPos = null;
        let selection = null;
        let editorPointId = null;
        let notice = '';
        let zoom = 1;
        let panMode = false;
        let panDrag = null;
        let drag = null;
        let suppressClick = false;

        const root = document.createElement('div');
        root.className = 'geo-container';

        const head = document.createElement('div');
        head.className = 'geo-head';
        const title = document.createElement('span');
        title.className = 'geo-title';
        title.textContent = 'Конструктор фигур';
        const scale = document.createElement('span');
        scale.className = 'geo-scale';
        scale.textContent = '1 клетка = 1 см · поле прокручивается';
        const dragHandle = document.createElement('span');
        dragHandle.className = 'geo-drag';
        dragHandle.title = 'Перетащить виджет';
        dragHandle.setAttribute('aria-hidden', 'true');
        dragHandle.textContent = '⠿';
        head.appendChild(title);
        head.appendChild(scale);
        head.appendChild(dragHandle);
        root.appendChild(head);

        const tools = document.createElement('div');
        tools.className = 'geo-tools';
        tools.setAttribute('role', 'toolbar');
        tools.setAttribute('aria-label', 'Инструменты геометрии');
        const toolButtons = {};
        TOOL_DEFS.forEach(function (def) {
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
        clearBtn.textContent = 'Очистить поле';
        tools.appendChild(clearBtn);
        root.appendChild(tools);

        const squareModes = document.createElement('div');
        squareModes.className = 'geo-square-modes';
        squareModes.hidden = true;
        const squareLabel = document.createElement('span');
        squareLabel.textContent = 'Квадрат:';
        squareModes.appendChild(squareLabel);
        const squareModeButtons = {};
        [['side', 'По стороне'], ['diagonal', 'По диагонали']].forEach(function (item) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'geo-square-mode';
            btn.dataset.squareMode = item[0];
            btn.textContent = item[1];
            btn.title = item[0] === 'side'
                ? 'Две соседние вершины задают сторону квадрата'
                : 'Две противоположные вершины задают диагональ';
            squareModes.appendChild(btn);
            squareModeButtons[item[0]] = btn;
        });
        root.appendChild(squareModes);

        const selectionPanel = document.createElement('div');
        selectionPanel.className = 'geo-selection';
        selectionPanel.hidden = true;
        const selectionLabel = document.createElement('span');
        selectionLabel.className = 'geo-selection-label';
        selectionPanel.appendChild(selectionLabel);
        const selectionButtons = {};
        [
            ['copy', 'Сделать копию'],
            ['rotate-ccw', '↺ 90°'],
            ['rotate-cw', '↻ 90°'],
            ['delete', 'Удалить']
        ].forEach(function (item) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'geo-selection-btn';
            btn.dataset.geoAction = item[0];
            btn.textContent = item[1];
            selectionPanel.appendChild(btn);
            selectionButtons[item[0]] = btn;
        });
        root.appendChild(selectionPanel);

        const canvasWrap = document.createElement('div');
        canvasWrap.className = 'geo-canvas-wrap';
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('class', 'geo-svg');
        svg.setAttribute('viewBox', '0 0 ' + VB_W + ' ' + VB_H);
        svg.setAttribute('width', VB_W);
        svg.setAttribute('height', VB_H);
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

        const viewControls = document.createElement('div');
        viewControls.className = 'geo-view';
        viewControls.setAttribute('role', 'group');
        viewControls.setAttribute('aria-label', 'Масштаб и перемещение поля');
        const zoomOutBtn = document.createElement('button');
        zoomOutBtn.type = 'button';
        zoomOutBtn.className = 'geo-view-btn';
        zoomOutBtn.dataset.geoView = 'zoom-out';
        zoomOutBtn.textContent = '−';
        zoomOutBtn.title = 'Уменьшить поле';
        const zoomLabel = document.createElement('span');
        zoomLabel.className = 'geo-zoom-label';
        zoomLabel.textContent = '100%';
        const zoomInBtn = document.createElement('button');
        zoomInBtn.type = 'button';
        zoomInBtn.className = 'geo-view-btn';
        zoomInBtn.dataset.geoView = 'zoom-in';
        zoomInBtn.textContent = '+';
        zoomInBtn.title = 'Увеличить поле';
        const fitBtn = document.createElement('button');
        fitBtn.type = 'button';
        fitBtn.className = 'geo-view-btn';
        fitBtn.dataset.geoView = 'fit';
        fitBtn.textContent = 'Показать всё';
        const panBtn = document.createElement('button');
        panBtn.type = 'button';
        panBtn.className = 'geo-view-btn';
        panBtn.dataset.geoView = 'pan';
        panBtn.textContent = 'Двигать поле';
        panBtn.title = 'Перемещать поле, не рисуя';
        const labelsBtn = document.createElement('button');
        labelsBtn.type = 'button';
        labelsBtn.className = 'geo-view-btn';
        labelsBtn.dataset.geoView = 'labels';
        labelsBtn.textContent = 'Подписи';
        labelsBtn.title = 'Показать или скрыть буквы точек';
        viewControls.appendChild(zoomOutBtn);
        viewControls.appendChild(zoomLabel);
        viewControls.appendChild(zoomInBtn);
        viewControls.appendChild(fitBtn);
        viewControls.appendChild(panBtn);
        viewControls.appendChild(labelsBtn);
        root.appendChild(viewControls);

        const hint = document.createElement('div');
        hint.className = 'geo-hint';
        root.appendChild(hint);

        host.appendChild(root);

        function findPoint(id) {
            return state.points.find(function (p) { return p.id === Number(id); });
        }

        function findShape(id) {
            return state.shapes.find(function (s) { return s.id === Number(id); });
        }

        function findSegment(id) {
            return state.segments.find(function (s) { return s.id === Number(id); });
        }

        function nextLabel() {
            const used = new Set(state.points.filter(function (p) { return p.label; }).map(function (p) { return p.label; }));
            for (let i = 0; i < 26; i++) {
                const letter = String.fromCharCode(65 + i);
                if (!used.has(letter)) return letter;
            }
            let n = 1;
            while (used.has('P' + n)) n++;
            return 'P' + n;
        }

        function addPoint(x, y, label, opts) {
            opts = opts || {};
            const hasLabel = label !== undefined;
            const actualLabel = hasLabel ? String(label) : nextLabel();
            const visible = opts.labelVisible !== undefined ? !!opts.labelVisible : !!actualLabel;
            const point = {
                id: state.nextPointId++,
                x: clamp(x, 0, COLS),
                y: clamp(y, 0, ROWS),
                label: actualLabel,
                labelVisible: visible,
                derived: !!opts.derived,
                attach: null
            };
            state.points.push(point);
            return point.id;
        }

        function pointUsedByShape(id) {
            return state.shapes.some(function (s) { return s.pts.indexOf(id) >= 0; });
        }

        function pointUsedBySegment(id) {
            return state.segments.some(function (s) { return s.a === id || s.b === id; });
        }

        function pointUsedByAnything(id) {
            return pointUsedByShape(id) || pointUsedBySegment(id);
        }

        function closestOnSegment(a, b, p) {
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len2 = dx * dx + dy * dy;
            if (len2 < 1e-12) return { x: a.x, y: a.y, t: 0, dist: Math.hypot(p.x - a.x, p.y - a.y) };
            const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len2, 0, 1);
            const x = a.x + t * dx;
            const y = a.y + t * dy;
            return { x: x, y: y, t: t, dist: Math.hypot(p.x - x, p.y - y) };
        }

        function nearestAttachment(pos) {
            const threshold = 0.38;
            let best = null;
            function consider(x, y, t, dist, kind, id, edge) {
                if (dist > threshold) return;
                if (best && dist >= best.dist) return;
                best = { x: x, y: y, t: t, dist: dist, kind: kind, id: id, edge: edge || 0 };
            }
            state.segments.forEach(function (seg) {
                const a = findPoint(seg.a);
                const b = findPoint(seg.b);
                if (!a || !b) return;
                const nearPoint = closestOnSegment(a, b, pos);
                consider(nearPoint.x, nearPoint.y, nearPoint.t, nearPoint.dist, 'segment', seg.id, 0);
            });
            state.shapes.forEach(function (shape) {
                const pts = shape.pts.map(findPoint).filter(Boolean);
                if (pts.length < 2) return;
                for (let i = 0; i < pts.length; i++) {
                    const a = pts[i];
                    const b = pts[(i + 1) % pts.length];
                    const nearPoint = closestOnSegment(a, b, pos);
                    consider(nearPoint.x, nearPoint.y, nearPoint.t, nearPoint.dist, 'shape', shape.id, i);
                }
            });
            if (!best) return null;
            if (Math.abs(best.t - 0.5) < 0.06) best.t = 0.5;
            if (best.t === 0.5) {
                if (best.kind === 'segment') {
                    const seg = findSegment(best.id);
                    const a = seg && findPoint(seg.a);
                    const b = seg && findPoint(seg.b);
                    if (a && b) { best.x = (a.x + b.x) / 2; best.y = (a.y + b.y) / 2; }
                } else {
                    const shape = findShape(best.id);
                    const pts = shape ? shape.pts.map(findPoint).filter(Boolean) : [];
                    const a = pts[best.edge];
                    const b = pts[(best.edge + 1) % pts.length];
                    if (a && b) { best.x = (a.x + b.x) / 2; best.y = (a.y + b.y) / 2; }
                }
                best.t = 0.5;
            }
            return {
                kind: best.kind,
                id: best.id,
                edge: best.edge,
                t: best.t,
                x: best.x,
                y: best.y
            };
        }

        function updateAttachment(point) {
            if (!point || !point.attach) return;
            const attach = point.attach;
            if (attach.kind === 'segment') {
                const seg = findSegment(attach.id);
                const a = seg && findPoint(seg.a);
                const b = seg && findPoint(seg.b);
                if (!a || !b) { point.attach = null; return; }
                point.x = a.x + (b.x - a.x) * attach.t;
                point.y = a.y + (b.y - a.y) * attach.t;
            } else if (attach.kind === 'shape') {
                const shape = findShape(attach.id);
                const pts = shape ? shape.pts.map(findPoint).filter(Boolean) : [];
                if (pts.length < 2) { point.attach = null; return; }
                const edge = ((attach.edge % pts.length) + pts.length) % pts.length;
                const a = pts[edge];
                const b = pts[(edge + 1) % pts.length];
                point.x = a.x + (b.x - a.x) * attach.t;
                point.y = a.y + (b.y - a.y) * attach.t;
            }
        }

        function refreshAttachments() {
            state.points.forEach(function (point) {
                if (point.attach) updateAttachment(point);
            });
        }

        function shapeHasAttachedUsed(shape) {
            return state.points.some(function (point) {
                return point.attach && point.attach.kind === 'shape' &&
                    point.attach.id === shape.id && pointUsedByAnything(point.id);
            });
        }

        function segmentHasAttachedUsed(seg) {
            return state.points.some(function (point) {
                return point.attach && point.attach.kind === 'segment' &&
                    point.attach.id === seg.id && pointUsedByAnything(point.id);
            });
        }

        function detachParent(kind, id) {
            state.points.forEach(function (point) {
                if (point.attach && point.attach.kind === kind && point.attach.id === id) point.attach = null;
            });
        }

        function segmentIntersection(a, b, c, d) {
            if (!a || !b || !c || !d) return null;
            const rx = b.x - a.x;
            const ry = b.y - a.y;
            const sx = d.x - c.x;
            const sy = d.y - c.y;
            const denominator = rx * sy - ry * sx;
            if (Math.abs(denominator) < 1e-9) return null;
            const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / denominator;
            const u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / denominator;
            if (t <= TOL || t >= 1 - TOL || u <= TOL || u >= 1 - TOL) return null;
            return { x: a.x + t * rx, y: a.y + t * ry };
        }

        function allIntersections() {
            const out = [];
            for (let i = 0; i < state.segments.length; i++) {
                const sa = state.segments[i];
                const a = findPoint(sa.a);
                const b = findPoint(sa.b);
                for (let j = i + 1; j < state.segments.length; j++) {
                    const sb = state.segments[j];
                    const c = findPoint(sb.a);
                    const d = findPoint(sb.b);
                    const cross = segmentIntersection(a, b, c, d);
                    if (!cross) continue;
                    if (!out.some(function (p) { return near(p, cross); })) out.push(cross);
                }
            }
            return out;
        }

        function refreshDerivedPoints() {
            const wanted = allIntersections();
            state.points = state.points.filter(function (p) {
                if (!p.derived) return true;
                if (wanted.some(function (w) { return near(p, w); })) return true;
                return pointUsedByShape(p.id);
            });
            wanted.forEach(function (w) {
                if (!state.points.some(function (p) { return near(p, w); })) {
                    addPoint(w.x, w.y, undefined, { derived: true });
                }
            });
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
            state.shapes.push({ id: state.nextShapeId++, type: 'rect', pts: ids, construction: 'opposite' });
            return true;
        }

        function squareSideVertices(a, b) {
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            if (dx === 0 && dy === 0) return null;
            const px = -dy;
            const py = dx;
            const variants = [
                [a, b, { x: b.x + px, y: b.y + py }, { x: a.x + px, y: a.y + py }],
                [a, b, { x: b.x - px, y: b.y - py }, { x: a.x - px, y: a.y - py }]
            ];
            for (let i = 0; i < variants.length; i++) {
                const verts = variants[i];
                if (verts.every(function (p) { return p.x >= 0 && p.x <= COLS && p.y >= 0 && p.y <= ROWS; })) return verts;
            }
            return null;
        }

        function addSquareSide(a, b) {
            const verts = squareSideVertices(a, b);
            if (!verts) return false;
            const ids = verts.map(function (p) { return addPoint(p.x, p.y); });
            state.shapes.push({ id: state.nextShapeId++, type: 'square', pts: ids, construction: 'side' });
            return true;
        }

        function addSquareDiag(a, b) {
            if (a.x === b.x && a.y === b.y) return false;
            const cx = (a.x + b.x) / 2;
            const cy = (a.y + b.y) / 2;
            const hx = (b.x - a.x) / 2;
            const hy = (b.y - a.y) / 2;
            const rx = -hy;
            const ry = hx;
            const verts = [
                { x: a.x, y: a.y },
                { x: cx + rx, y: cy + ry },
                { x: b.x, y: b.y },
                { x: cx - rx, y: cy - ry }
            ];
            if (verts.some(function (p) { return p.x < 0 || p.x > COLS || p.y < 0 || p.y > ROWS; })) return false;
            const ids = verts.map(function (p) { return addPoint(p.x, p.y); });
            state.shapes.push({ id: state.nextShapeId++, type: 'square', pts: ids, construction: 'diagonal' });
            return true;
        }

        function addSegment(a, b) {
            if (!a || !b || a === b) return false;
            if (state.segments.some(function (s) { return (s.a === a && s.b === b) || (s.a === b && s.b === a); })) return true;
            state.segments.push({ id: state.nextSegmentId++, a: a, b: b });
            refreshDerivedPoints();
            return true;
        }

        function addTriangle(ids) {
            const unique = Array.from(new Set(ids));
            if (unique.length !== 3) return false;
            state.shapes.push({ id: state.nextShapeId++, type: 'triangle', pts: unique, construction: '' });
            return true;
        }

        function polygonSelfIntersects(ids) {
            const pts = ids.map(findPoint);
            if (pts.some(function (p) { return !p; }) || pts.length < 4) return false;
            for (let i = 0; i < pts.length; i++) {
                const a = pts[i];
                const b = pts[(i + 1) % pts.length];
                for (let j = i + 1; j < pts.length; j++) {
                    if (j === i || (j + 1) % pts.length === i || (i + 1) % pts.length === j) continue;
                    const c = pts[j];
                    const d = pts[(j + 1) % pts.length];
                    if (segmentIntersection(a, b, c, d)) return true;
                }
            }
            return false;
        }

        function addPolygon(ids) {
            const unique = Array.from(new Set(ids));
            if (unique.length < 3 || unique.length > 8) return false;
            if (polygonSelfIntersects(unique)) return false;
            state.shapes.push({ id: state.nextShapeId++, type: 'polygon', pts: unique, construction: 'vertices' });
            return true;
        }

        function shapeIndependent(shape) {
            if (shapeHasAttachedUsed(shape)) return false;
            return shape.pts.every(function (pid) {
                const inOtherShape = state.shapes.some(function (s) {
                    return s.id !== shape.id && s.pts.indexOf(pid) >= 0;
                });
                return !inOtherShape && !pointUsedBySegment(pid);
            });
        }

        function segmentHasUsedDerived(seg) {
            const a = findPoint(seg.a);
            const b = findPoint(seg.b);
            if (!a || !b) return false;
            return state.points.some(function (p) {
                if (!p.derived || !pointUsedByShape(p.id)) return false;
                return state.segments.some(function (other) {
                    if (other.id === seg.id) return false;
                    const c = findPoint(other.a);
                    const d = findPoint(other.b);
                    const cross = segmentIntersection(a, b, c, d);
                    return !!cross && near(cross, p);
                });
            });
        }

        function segmentIndependent(seg) {
            if (segmentHasUsedDerived(seg) || segmentHasAttachedUsed(seg)) return false;
            return [seg.a, seg.b].every(function (pid) {
                const inShape = state.shapes.some(function (s) { return s.pts.indexOf(pid) >= 0; });
                const inOther = state.segments.some(function (s) {
                    return s.id !== seg.id && (s.a === pid || s.b === pid);
                });
                return !inShape && !inOther;
            });
        }

        function selectionPoints(sel) {
            if (!sel) return [];
            if (sel.type === 'shape') {
                const shape = findShape(sel.id);
                return shape ? shape.pts.map(findPoint).filter(Boolean) : [];
            }
            if (sel.type === 'segment') {
                const seg = findSegment(sel.id);
                return seg ? [findPoint(seg.a), findPoint(seg.b)].filter(Boolean) : [];
            }
            const point = findPoint(sel.id);
            return point ? [point] : [];
        }

        function selectionIsIndependent(sel) {
            if (!sel || sel.type === 'point') return false;
            if (sel.type === 'shape') {
                const shape = findShape(sel.id);
                return !!shape && shapeIndependent(shape);
            }
            const seg = findSegment(sel.id);
            return !!seg && segmentIndependent(seg);
        }

        function selectionTypeLabel(sel) {
            if (!sel) return '';
            if (sel.type === 'point') return 'точка';
            if (sel.type === 'segment') return 'отрезок';
            const shape = findShape(sel.id);
            if (!shape) return 'фигура';
            if (shape.type === 'triangle') return 'треугольник';
            if (shape.type === 'square') return 'квадрат';
            if (shape.type === 'polygon') return 'многоугольник';
            return 'прямоугольник';
        }

        function changed() {
            render();
            onChange();
        }

        function setNotice(text) {
            notice = text || '';
            render();
        }

        function clearSelection() {
            selection = null;
        }

        function cleanupPoints(candidateIds) {
            const used = new Set();
            state.shapes.forEach(function (s) { s.pts.forEach(function (id) { used.add(id); }); });
            state.segments.forEach(function (s) { used.add(s.a); used.add(s.b); });
            state.points = state.points.filter(function (p) {
                return used.has(p.id) || candidateIds.indexOf(p.id) < 0;
            });
        }

        function copyPointAt(p, dx, dy) {
            return addPoint(p.x + dx, p.y + dy, '', { labelVisible: false });
        }

        function copyOffset(points) {
            let dx = 1;
            let dy = 0;
            const inside = function (x, y) { return x >= 0 && x <= COLS && y >= 0 && y <= ROWS; };
            if (!points.every(function (p) { return inside(p.x + dx, p.y + dy); })) {
                dx = -1;
                if (!points.every(function (p) { return inside(p.x + dx, p.y + dy); })) {
                    dx = 0;
                    dy = 1;
                    if (!points.every(function (p) { return inside(p.x + dx, p.y + dy); })) {
                        dy = -1;
                        if (!points.every(function (p) { return inside(p.x + dx, p.y + dy); })) return { dx: 0, dy: 0 };
                    }
                }
            }
            return { dx: dx, dy: dy };
        }

        function copySelection() {
            if (!selection) return;
            const pts = selectionPoints(selection);
            if (!pts.length) return;
            const offset = copyOffset(pts);
            if (selection.type === 'shape') {
                const shape = findShape(selection.id);
                if (!shape) return;
                const map = new Map();
                const ids = shape.pts.map(function (pid) {
                    const p = findPoint(pid);
                    const nid = copyPointAt(p, offset.dx, offset.dy);
                    map.set(pid, nid);
                    return nid;
                });
                const copy = {
                    id: state.nextShapeId++,
                    type: shape.type,
                    pts: ids,
                    construction: shape.construction || ''
                };
                state.shapes.push(copy);
                selection = { type: 'shape', id: copy.id };
            } else if (selection.type === 'segment') {
                const seg = findSegment(selection.id);
                if (!seg) return;
                const a = findPoint(seg.a);
                const b = findPoint(seg.b);
                if (!a || !b) return;
                const na = copyPointAt(a, offset.dx, offset.dy);
                const nb = copyPointAt(b, offset.dx, offset.dy);
                const newSeg = { id: state.nextSegmentId++, a: na, b: nb };
                state.segments.push(newSeg);
                refreshDerivedPoints();
                selection = { type: 'segment', id: newSeg.id };
            } else {
                const p = findPoint(selection.id);
                if (!p) return;
                const id = copyPointAt(p, offset.dx, offset.dy);
                selection = { type: 'point', id: id };
            }
            notice = 'Копия готова — её можно перетащить.';
            changed();
        }

        function rotateSelection(direction) {
            if (!selection || selection.type === 'point') return;
            if (!selectionIsIndependent(selection)) {
                setNotice('Вершины связаны с другими объектами. Сделай копию.');
                return;
            }
            const pts = selectionPoints(selection);
            if (!pts.length) return;
            const cx = pts.reduce(function (sum, p) { return sum + p.x; }, 0) / pts.length;
            const cy = pts.reduce(function (sum, p) { return sum + p.y; }, 0) / pts.length;
            const angle = direction * Math.PI / 2;
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const next = pts.map(function (p) {
                const dx = p.x - cx;
                const dy = p.y - cy;
                return {
                    point: p,
                    x: Math.round((cx + dx * cos - dy * sin) * 1e6) / 1e6,
                    y: Math.round((cy + dx * sin + dy * cos) * 1e6) / 1e6
                };
            });
            if (next.some(function (p) { return p.x < 0 || p.x > COLS || p.y < 0 || p.y > ROWS; })) {
                setNotice('После поворота фигура не помещается в поле.');
                return;
            }
            next.forEach(function (item) {
                item.point.x = item.x;
                item.point.y = item.y;
            });
            refreshAttachments();
            if (selection.type === 'segment') refreshDerivedPoints();
            changed();
        }

        function deleteSelection() {
            if (!selection) return;
            if (selection.type === 'point') {
                const p = findPoint(selection.id);
                if (!p) return;
                if (pointUsedByAnything(p.id)) {
                    setNotice('Точка входит в фигуру или отрезок. Сначала удали их.');
                    return;
                }
                state.points = state.points.filter(function (x) { return x.id !== p.id; });
                refreshDerivedPoints();
            } else if (selection.type === 'shape') {
                const shape = findShape(selection.id);
                if (!shape) return;
                const candidates = shape.pts.slice();
                detachParent('shape', shape.id);
                state.shapes = state.shapes.filter(function (s) { return s.id !== shape.id; });
                cleanupPoints(candidates);
                refreshDerivedPoints();
            } else if (selection.type === 'segment') {
                const seg = findSegment(selection.id);
                if (!seg) return;
                if (segmentHasUsedDerived(seg)) {
                    setNotice('На этом отрезке есть точка пересечения, которая используется фигурой. Сначала убери фигуру.');
                    return;
                }
                const candidates = [seg.a, seg.b];
                detachParent('segment', seg.id);
                state.segments = state.segments.filter(function (s) { return s.id !== seg.id; });
                cleanupPoints(candidates);
                refreshDerivedPoints();
            }
            selection = null;
            notice = '';
            changed();
        }

        function startPan(evt) {
            panDrag = {
                x: evt.clientX,
                y: evt.clientY,
                left: canvasWrap.scrollLeft,
                top: canvasWrap.scrollTop
            };
            const move = function (e) {
                if (!panDrag) return;
                canvasWrap.scrollLeft = panDrag.left - (e.clientX - panDrag.x);
                canvasWrap.scrollTop = panDrag.top - (e.clientY - panDrag.y);
            };
            const up = function () {
                panDrag = null;
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerup', up);
                window.removeEventListener('pointercancel', up);
                suppressClick = true;
                setTimeout(function () { suppressClick = false; }, 50);
            };
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', up);
            evt.preventDefault();
        }

        function startMove(evt) {
            if (!selection || selection.type === 'point') return;
            if (!selectionIsIndependent(selection)) {
                setNotice('Вершины связаны с другими объектами. Сделай копию.');
                return;
            }
            const pts = selectionPoints(selection);
            if (!pts.length) return;
            drag = {
                selection: selection,
                start: eventToGrid(evt),
                points: pts.map(function (p) { return { point: p, x: p.x, y: p.y }; }),
                moved: false
            };
            const move = function (e) {
                if (!drag) return;
                const pos = eventToGrid(e);
                const dx = Math.round(pos.x - drag.start.x);
                const dy = Math.round(pos.y - drag.start.y);
                if (!dx && !dy) return;
                if (drag.points.some(function (item) {
                    const x = item.x + dx;
                    const y = item.y + dy;
                    return x < 0 || x > COLS || y < 0 || y > ROWS;
                })) return;
                drag.points.forEach(function (item) {
                    item.point.x = item.x + dx;
                    item.point.y = item.y + dy;
                });
                refreshAttachments();
                drag.moved = true;
                render();
            };
            const up = function () {
                if (!drag) return;
                const moved = drag.moved;
                const type = drag.selection.type;
                drag = null;
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerup', up);
                window.removeEventListener('pointercancel', up);
                if (moved) {
                    if (type === 'segment') refreshDerivedPoints();
                    changed();
                } else {
                    render();
                }
                suppressClick = true;
                setTimeout(function () { suppressClick = false; }, 50);
            };
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', up);
            evt.preventDefault();
        }

        function objectFromEvent(evt) {
            const target = evt.target;
            if (!target || !target.closest) return null;
            const pointEl = target.closest('[data-point-id]');
            if (pointEl) return { type: 'point', id: Number(pointEl.getAttribute('data-point-id')) };
            const shapeEl = target.closest('[data-shape-id]');
            if (shapeEl) return { type: 'shape', id: Number(shapeEl.getAttribute('data-shape-id')) };
            const segEl = target.closest('[data-segment-id]');
            if (segEl) return { type: 'segment', id: Number(segEl.getAttribute('data-segment-id')) };
            return null;
        }

        function eventToGridRaw(evt) {
            const rect = svg.getBoundingClientRect();
            const px = (evt.clientX - rect.left) * VB_W / rect.width;
            const py = (evt.clientY - rect.top) * VB_H / rect.height;
            return {
                x: clamp((px - OX) / CELL, 0, COLS),
                y: clamp((OY - py) / CELL, 0, ROWS)
            };
        }

        function eventToGrid(evt) {
            const pos = eventToGridRaw(evt);
            return {
                x: clamp(Math.round(pos.x), 0, COLS),
                y: clamp(Math.round(pos.y), 0, ROWS)
            };
        }

        function pointIdFromEvent(evt) {
            const target = evt.target;
            const el = target && target.closest ? target.closest('[data-point-id]') : null;
            return el ? Number(el.getAttribute('data-point-id')) : null;
        }

        function shapeIdFromEvent(evt) {
            const target = evt.target;
            const el = target && target.closest ? target.closest('[data-shape-id]') : null;
            return el ? Number(el.getAttribute('data-shape-id')) : null;
        }

        function segmentIdFromEvent(evt) {
            const target = evt.target;
            const el = target && target.closest ? target.closest('[data-segment-id]') : null;
            return el ? Number(el.getAttribute('data-segment-id')) : null;
        }

        function currentSquareHint() {
            return squareMode === 'side' ? SQUARE_HINTS.side : SQUARE_HINTS.diagonal;
        }

        function shapeMeta(shape) {
            const pts = shape.pts.map(findPoint).filter(Boolean);
            if (pts.length < 3) return '';
            const svgPoints = pts.map(function (p) { return svgX(p.x) + ',' + svgY(p.y); }).join(' ');
            const selected = selection && selection.type === 'shape' && selection.id === shape.id ? ' is-selected' : '';
            let html = '<polygon points="' + svgPoints + '" class="geo-shape ' +
                (shape.type === 'triangle' ? 'geo-shape-triangle' :
                    (shape.type === 'polygon' ? 'geo-shape-polygon' : 'geo-shape-rect')) + selected +
                '" data-shape-id="' + shape.id + '"></polygon>';
            if (shape.type === 'rect') {
                const xs = pts.map(function (p) { return svgX(p.x); });
                const ys = pts.map(function (p) { return svgY(p.y); });
                const minX = Math.min.apply(null, xs);
                const maxX = Math.max.apply(null, xs);
                const minY = Math.min.apply(null, ys);
                const maxY = Math.max.apply(null, ys);
                const w = (maxX - minX) / CELL;
                const h = (maxY - minY) / CELL;
                html += '<g class="geo-measures">' +
                    '<text x="' + (minX + maxX) / 2 + '" y="' + (minY - 5) + '" class="geo-measure is-side">' + esc(fmt(w) + ' см') + '</text>' +
                    '<text x="' + (minX - 6) + '" y="' + (minY + maxY) / 2 + '" class="geo-measure is-side" text-anchor="end">' + esc(fmt(h) + ' см') + '</text>' +
                    '</g>';
            }
            return html;
        }

        function renderShapes() {
            return state.shapes.map(shapeMeta).join('');
        }

        function renderSegments() {
            return state.segments.map(function (s) {
                const a = findPoint(s.a);
                const b = findPoint(s.b);
                if (!a || !b) return '';
                const selected = selection && selection.type === 'segment' && selection.id === s.id ? ' is-selected' : '';
                return '<line x1="' + svgX(a.x) + '" y1="' + svgY(a.y) + '" x2="' + svgX(b.x) + '" y2="' + svgY(b.y) + '" class="geo-segment' + selected + '" data-segment-id="' + s.id + '"></line>';
            }).join('');
        }

        function renderGrid() {
            let html = '<rect x="0" y="0" width="' + VB_W + '" height="' + VB_H + '" fill="#f8fbfe"></rect>';
            for (let i = 0; i <= COLS; i++) {
                const x = svgX(i);
                html += '<line x1="' + x + '" y1="' + svgY(ROWS) + '" x2="' + x + '" y2="' + svgY(0) + '" class="geo-grid-line"></line>';
                html += '<text x="' + x + '" y="' + (VB_H - 6) + '" class="geo-axis-label" text-anchor="middle">' + i + '</text>';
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
                const selected = (selection && selection.type === 'point' && selection.id === p.id) ||
                    pending.indexOf(p.id) >= 0 ? ' is-selected' : '';
                html += '<g class="geo-point-group' + selected + '" data-point-id="' + p.id + '">' +
                    '<circle cx="' + x + '" cy="' + y + '" r="22" class="geo-point-hit"></circle>' +
                    '<circle cx="' + x + '" cy="' + y + '" r="4" class="geo-point"></circle>';
                if (state.labelsVisible && p.label && p.labelVisible) {
                    html += '<text x="' + (x + 7) + '" y="' + (y - 7) + '" class="geo-point-label" data-point-id="' + p.id + '">' + esc(p.label) + '</text>';
                }
                html += '</g>';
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
                if (squareMode === 'side') {
                    const verts = squareSideVertices(a, previewPos);
                    if (!verts) return '<line x1="' + svgX(a.x) + '" y1="' + svgY(a.y) + '" x2="' + svgX(previewPos.x) + '" y2="' + svgY(previewPos.y) + '" class="geo-preview"></line>';
                    return '<polygon points="' + verts.map(function (p) { return svgX(p.x) + ',' + svgY(p.y); }).join(' ') + '" class="geo-preview"></polygon>';
                }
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
            if (mode === 'polygon') {
                const p = findPoint(pending[pending.length - 1]);
                if (!p) return '';
                return '<line x1="' + svgX(p.x) + '" y1="' + svgY(p.y) + '" x2="' + svgX(previewPos.x) + '" y2="' + svgY(previewPos.y) + '" class="geo-preview"></line>';
            }
            return '';
        }

        function renderSelectionPanel() {
            selectionPanel.hidden = !(mode === 'select' && selection);
            if (selectionPanel.hidden) return;
            selectionLabel.textContent = 'Выбрано: ' + selectionTypeLabel(selection);
            selectionButtons.copy.disabled = false;
            selectionButtons.delete.disabled = false;
            selectionButtons['rotate-ccw'].disabled = selection.type === 'point';
            selectionButtons['rotate-cw'].disabled = selection.type === 'point';
        }

        function renderHint() {
            if (notice) {
                hint.textContent = notice;
                return;
            }
            if (mode === 'select') {
                hint.textContent = selection
                    ? 'Можно перетащить фигуру или нажать «Сделать копию».'
                    : HINTS.select;
                return;
            }
            if (mode === 'square') {
                if (pending.length === 1) {
                    hint.textContent = squareMode === 'side'
                        ? 'Теперь нажми на соседнюю вершину.'
                        : 'Теперь нажми на второй угол диагонали.';
                } else {
                    hint.textContent = currentSquareHint();
                }
                return;
            }
            if (mode === 'polygon') {
                hint.textContent = pending.length
                    ? 'Нажимай следующие вершины. Закончить — нажми на первую точку.'
                    : HINTS.polygon;
                return;
            }
            if (pending.length === 1 && mode === 'rect') hint.textContent = 'Теперь нажми на противоположный угол.';
            else if (pending.length === 1 && mode === 'segment') hint.textContent = 'Теперь нажми на вторую точку.';
            else if (pending.length === 2 && mode === 'triangle') hint.textContent = 'Осталось выбрать третью точку.';
            else if (pending.length === 1 && mode === 'triangle') hint.textContent = 'Теперь выбери вторую точку.';
            else hint.textContent = HINTS[mode] || '';
        }

        function render() {
            root.classList.toggle('is-select', mode === 'select');
            root.classList.toggle('is-pan', panMode);
            labelsBtn.classList.toggle('is-active', state.labelsVisible);
            labelsBtn.setAttribute('aria-pressed', state.labelsVisible ? 'true' : 'false');
            Object.keys(toolButtons).forEach(function (key) {
                toolButtons[key].classList.toggle('is-active', key === mode);
                toolButtons[key].setAttribute('aria-pressed', key === mode ? 'true' : 'false');
            });
            squareModes.hidden = mode !== 'square';
            Object.keys(squareModeButtons).forEach(function (key) {
                squareModeButtons[key].classList.toggle('is-active', key === squareMode);
                squareModeButtons[key].setAttribute('aria-pressed', key === squareMode ? 'true' : 'false');
            });
            renderSelectionPanel();
            renderHint();
            const parts = [
                renderGrid(),
                '<g class="geo-shapes">' + renderShapes() + '</g>',
                '<g class="geo-segments">' + renderSegments() + '</g>',
                '<g class="geo-preview-layer">' + renderPreview() + '</g>',
                '<g class="geo-points">' + renderPoints() + '</g>'
            ];
            svg.innerHTML = parts.join('');
            if (pending.length && (mode === 'rect' || mode === 'square')) {
                const p = pending[0];
                svg.innerHTML += '<circle cx="' + svgX(p.x) + '" cy="' + svgY(p.y) + '" r="5" class="geo-pending-point"></circle>';
            }
        }

        function applyZoom(next) {
            zoom = clamp(next, 0.25, 1.5);
            svg.style.width = Math.round(VB_W * zoom) + 'px';
            svg.style.height = Math.round(VB_H * zoom) + 'px';
            zoomLabel.textContent = Math.round(zoom * 100) + '%';
        }

        function fitView() {
            const fit = Math.min(
                (canvasWrap.clientWidth - 2) / VB_W,
                (canvasWrap.clientHeight - 2) / VB_H
            );
            applyZoom(fit);
            canvasWrap.scrollLeft = 0;
            canvasWrap.scrollTop = 0;
        }

        function setMode(nextMode) {
            mode = nextMode;
            pending = [];
            previewPos = null;
            notice = '';
            panMode = false;
            drag = null;
            finishEditor(false);
            if (nextMode !== 'select') selection = null;
            render();
        }

        function setSquareMode(nextMode) {
            squareMode = nextMode;
            pending = [];
            previewPos = null;
            notice = '';
            render();
        }

        function openEditor(pointId) {
            const point = findPoint(pointId);
            if (!point) return;
            finishEditor(true);
            editorPointId = point.id;
            const scaleX = svg.clientWidth / VB_W;
            const scaleY = svg.clientHeight / VB_H;
            labelEditor.style.left = (svgX(point.x) * scaleX) + 'px';
            labelEditor.style.top = (svgY(point.y) * scaleY) + 'px';
            labelEditor.value = point.label;
            labelEditor.hidden = false;
            labelEditor.focus();
            labelEditor.select();
        }

        function finishEditor(commit) {
            if (!editorPointId) return;
            const id = editorPointId;
            editorPointId = null;
            const point = findPoint(id);
            const value = labelEditor.value.trim().slice(0, 4);
            labelEditor.hidden = true;
            if (!commit || !point) {
                render();
                return;
            }
            if (value && state.points.some(function (p) { return p.id !== id && p.label === value; })) {
                notice = 'Такая буква уже есть — выбери другую.';
                render();
                return;
            }
            point.label = value;
            point.labelVisible = !!value;
            changed();
        }

        function clearAll() {
            if (!state.points.length && !state.shapes.length && !state.segments.length) return;
            if (!window.confirm('Очистить все построения?')) return;
            state.points = [];
            state.shapes = [];
            state.segments = [];
            state.nextPointId = 1;
            state.nextSegmentId = 1;
            state.nextShapeId = 1;
            selection = null;
            pending = [];
            editorPointId = null;
            labelEditor.hidden = true;
            notice = '';
            changed();
        }

        TOOL_DEFS.forEach(function (def) {
            toolButtons[def[0]].addEventListener('click', function () { setMode(def[0]); });
        });
        clearBtn.addEventListener('click', clearAll);
        Object.keys(squareModeButtons).forEach(function (key) {
            squareModeButtons[key].addEventListener('click', function () { setSquareMode(key); });
        });
        Object.keys(selectionButtons).forEach(function (key) {
            selectionButtons[key].addEventListener('click', function () {
                if (key === 'copy') copySelection();
                else if (key === 'rotate-ccw') rotateSelection(-1);
                else if (key === 'rotate-cw') rotateSelection(1);
                else if (key === 'delete') deleteSelection();
            });
        });
        zoomOutBtn.addEventListener('click', function () { applyZoom(zoom / 1.15); });
        zoomInBtn.addEventListener('click', function () { applyZoom(zoom * 1.15); });
        fitBtn.addEventListener('click', fitView);
        panBtn.addEventListener('click', function () {
            panMode = !panMode;
            panBtn.classList.toggle('is-active', panMode);
            panBtn.setAttribute('aria-pressed', panMode ? 'true' : 'false');
            notice = panMode ? 'Тяни поле, чтобы двигать его. Рисование выключено.' : '';
            render();
        });
        labelsBtn.addEventListener('click', function () {
            state.labelsVisible = !state.labelsVisible;
            labelsBtn.classList.toggle('is-active', state.labelsVisible);
            labelsBtn.setAttribute('aria-pressed', state.labelsVisible ? 'true' : 'false');
            changed();
        });

        svg.addEventListener('click', function (evt) {
            if (suppressClick || panMode) return;
            if (mode === 'select') {
                selection = objectFromEvent(evt);
                notice = '';
                render();
                return;
            }
            notice = '';
            const pointId = pointIdFromEvent(evt);
            if (mode === 'label') {
                if (pointId) openEditor(pointId);
                return;
            }
            if (mode === 'point') {
                const raw = eventToGridRaw(evt);
                const attachment = nearestAttachment(raw);
                if (attachment) {
                    if (state.points.some(function (p) {
                        return Math.hypot(p.x - attachment.x, p.y - attachment.y) < 0.15;
                    })) {
                        notice = 'Здесь уже есть точка.';
                        render();
                        return;
                    }
                    const id = addPoint(attachment.x, attachment.y);
                    const point = findPoint(id);
                    point.attach = {
                        kind: attachment.kind,
                        id: attachment.id,
                        edge: attachment.edge,
                        t: attachment.t
                    };
                    notice = attachment.t === 0.5 ? 'Точка на середине.' : 'Точка привязана к стороне.';
                    changed();
                    return;
                }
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
                let made = false;
                if (mode === 'rect') made = addRect(first, pos);
                else if (squareMode === 'side') made = addSquareSide(first, pos);
                else made = addSquareDiag(first, pos);
                if (made) {
                    pending = [];
                    changed();
                } else {
                    notice = mode === 'square' && squareMode === 'side'
                        ? 'Квадрат не помещается в поле. Выбери другую сторону.'
                        : 'Нужны две разные вершины.';
                    render();
                }
                return;
            }
            if (!pointId) {
                notice = 'Сначала нажми на точку.';
                render();
                return;
            }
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
                return;
            }
            if (mode === 'polygon') {
                if (!pending.length) {
                    pending = [pointId];
                    render();
                    return;
                }
                if (pending[0] === pointId && pending.length >= 3) {
                    if (addPolygon(pending.slice())) {
                        pending = [];
                        changed();
                    } else {
                        notice = 'Стороны многоугольника не должны пересекаться.';
                        render();
                    }
                    return;
                }
                if (pending[0] === pointId) {
                    notice = 'Для многоугольника нужно ещё ' + (3 - pending.length) + ' вершин.';
                    render();
                    return;
                }
                if (pending.indexOf(pointId) >= 0) {
                    notice = 'Эта вершина уже выбрана.';
                    render();
                    return;
                }
                if (pending.length >= 8) {
                    notice = 'В многоугольнике не больше 8 вершин.';
                    render();
                    return;
                }
                pending.push(pointId);
                render();
            }
        });

        svg.addEventListener('pointerdown', function (evt) {
            if (panMode) {
                startPan(evt);
                return;
            }
            if (mode !== 'select' || !selection) return;
            const target = evt.target;
            if (!target || !target.closest) return;
            const selectedShapeId = selection.type === 'shape' ? shapeIdFromEvent(evt) : null;
            const selectedSegmentId = selection.type === 'segment' ? segmentIdFromEvent(evt) : null;
            if ((selection.type === 'shape' && selectedShapeId === selection.id) ||
                (selection.type === 'segment' && selectedSegmentId === selection.id)) {
                startMove(evt);
            }
        });

        svg.addEventListener('pointermove', function (evt) {
            if (drag || panDrag || panMode) return;
            if (!pending.length || mode === 'point' || mode === 'label' || mode === 'select') return;
            const pid = (mode === 'segment' || mode === 'triangle' || mode === 'polygon') ? pointIdFromEvent(evt) : null;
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

        // Внутренние действия не перетаскивают элемент доски; для этого есть ручка .geo-drag.
        root.addEventListener('mousedown', function (evt) {
            if (!evt.target.closest('.geo-drag')) evt.stopPropagation();
        });
        root.addEventListener('touchstart', function (evt) {
            if (!evt.target.closest('.geo-drag')) evt.stopPropagation();
        }, { passive: false });

        applyZoom(1);
        render();
        canvasWrap.scrollLeft = 0;
        canvasWrap.scrollTop = canvasWrap.scrollHeight;

        return {
            getData: function () {
                return {
                    v: 2,
                    labelsVisible: state.labelsVisible,
                    points: state.points.map(function (p) {
                        return {
                            id: p.id, x: p.x, y: p.y, label: p.label, labelVisible: p.labelVisible,
                            derived: p.derived,
                            attach: p.attach ? { kind: p.attach.kind, id: p.attach.id, edge: p.attach.edge, t: p.attach.t } : null
                        };
                    }),
                    shapes: state.shapes.map(function (s) {
                        return { id: s.id, type: s.type, pts: s.pts.slice(), construction: s.construction || '' };
                    }),
                    segments: state.segments.map(function (s) { return { id: s.id, a: s.a, b: s.b }; })
                };
            }
        };
    }

    return { build: build };
})();
