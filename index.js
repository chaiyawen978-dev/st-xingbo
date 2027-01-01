// 星博 · 微博×爱豆（界面在 app.html，用 iframe 打开，样式不受酒馆主题影响）
(function () {
'use strict';
const VER = '1.6.0';
const BASE = (() => {
    const t = [...document.querySelectorAll('script[src*="st-xingbo"],link[href*="st-xingbo"]')].map(x => x.src || x.href)[0] || (document.currentScript && document.currentScript.src);
    return t ? t.replace(/[^/]*(\?.*)?$/, '') : '/scripts/extensions/third-party/st-xingbo/';
})();
const WRAP_CSS = 'position:fixed;inset:0;z-index:2147483000;background:var(--SmartThemeBlurTintColor,#111);display:none;height:100dvh';
const FRAME_CSS = 'border:0;width:100%;height:100%;display:block;background:transparent';
let wrap = null, frame = null, armed = false, ball = null, timer = 0, seenDone = 0;
const isOpen = () => wrap && wrap.style.display !== 'none';

function mount() {
    if (wrap) return;
    wrap = document.createElement('div');
    wrap.id = 'xingbo-st';
    wrap.style.cssText = WRAP_CSS;
    frame = document.createElement('iframe');
    frame.src = BASE + 'app.html?v=' + VER;
    frame.style.cssText = FRAME_CSS;
    frame.setAttribute('allow', 'clipboard-write');
    wrap.appendChild(frame);
    ['click', 'mousedown', 'touchstart', 'pointerdown', 'keydown', 'wheel'].forEach(t => wrap.addEventListener(t, e => e.stopPropagation()));
    document.body.appendChild(wrap);
}
function fw() { try { return frame && frame.contentWindow && frame.contentWindow.XB; } catch (e) { return null; } }
function open(tab) {
    mount();
    unMini(); mode = 'full';
    const f0 = fw(); seenDone = f0 ? f0.state().done : 0;
    wrap.style.display = 'block';
    document.documentElement.style.overflow = 'hidden';
    const go = () => { const f = fw(); if (f) f.open(tab); };
    if (fw()) go(); else frame.addEventListener('load', () => setTimeout(go, 50), { once: true });
    if (!armed) { try { history.pushState({ xingbo: 1 }, ''); armed = true; } catch (e) { /* */ } }
}
function hideApp() {
    if (!wrap) return;
    wrap.style.display = 'none'; mode = 'off';
    document.documentElement.style.overflow = '';
    if (armed) { armed = false; try { if (history.state && history.state.xingbo) history.back(); } catch (e) { /* */ } }
}
function close() { unMini(); hideApp(); mode = 'off'; }

/* ---------- 小窗（照捡手机）：整个星博缩成一个浮着的小卡片，后面酒馆照常聊
   点上面的小条 → 回全屏；拖小条 → 移动；拖右下角 / 两指捏合 → 调大小；在小窗上长按约半秒 → 关掉 ---------- */
let mode = 'off'; // off | full | mini
let grip = null, rsz = null;
const MS = (() => { let m = null; try { m = JSON.parse(localStorage.getItem('xingbo-mini') || 'null'); } catch (e) { /* */ } return Object.assign({ w: 250, h: 470, x: -1, y: -1 }, m || {}); })();
const saveMS = () => { try { localStorage.setItem('xingbo-mini', JSON.stringify(MS)); } catch (e) { /* */ } };
function miniCSS() {
    if (document.getElementById('xingbo-mini-css')) return;
    const st = document.createElement('style'); st.id = 'xingbo-mini-css';
    st.textContent = `
#xingbo-st.mini{overflow:hidden;border-radius:22px;box-shadow:0 10px 36px rgba(0,0,0,.22),0 0 0 1px rgba(0,0,0,.06);touch-action:pan-y}
#xingbo-st.mini iframe{position:absolute;left:0;top:0;transform-origin:0 0}
#xingbo-grip{position:fixed;z-index:2147483001;width:60px;height:20px;display:none;align-items:center;justify-content:center;gap:3px;border-radius:10px;
background:rgba(255,255,255,.95);box-shadow:0 4px 14px rgba(0,0,0,.14);cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
#xingbo-grip i{width:4px;height:4px;border-radius:50%;background:rgba(0,0,0,.32)}
#xingbo-grip.run i{animation:xingboDot 1.2s infinite}#xingbo-grip.run i:nth-child(2){animation-delay:.2s}#xingbo-grip.run i:nth-child(3){animation-delay:.4s}
#xingbo-grip.done i{background:var(--SmartThemeQuoteColor,#e18a24)}
@keyframes xingboDot{0%,100%{opacity:.25}50%{opacity:1}}
#xingbo-rs{position:fixed;z-index:2147483001;width:26px;height:26px;display:none;cursor:nwse-resize;touch-action:none}`;
    document.head.appendChild(st);
}
function buildMini() {
    miniCSS();
    if (grip) return;
    grip = document.createElement('div'); grip.id = 'xingbo-grip'; grip.title = '点一下全屏，拖动移位置，长按关掉';
    grip.innerHTML = '<i></i><i></i><i></i>';
    rsz = document.createElement('div'); rsz.id = 'xingbo-rs';
    document.body.appendChild(grip); document.body.appendChild(rsz);
    ['click', 'mousedown', 'touchstart'].forEach(t => { grip.addEventListener(t, e => e.stopPropagation()); rsz.addEventListener(t, e => e.stopPropagation()); });
    // 小条：点 = 全屏，拖 = 移动，长按 = 关
    grip.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        const sx = e.clientX, sy = e.clientY, ox = MS.x, oy = MS.y; let moved = false, longed = false;
        const lp = setTimeout(() => { if (!moved) { longed = true; miniClose(); } }, 600);
        const mv = ev => { if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 6) { moved = true; clearTimeout(lp); } if (moved) { MS.x = ox + ev.clientX - sx; MS.y = oy + ev.clientY - sy; fitMini(); } };
        const up = ev => { clearTimeout(lp); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); saveMS(); if (!moved && !longed && ev.type === 'pointerup') open(); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    // 右下角：调大小
    rsz.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        const sx = e.clientX, sy = e.clientY, ow = MS.w, oh = MS.h;
        const mv = ev => { MS.w = ow + ev.clientX - sx; MS.h = oh + ev.clientY - sy; fitMini(); };
        const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); saveMS(); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    window.addEventListener('resize', () => { if (mode === 'mini') fitMini(); });
}
function fitMini() {
    const w = innerWidth, h = innerHeight;
    const pw = Math.round(Math.max(180, Math.min(w - 8, MS.w))), ph = Math.round(Math.max(240, Math.min(h - 40, MS.h))); MS.w = pw; MS.h = ph;
    let x = MS.x, y = MS.y;
    if (x < 0 && y < 0) { x = Math.round((w - pw) / 2); y = 60; }
    x = Math.max(4 - pw * 0.7, Math.min(w - pw * 0.3, x)); y = Math.max(0, Math.min(h - 40, y));
    MS.x = x; MS.y = y;
    const z = Math.max(0.5, Math.min(1, pw / 390));
    wrap.style.left = x + 'px'; wrap.style.top = (y + 26) + 'px'; wrap.style.width = pw + 'px'; wrap.style.height = ph + 'px';
    frame.style.width = (pw / z) + 'px'; frame.style.height = (ph / z) + 'px'; frame.style.transform = `scale(${z})`;
    grip.style.left = (x + pw / 2 - 30) + 'px'; grip.style.top = (y + 2) + 'px';
    rsz.style.left = (x + pw - 26) + 'px'; rsz.style.top = (y + 26 + ph - 26) + 'px';
}
function minimize() {
    if (!wrap) return;
    buildMini();
    document.documentElement.style.overflow = '';
    wrap.style.cssText = 'position:fixed;z-index:2147483000;background:var(--SmartThemeBlurTintColor,#111);display:block';
    wrap.classList.add('mini'); mode = 'mini';
    grip.style.display = 'flex'; rsz.style.display = 'block';
    fitMini();
    tick(); clearInterval(timer); timer = setInterval(tick, 1000);
}
function unMini() {
    if (!wrap) return;
    wrap.classList.remove('mini');
    const d = wrap.style.display; wrap.style.cssText = WRAP_CSS; wrap.style.display = d;
    frame.style.cssText = FRAME_CSS;
    if (grip) { grip.style.display = 'none'; rsz.style.display = 'none'; }
    clearInterval(timer);
}
function miniClose() {
    try { navigator.vibrate && navigator.vibrate(20); } catch (e) { /* */ }
    close();
    try { toastr.info('星博小窗已关，魔杖菜单可以再打开', '', { timeOut: 2200 }); } catch (e) { /* */ }
}
function tick() {
    if (mode !== 'mini' || !grip) return clearInterval(timer);
    const f = fw(); const s = f ? f.state() : { state: 'idle' };
    grip.className = s.state === 'run' ? 'run' : (s.done && s.done !== seenDone) ? 'done' : '';
}


