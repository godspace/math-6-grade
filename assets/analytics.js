// Файл: assets/analytics.js

// --- Яндекс Метрика ---
(function(m,e,t,r,i,k,a){
    m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
    m[i].l=1*new Date();
    for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
    k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
})(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=106746549', 'ym');

ym(106746549, 'init', {
    ssr: true,
    webvisor: true,
    clickmap: true,
    ecommerce: "dataLayer",
    referrer: document.referrer,
    url: location.href,
    accurateTrackBounce: true,
    trackLinks: true
});

// --- Прогресс миссий (локально, без бэкенда, §23 плана) ---
// Один ключ на весь сайт: mg6.progress.v1 → { v, updated, m: { id: { s, w, l, d } } }
window.MissionStore = {
    KEY: 'mg6.progress.v1',
    _mem: null, // запасное хранилище, если localStorage недоступен (приватный режим)

    read() {
        let state = null;
        try {
            const raw = localStorage.getItem(this.KEY);
            state = raw ? JSON.parse(raw) : null;
        } catch (err) {
            console.warn('[MissionStore] чтение прогресса недоступно:', err && err.message);
        }
        if (!state || state.v !== 1 || typeof state.m !== 'object' || !state.m) {
            state = this._mem || { v: 1, m: {} };
        }
        this._mem = state;
        return state;
    },

    write(state) {
        if (!state || state.v !== 1 || typeof state.m !== 'object' || !state.m) return;
        state.updated = Date.now();
        this._mem = state;
        try {
            localStorage.setItem(this.KEY, JSON.stringify(state));
        } catch (err) {
            console.warn('[MissionStore] сохранение прогресса недоступно:', err && err.message);
        }
    },

    record(goal, params) {
        const trainer = params && params.trainer;
        if (!trainer || typeof trainer !== 'string') return null;
        const state = this.read();
        const now = Date.now();
        const entry = state.m[trainer] || {};
        if (goal === 'trainer_started') {
            if (!entry.s) entry.s = now;
        } else if (goal === 'task_solved' || goal === 'reward_shown') {
            entry.w = (entry.w || 0) + 1;
            entry.l = now;
        } else if (goal === 'course_finished') {
            if (!entry.d) entry.d = now;
            entry.l = now;
        } else {
            return entry; // неизвестное событие — состояние не меняем
        }
        state.m[trainer] = entry;
        this.write(state);
        return entry;
    },

    get(id) {
        return this.read().m[id] || null;
    },

    reset() {
        this._mem = { v: 1, m: {} };
        try {
            localStorage.removeItem(this.KEY);
        } catch (err) {
            console.warn('[MissionStore] сброс прогресса недоступен:', err && err.message);
        }
    }
};

// --- Метрика: конверсии тренажёров (SEO_PLAN.md §12.3) ---
// Пока цели в счётчике нет, reachGoal просто игнорируется, а params работает сразу:
// в отчётах это измерение «Параметры визитов» (mg6Goal / mg6Trainer).
const METRIKA_COUNTER_ID = 106746549;

function sendGoalToMetrica(goal, params) {
    if (typeof window.ym !== 'function') return;
    const data = { mg6Goal: String(goal) };
    if (params && typeof params.trainer === 'string' && params.trainer) {
        data.mg6Trainer = params.trainer;
    }
    try {
        window.ym(METRIKA_COUNTER_ID, 'params', data);
        window.ym(METRIKA_COUNTER_ID, 'reachGoal', goal);
    } catch (err) {
        console.warn('[trackGoal] отправка в Метрику не удалась:', err && err.message);
    }
}

// Единая точка записи событий прогресса: страницы зовут window.trackGoal(...)
let trainerStartedSent = false;
window.trackGoal = function (goal, params) {
    if (goal === 'trainer_started') {
        if (trainerStartedSent) return;
        trainerStartedSent = true;
    }
    if (window.MissionStore) window.MissionStore.record(goal, params || {});
    sendGoalToMetrica(goal, params || {});
};

// --- Глобальная система наград и лутбоксов (Adv.Cake) ---
window.RewardSystem = {
    // Базовая ссылка (склеена с лендингом и токеном, ждёт только параметр sub1)
    basePartnerLink: "https://go.avred.online/e7e83cba257a28c0?erid=2VfnxyV46NP&m=1&dl=https://foxford.ru/free-lessons-group",
    
    // Юридический текст с актуальным erid из твоей ссылки
    legalText: "Реклама. ООО ФОКСФОРД, ИНН 7726464100, erid: 2VfnxyV46NP",
    
    errorsCount: 0,
    pendingAd: null,

    init() {
        this.injectStyles();
        this.injectHTML();
    },

    injectStyles() {
        const style = document.createElement('style');
        style.innerHTML = `
            /* Партнёрская награда в стиле лаборатории Ключа */
            .lootbox-overlay {
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(2, 11, 18, 0.86); backdrop-filter: blur(9px);
                display: flex; justify-content: center; align-items: center;
                padding: 16px; box-sizing: border-box;
                z-index: 10002; opacity: 0; pointer-events: none;
                transition: opacity 0.35s ease; font-family: 'Segoe UI', Arial, sans-serif;
            }
            .lootbox-overlay.active { opacity: 1; pointer-events: all; }

            .lootbox-modal {
                position: relative; overflow: hidden;
                width: min(480px, 100%); max-height: calc(100vh - 32px); overflow-y: auto;
                padding: 24px 26px 20px; box-sizing: border-box; text-align: left;
                background:
                    radial-gradient(circle at 85% 0%, rgba(142, 233, 242, 0.13), transparent 38%),
                    linear-gradient(158deg, #0a2c3d, #051a25 80%);
                border: 1px solid rgba(142, 233, 242, 0.28); border-radius: 22px;
                box-shadow: 0 30px 90px rgba(0, 0, 0, 0.64), inset 0 1px 0 rgba(255, 255, 255, 0.06);
                transform: translateY(18px) scale(0.97); opacity: 0;
                transition: transform 0.3s ease, opacity 0.3s ease;
            }
            .lootbox-overlay.active .lootbox-modal { transform: translateY(0) scale(1); opacity: 1; }

            .lootbox-topline { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 20px; }
            .lootbox-eyebrow { color: #8ee9f2; font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; }
            .lootbox-brand { color: #f5a623; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; }

            .lootbox-icon-wrapper { width: 82px; height: 82px; margin: 2px 0 18px; display: flex; align-items: center; justify-content: center; }
            .lootbox-badge {
                display: flex; flex-direction: column; align-items: center; justify-content: center;
                width: 74px; height: 74px; box-sizing: border-box;
                border: 1px solid rgba(245, 166, 35, 0.62); border-radius: 50%;
                background: radial-gradient(circle at 50% 35%, rgba(245, 166, 35, 0.2), rgba(5, 26, 37, 0.85) 68%);
                box-shadow: 0 0 0 5px rgba(245, 166, 35, 0.05), 0 0 28px rgba(245, 166, 35, 0.14);
            }
            .lootbox-badge-num { color: #ffc46b; font-size: 29px; line-height: 1; font-weight: 800; }
            .lootbox-badge-label { margin-top: 3px; color: #d7edf3; font-size: 8px; line-height: 1.1; letter-spacing: 0.07em; text-transform: uppercase; }

            .lootbox-title { color: #ffffff; font-size: 27px; line-height: 1.15; font-weight: 800; letter-spacing: -0.02em; margin-bottom: 10px; }
            .lootbox-text { color: #b6d9e4; font-size: 14px; line-height: 1.55; margin-bottom: 20px; }
            .lootbox-btn {
                display: block; width: 100%; box-sizing: border-box; text-align: center;
                background: linear-gradient(120deg, #8ee9f2, #65d5e3); color: #062331;
                text-decoration: none; padding: 12px 18px; border-radius: 999px;
                font-size: 13px; font-weight: 800; letter-spacing: 0.01em;
                box-shadow: 0 8px 22px rgba(101, 213, 227, 0.2); transition: transform 0.18s ease, filter 0.18s ease;
            }
            .lootbox-btn:hover { transform: translateY(-1px); filter: brightness(1.08); }
            .lootbox-close {
                display: block; width: 100%; margin: 12px 0 0; padding: 2px;
                background: transparent; border: 0; color: #9fc3ce; font-family: inherit;
                font-size: 11px; line-height: 1.4; text-decoration: underline; cursor: pointer;
            }
            .lootbox-close:hover { color: #eaf9ff; }
            .lootbox-legal { color: #6f96a3; font-size: 9px; line-height: 1.45; margin-top: 16px; }

            /* Мягкая подсказка после ошибок */
            .soft-lifeline {
                display: none; position: fixed; bottom: 20px; right: 20px;
                width: min(360px, calc(100vw - 32px)); max-width: calc(100vw - 32px); box-sizing: border-box;
                background: linear-gradient(158deg, rgba(10, 44, 61, 0.98), rgba(5, 26, 37, 0.98));
                border: 1px solid rgba(142, 233, 242, 0.24); border-left: 3px solid #f5a623;
                border-radius: 16px; padding: 14px 16px 12px;
                box-shadow: 0 18px 45px rgba(0, 0, 0, 0.52);
                z-index: 10001; font-family: 'Segoe UI', Arial, sans-serif;
                animation: lifelineIn 0.35s ease forwards;
            }
            @keyframes lifelineIn { from { transform: translateY(10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
            .soft-lifeline .title { color: #ffffff; font-weight: 700; font-size: 14px; line-height: 1.3; margin-bottom: 5px; padding-right: 22px; }
            .soft-lifeline .text { color: #b6d9e4; font-size: 12px; line-height: 1.45; margin-bottom: 11px; }
            .soft-lifeline a {
                display: inline-block; color: #8ee9f2; text-decoration: none; font-size: 11px; font-weight: 700;
                border: 1px solid rgba(142, 233, 242, 0.28); padding: 7px 12px; border-radius: 999px; transition: 0.18s ease;
            }
            .soft-lifeline a:hover { background: rgba(142, 233, 242, 0.12); }
            .soft-lifeline .close {
                position: absolute; top: 7px; right: 9px; width: 26px; height: 26px; padding: 0;
                background: none; border: none; color: #9fc3ce; font-size: 19px; line-height: 1; cursor: pointer;
            }
            .soft-lifeline .close:hover { color: #ffffff; }
            .soft-lifeline .lifeline-legal { color: #6f96a3; font-size: 8px; line-height: 1.35; margin-top: 7px; }

            /* Ключ уступает место рекламной награде, чтобы не перекрывать её */
            body.kl-ad-open [data-klyuch-root] { display: none !important; }

            @media (max-width: 520px) {
                .lootbox-modal { padding: 22px 20px 18px; border-radius: 18px; }
                .lootbox-title { font-size: 23px; }
                .lootbox-text { font-size: 13px; }
                .lootbox-topline { margin-bottom: 16px; }
                .lootbox-icon-wrapper { width: 70px; height: 70px; margin-bottom: 14px; }
                .lootbox-badge { width: 64px; height: 64px; }
                .lootbox-badge-num { font-size: 25px; }
            }
        `;
        document.head.appendChild(style);
    },

    injectHTML() {
        // Окно награды
        const overlay = document.createElement('div');
        overlay.className = 'lootbox-overlay';
        overlay.id = 'global-lootbox';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-labelledby', 'lootbox-title');
        overlay.innerHTML = `
            <div class="lootbox-modal">
                <div class="lootbox-topline">
                    <span class="lootbox-eyebrow">Бонус партнёра</span>
                    <span class="lootbox-brand">Фоксфорд</span>
                </div>
                <div class="lootbox-icon-wrapper" aria-hidden="true">
                    <div class="lootbox-badge"><span class="lootbox-badge-num">2</span><span class="lootbox-badge-label">занятия</span></div>
                </div>
                <div class="lootbox-title" id="lootbox-title">Уровень пройден</div>
                <div class="lootbox-text" id="lootbox-message">
                    Отличная работа! Тебе открыт бонус: 2 бесплатных занятия с преподавателями Фоксфорда.
                </div>
                <a href="#" target="_blank" class="lootbox-btn" id="lootbox-action-btn" rel="noopener">Забрать бонус</a>
                <button type="button" class="lootbox-close" onclick="window.RewardSystem.closeWin()">Продолжить тренировку</button>
                <div class="lootbox-legal">${this.legalText}</div>
            </div>
        `;
        document.body.appendChild(overlay);

        // Мягкая подсказка для ошибающихся
        const lifeline = document.createElement('div');
        lifeline.className = 'soft-lifeline';
        lifeline.id = 'global-lifeline';
        lifeline.setAttribute('role', 'complementary');
        lifeline.setAttribute('aria-label', 'Помощь с заданием');
        lifeline.innerHTML = `
            <button type="button" class="close" aria-label="Закрыть подсказку" onclick="window.RewardSystem.closeLifeline()">×</button>
            <div class="title">Нужна помощь?</div>
            <div class="text">Если задача не поддаётся, её можно разобрать с преподавателем. 2 бесплатных занятия от Фоксфорда.</div>
            <a href="#" target="_blank" id="lifeline-action-btn" rel="noopener">Забрать 2 занятия</a>
            <div class="lifeline-legal">${this.legalText}</div>
        `;
        document.body.appendChild(lifeline);
    },

    syncAdUi() {
        const overlay = document.getElementById('global-lootbox');
        const lifeline = document.getElementById('global-lifeline');
        const open = !!(overlay && overlay.classList.contains('active')) ||
            !!(lifeline && lifeline.style.display && lifeline.style.display !== 'none');
        document.body.classList.toggle('kl-ad-open', open);
    },

    showWin(customMessage, subId = 'general', opts) {
        // Прогресс миссий: победа = reward_shown, финальный экран = course_finished (§23.4)
        if (window.trackGoal) {
            window.trackGoal('reward_shown', { trainer: subId });
            if (opts && opts.final) window.trackGoal('course_finished', { trainer: subId });
        }
        if (opts && opts.ad === false) return;

        // Поздравление Ключа важнее партнёрского окна: если зона закрыта,
        // сначала показываем новый модуль/слепок, а рекламу откладываем до закрытия.
        if (window.Klyuch && typeof window.Klyuch.hasPendingCelebration === 'function' && window.Klyuch.hasPendingCelebration()) {
            this.pendingAd = { customMessage, subId };
            return;
        }

        this.showAd(customMessage, subId);
    },

    showAd(customMessage, subId = 'general') {
        if (customMessage) {
            document.getElementById('lootbox-message').innerHTML = customMessage + "<br><br>Тебе открыт бонус: 2 бесплатных занятия с преподавателями Фоксфорда.";
        }

        // Формируем финальную динамическую ссылку с передачей ID тренажёра
        const finalLink = `${this.basePartnerLink}&sub1=${subId}`;
        document.getElementById('lootbox-action-btn').href = finalLink;

        document.getElementById('global-lootbox').classList.add('active');
        this.syncAdUi();
    },

    flushPendingAd() {
        if (!this.pendingAd) return;
        const pending = this.pendingAd;
        this.pendingAd = null;
        if (window.Klyuch && typeof window.Klyuch.hasPendingCelebration === 'function' && window.Klyuch.hasPendingCelebration()) {
            this.pendingAd = pending;
            return;
        }
        this.showAd(pending.customMessage, pending.subId);
    },

    closeWin() {
        document.getElementById('global-lootbox').classList.remove('active');
        this.syncAdUi();
    },

    registerError(subId = 'general') {
        this.errorsCount++;
        if (this.errorsCount >= 3) {
            const finalLink = `${this.basePartnerLink}&sub1=${subId}_error_help`;
            document.getElementById('lifeline-action-btn').href = finalLink;
            document.getElementById('global-lifeline').style.display = 'block';
            this.syncAdUi();
        }
    },

    closeLifeline() {
        const lifeline = document.getElementById('global-lifeline');
        if (lifeline) lifeline.style.display = 'none';
        this.syncAdUi();
    },

    resetErrors() {
        this.errorsCount = 0;
        const lifeline = document.getElementById('global-lifeline');
        if (lifeline) lifeline.style.display = 'none';
        this.syncAdUi();
    }
};

// --- Стили для плавного смещения и исчезновения элементов ---
const style = document.createElement('style');
style.innerHTML = `
    #google_translate_element { display: none !important; }
    body { position: relative !important; transition: top 0.3s ease !important; }
    .floating-ui-element { transition: transform 0.3s ease, opacity 0.4s ease; transform: translateY(0px); opacity: 1; }
    body.goog-banner-active .floating-ui-element { transform: translateY(var(--banner-offset, 40px)); }
`;
document.head.appendChild(style);

window.googleTranslateElementInit = function() {
    new google.translate.TranslateElement({ pageLanguage: 'ru', autoDisplay: false }, 'google_translate_element');
};

document.addEventListener("DOMContentLoaded", function() {
    // Инициализация системы наград
    window.RewardSystem.init();

    const isTrainerPage = window.location.pathname.includes('/trainers/');
    const trainerPath = window.location.pathname;
    const isMobile = window.innerWidth <= 600;

    // Первый осмысленный жест на странице тренажёра = старт.
    // Раньше trainer_started размечивался только в opening.html; из-за этого
    // воронка «старт → решение → завершение» была неполной.
    if (isTrainerPage && !/math_board\.html|teacher\.html|\/vpr\//.test(trainerPath)) {
        const trainerSlug = trainerPath.split('/').pop().replace(/\.html$/, '') || 'trainer';
        const ignoredUi = '#accept-cookie-btn, .floating-ui-element, #global-lifeline, #global-lootbox, .see-also, .seo-links';
        const markTrainerStarted = (event) => {
            if (event && event.target && event.target.closest && event.target.closest(ignoredUi)) return;
            window.trackGoal('trainer_started', { trainer: trainerSlug });
            ['pointerdown', 'keydown', 'touchstart'].forEach((eventName) => {
                document.removeEventListener(eventName, markTrainerStarted);
            });
        };
        ['pointerdown', 'keydown', 'touchstart'].forEach((eventName) => {
            document.addEventListener(eventName, markTrainerStarted, { passive: true });
        });
    }
    
    // 1. Google Translate
    const hiddenTranslateDiv = document.createElement('div');
    hiddenTranslateDiv.id = 'google_translate_element';
    document.body.appendChild(hiddenTranslateDiv);

    const gtScript = document.createElement('script');
    gtScript.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    document.body.appendChild(gtScript);

    // 2. Языковая панель
    const langPanel = document.createElement('div');
    langPanel.className = 'floating-ui-element';
    langPanel.style.cssText = 'position:fixed; top:15px; right:15px; z-index:9999; display:flex; gap:8px; background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(5px); padding: 8px 12px; border-radius: 30px; box-shadow: 0 4px 10px rgba(0,0,0,0.15); border: 1px solid rgba(238, 238, 238, 0.5); font-family: "Segoe UI", sans-serif; align-items: center;';
    
    const languages = [ { code: 'en', text: 'EN' }, { code: 'es', text: 'ES' }, { code: 'zh-CN', text: 'ZH' } ];
    languages.forEach(lang => {
        const btn = document.createElement('button');
        btn.innerText = lang.text;
        btn.style.cssText = 'background: transparent; border: none; cursor: pointer; font-weight: bold; color: #333; font-size: 14px; padding: 4px 8px; border-radius: 15px; transition: 0.2s;';
        btn.onmouseenter = () => btn.style.backgroundColor = 'rgba(0,0,0,0.1)';
        btn.onmouseleave = () => btn.style.backgroundColor = 'transparent';
        btn.onclick = () => {
            const selectField = document.querySelector(".goog-te-combo");
            if (selectField) { selectField.value = lang.code; selectField.dispatchEvent(new Event('change')); }
        };
        langPanel.appendChild(btn);
    });
    document.body.appendChild(langPanel);

    // 3. Отслеживание Google Translate
    const observer = new MutationObserver(() => {
        const bodyTop = parseInt(document.body.style.top, 10);
        if (bodyTop && bodyTop > 0) {
            document.body.classList.add('goog-banner-active');
            document.documentElement.style.setProperty('--banner-offset', bodyTop + 'px');
        } else {
            document.body.classList.remove('goog-banner-active');
        }
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ['style'] });

    // 4. Кнопка Меню
    let homeBtn = null;
    if (isTrainerPage) {
        homeBtn = document.createElement('a');
        homeBtn.className = 'floating-ui-element';
        homeBtn.innerHTML = isMobile ? "🏠" : "🏠 Меню";
        homeBtn.href = "/math-6-grade/"; 
        Object.assign(homeBtn.style, {
            position: 'fixed', top: '15px', left: '15px', padding: isMobile ? '0' : '10px 15px',
            width: isMobile ? '45px' : 'auto', height: isMobile ? '45px' : 'auto',
            backgroundColor: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(5px)', color: '#333',
            textDecoration: 'none', borderRadius: '30px', boxShadow: '0 4px 10px rgba(0,0,0,0.15)',
            fontFamily: 'Segoe UI, sans-serif', fontWeight: 'bold', fontSize: isMobile ? '20px' : '14px',
            zIndex: '9999', border: '1px solid rgba(238, 238, 238, 0.5)', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'
        });
        document.body.appendChild(homeBtn);
    }

    // 5. Умное скрытие
    let fadeTimeout;
    function showElements() {
        if (window.scrollY < 50) {
            if (homeBtn) { homeBtn.style.opacity = '1'; homeBtn.style.pointerEvents = 'auto'; }
            langPanel.style.opacity = '1'; langPanel.style.pointerEvents = 'auto';
            clearTimeout(fadeTimeout);
            fadeTimeout = setTimeout(() => {
                if (homeBtn) homeBtn.style.opacity = '0.12';
                langPanel.style.opacity = '0.12';
            }, 1000);
        }
    }
    function hideElements() {
        if (window.scrollY >= 50) {
            clearTimeout(fadeTimeout);
            if (homeBtn) { homeBtn.style.opacity = '0'; homeBtn.style.pointerEvents = 'none'; }
            langPanel.style.opacity = '0'; langPanel.style.pointerEvents = 'none';
        }
    }

    if (homeBtn) {
        homeBtn.onmouseenter = () => { if (window.scrollY < 50) { clearTimeout(fadeTimeout); homeBtn.style.opacity = '1'; homeBtn.style.backgroundColor = '#ffffff'; langPanel.style.opacity = '1'; } };
        homeBtn.onmouseleave = () => { homeBtn.style.backgroundColor = 'rgba(255, 255, 255, 0.85)'; showElements(); };
    }
    langPanel.onmouseenter = () => { if (window.scrollY < 50) { clearTimeout(fadeTimeout); langPanel.style.opacity = '1'; if (homeBtn) homeBtn.style.opacity = '1'; } };
    langPanel.onmouseleave = () => { showElements(); };

    window.addEventListener('scroll', () => { if (window.scrollY >= 50) hideElements(); else showElements(); }, { passive: true });
    window.addEventListener('mousemove', showElements, { passive: true });
    window.addEventListener('touchstart', showElements, { passive: true });
    window.addEventListener('touchend', showElements, { passive: true });
    showElements();

    // 6. Cookie-баннер
    if (!localStorage.getItem('cookieConsentAccepted')) {
        const cookieBanner = document.createElement('div');
        cookieBanner.style.cssText = 'position:fixed; bottom:0; left:0; width:100%; background:rgba(30, 30, 30, 0.95); color:#fff; padding:15px 20px; box-sizing:border-box; z-index:10000; display:flex; justify-content:space-between; align-items:center; font-family:"Segoe UI", sans-serif; font-size:14px; backdrop-filter:blur(5px); flex-wrap:wrap; gap:10px; transition: opacity 0.3s ease;';
        cookieBanner.innerHTML = `
            <div style="flex: 1; min-width: 250px;">Мы используем файлы cookie (в том числе Яндекс.Метрику) для анализа статистики и улучшения работы тренажёров. Продолжая использовать сайт, вы соглашаетесь с нашей <a href="/math-6-grade/privacy.html" style="color:#4DA8DA; text-decoration:underline;">Политикой конфиденциальности</a>.</div>
            <button id="accept-cookie-btn" style="background:#4DA8DA; color:#fff; border:none; padding:8px 20px; border-radius:20px; cursor:pointer; font-weight:bold; transition:0.2s;">Понятно</button>
        `;
        document.body.appendChild(cookieBanner);
        document.getElementById('accept-cookie-btn').onclick = function() {
            localStorage.setItem('cookieConsentAccepted', 'true');
            cookieBanner.style.opacity = '0';
            setTimeout(() => cookieBanner.remove(), 300);
        };
    }
});