/* ---------- 聊天时右上角弹提醒 ---------- */
function popCSS() {
    if (document.getElementById('xingbo-pop-css')) return;
    const st = document.createElement('style'); st.id = 'xingbo-pop-css';
    st.textContent = `#xingbo-pops{position:fixed;top:calc(12px + env(safe-area-inset-top));right:10px;z-index:2147482990;display:flex;flex-direction:column;gap:8px;align-items:flex-end;pointer-events:none}
.xingbo-pop{pointer-events:auto;background:#fff;color:#111;border:1px solid #eee;border-radius:14px;box-shadow:0 6px 22px rgba(0,0,0,.12);padding:9px 12px;max-width:min(78vw,300px);font:13.5px/1.45 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;display:flex;gap:8px;align-items:flex-start;cursor:pointer;animation:xingboIn .25s ease}
.xingbo-pop b{flex:none;font-size:11px;font-weight:700;color:#fff;background:#111;border-radius:6px;padding:1px 6px;margin-top:1px}
.xingbo-pop b.hot{background:#ff4d4f}
@keyframes xingboIn{from{transform:translateX(30px);opacity:0}to{transform:none;opacity:1}}`;
    document.head.appendChild(st);
}
function pop(items) {
    if (!items || !items.length) return;
    popCSS();
    let box = document.getElementById('xingbo-pops');
    if (!box) { box = document.createElement('div'); box.id = 'xingbo-pops'; document.body.appendChild(box); }
    items.forEach((x, i) => setTimeout(() => {
        const d = document.createElement('div'); d.className = 'xingbo-pop';
        const t = String(x.type || '星博');
        d.innerHTML = `<b class="${/爆|翻牌|同款/.test(t) ? 'hot' : ''}"></b><span></span>`;
        d.querySelector('b').textContent = t; d.querySelector('span').textContent = String(x.txt || '');
        d.addEventListener('click', e => { e.stopPropagation(); d.remove(); open('msg:notice'); });
        box.appendChild(d);
        setTimeout(() => { d.style.transition = 'opacity .4s'; d.style.opacity = '0'; setTimeout(() => d.remove(), 450); }, 5200);
    }, i * 700));
}
let recvN = 0, pulsing = false;
function popN() { try { const s = JSON.parse(localStorage.getItem('xb-set') || '{}'); return s.popN == null ? 4 : +s.popN || 0; } catch (e) { return 4; } }
async function onRecv() {
    const n = popN(); if (!n || pulsing || mode === 'full') return;
    recvN++; if (recvN % n) return;
    pulsing = true;
    try {
        mount();
        for (let k = 0; k < 40 && !fw(); k++) await new Promise(r => setTimeout(r, 250));
        await new Promise(r => setTimeout(r, 1200));
        const f = fw(); if (!f || !f.pulse) return;
        const items = await f.pulse();
        if (mode !== 'full') pop(items);
    } catch (e) { /* */ } finally { pulsing = false; }
}

window.addEventListener('popstate', () => {
    if (!armed || !isOpen() || mode === 'mini') return;
    armed = false; document.documentElement.style.overflow = '';
    // 在首页按返回键：退出全屏，缩成小窗（同捡手机）
    minimize();
});

/* ---------- 入口：魔杖菜单、顶栏、扩展设置 ---------- */
function addWandItem() {
    if (document.getElementById('xingbo-wand')) return;
    const menu = document.getElementById('extensionsMenu'); if (!menu) return;
    const it = document.createElement('div');
    it.id = 'xingbo-wand'; it.className = 'list-group-item flex-container flexGap5 interactable'; it.tabIndex = 0; it.title = '星博';
    it.innerHTML = '<div class="fa-solid fa-star extensionsMenuExtensionButton"></div><span>星博</span>';
    it.addEventListener('click', () => { try { menu.style.display = 'none'; } catch (e) { /* */ } open(); });
    menu.appendChild(it);
}
function addSettingsPanel() {
    if (document.getElementById('xingbo-settings')) return;
    const host = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings'); if (!host) return;
    const box = document.createElement('div');
    box.id = 'xingbo-settings'; box.className = 'inline-drawer';
    box.innerHTML = '<div class="inline-drawer-toggle inline-drawer-header"><b>星博</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div><div class="inline-drawer-content"><p style="margin:6px 0">微博×爱豆：热搜、超话、后援会、直播、私信……内容跟着正文剧情走。从输入框左边的魔杖菜单打开；里面点小窗按钮可以缩成小窗，边玩边等；小窗上点小条回全屏，长按关掉。</p><div class="menu_button" style="display:inline-flex" data-o="">打开星博</div> </div>';
    box.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => open(b.dataset.o || undefined)));
    host.appendChild(box);
}
function init() {
    const ui = () => { addWandItem(); addSettingsPanel(); document.getElementById('xingbo-top')?.remove(); };
    ui();
    let n = 0; const t = setInterval(() => { ui(); if ((document.getElementById('xingbo-wand') && document.getElementById('xingbo-settings')) || ++n > 30) clearInterval(t); }, 1000);
    try {
        const c = window.SillyTavern.getContext();
        if (c.eventSource && c.eventTypes) {
            if (c.eventTypes.APP_READY) c.eventSource.on(c.eventTypes.APP_READY, ui);
            if (c.eventTypes.MESSAGE_RECEIVED) c.eventSource.on(c.eventTypes.MESSAGE_RECEIVED, () => setTimeout(onRecv, 300));
            if (c.eventTypes.CHAT_CHANGED) c.eventSource.on(c.eventTypes.CHAT_CHANGED, () => { try { if (isOpen()) fw().refresh(); } catch (e) { /* */ } });
        }
    } catch (e) { /* */ }
    window.XingboST = { open, close, minimize, miniClose, pop, mode: () => mode, isMini: () => mode === 'mini', version: VER };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
