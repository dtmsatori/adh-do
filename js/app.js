// LocalStorage kulcsok
const STORAGE_KEYS = {
  PROJECTS: 'adhdo_projects',
  SETTINGS: 'adhdo_settings',
  USER: 'adhdo_user'
};

// Alapértelmezett beállítások
const DEFAULT_SETTINGS = {
  theme: 'dark',
  soundEnabled: true,
  timeFormat: '24h'
};

// Inicializálás
function initApp() {
  // Beállítások betöltése
  loadSettings();
  // Témához igazodás
  applyTheme();
}

// Beállítások betöltése
function loadSettings() {
  const settings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
  if (!settings) {
    localStorage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify(DEFAULT_SETTINGS)
    );
  }
}

// Téma alkalmazása
function applyTheme() {
  const settings = getSettings();
  if (settings.theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

// Téma váltás gombról (header-ből)
function toggleThemeFromButton() {
  const settings = getSettings();
  settings.theme = settings.theme === 'dark' ? 'light' : 'dark';
  saveSettings(settings);
}

// Beállítások lekérése
function getSettings() {
  const settings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
  return settings ? JSON.parse(settings) : DEFAULT_SETTINGS;
}

// Beállítások mentése
function saveSettings(newSettings) {
  localStorage.setItem(
    STORAGE_KEYS.SETTINGS,
    JSON.stringify(newSettings)
  );
  applyTheme();
}

// Projektek lekérése
function getProjects() {
  const projects = localStorage.getItem(STORAGE_KEYS.PROJECTS);
  return projects ? JSON.parse(projects) : [];
}

// Projektek mentése
function saveProjects(projects) {
  localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
}

// Időformázás
function formatTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}ó ${mins}p`;
}

// Időformázás hh:mm:ss formátumban (másodpercekből)
function formatTimeHMS(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// Idő konvertálás (perc -> óra:perc:másodperc)
function minutesToHMS(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.floor(totalMinutes % 60);
  const seconds = Math.floor((totalMinutes % 1) * 60);
  return {
    hours: hours.toString().padStart(2, '0'),
    minutes: minutes.toString().padStart(2, '0'),
    seconds: seconds.toString().padStart(2, '0')
  };
}

// Random HEX szín generálás (vizuálisan kellemes, élénk színek)
function generateRandomHexColor() {
  // HSL-ből generálunk, hogy szép, élénk színeket kapjunk
  const h = Math.floor(Math.random() * 360);
  const s = 50 + Math.floor(Math.random() * 40); // 50-90% szaturáció
  const l = 35 + Math.floor(Math.random() * 25); // 35-60% világosság
  return hslToHex(h, s, l);
}

// Random szín generálás
function getRandomColor() {
  return generateRandomHexColor();
}

// Egyedi szín lekérése ami még nem szerepel a projektben (SOHA nem ismétlődik)
function getAvailableColor(usedColors) {
  let color;
  let attempts = 0;
  do {
    color = generateRandomHexColor();
    attempts++;
  } while (usedColors.includes(color) && attempts < 1000);
  return color;
}

// HSL -> HEX konverzió
function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

// UUID generálás
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Projekt állapot inicializálása (ha még nincs)
function initializeProjectState(project) {
  if (!project.state) {
    project.state = {
      isRunning: false,
      isPaused: false,
      currentTaskIndex: -1,
      elapsedSeconds: 0,
      startTime: null
    };
  }
  return project;
}

// Oldal betöltésekor
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
// Offline működés telepített appként (csak weboldalként kiszolgálva;
// fájlként megnyitva, pl. az Életszervezőben, a böngésző nem engedi).
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function (err) {
      console.warn('Service worker regisztráció sikertelen:', err);
    });
  });
}

// Görgetés ≠ koppintás: ha az ujj elmozdult (vagy közben görgött az oldal),
// a touchend nem indítja el a gombok funkcióját. Ablakszinten, a capture
// fázisban állítjuk meg, így minden gomb touchend-kezelőjére érvényes.
// Kivétel: feladat húzása (Sortable) — annak szüksége van a touchend-re.
(function () {
  const MOVE_THRESHOLD = 10; // px
  let startX = 0, startY = 0, moved = false, touching = false;

  window.addEventListener('touchstart', function (e) {
    const t = e.touches[0];
    if (!t) return;
    startX = t.clientX;
    startY = t.clientY;
    moved = false;
    touching = true;
  }, { capture: true, passive: true });

  window.addEventListener('touchmove', function (e) {
    const t = e.touches[0];
    if (!t || moved) return;
    if (Math.abs(t.clientX - startX) > MOVE_THRESHOLD ||
        Math.abs(t.clientY - startY) > MOVE_THRESHOLD) {
      moved = true;
    }
  }, { capture: true, passive: true });

  window.addEventListener('scroll', function () {
    if (touching) moved = true;
  }, { capture: true, passive: true });

  window.addEventListener('touchend', function (e) {
    touching = false;
    if (!moved) return;
    if (document.querySelector('.sortable-chosen, .sortable-drag, .task-drag-clone')) return;
    e.stopPropagation();
  }, { capture: true });

  window.addEventListener('touchcancel', function () {
    touching = false;
  }, { capture: true, passive: true });
})();

// ============================================================================
// Motion — minden hirtelen megjelenés / eltűnés / elmozdulás animálása
// ----------------------------------------------------------------------------
// 1) Motion.flip(containers, render, hint): lista újrarajzolása animálva.
//    Az elemeket kulcs alapján párosítja (data-anim-key, data-task-id, ...):
//    ami elmozdult, csúszik; ami új, beúszik; ami eltűnt, kiúszik.
//    A konténer magassága is fokozatosan változik, így az alatta lévők sem ugranak.
// 2) Láthatóság-figyelő: ha egy elem 'hidden' osztálya / display-e változik,
//    megjelenéskor kinyílik-beúszik, eltűnéskor egy másolata összecsukódik-kiúszik.
//    (Ablakok: háttér elhalványul, a doboz enyhén nagyítva érkezik.)
// Kikapcsolás egy elemre: data-no-anim. A rendszer „csökkentett mozgás”
// beállítását tiszteletben tartja.
// ============================================================================
const Motion = (function () {
  const DUR = 260;
  const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
  const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let suspended = 0; // flip közben a láthatóság-figyelő ne animáljon a listák belsejében

  function keyOf(el) {
    const d = el.dataset || {};
    if (d.animKey) return d.animKey;
    if (d.taskId) return 't:' + d.taskId;
    if (d.completedTaskId) return 't:' + d.completedTaskId;
    if (d.breakFor) return 'b:' + d.breakFor;
    return 'x:' + el.tagName + ':' + (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  }

  function snapshot(containers) {
    const map = new Map();
    const counts = {};
    containers.forEach(c => {
      if (!c) return;
      Array.from(c.children).forEach(el => {
        let k = keyOf(el);
        counts[k] = (counts[k] || 0) + 1;
        if (counts[k] > 1) k += '#' + counts[k];
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return; // nem látszik
        map.set(k, { el, rect });
      });
    });
    return map;
  }

  // hint: { from: Map(kulcs -> DOMRect) felülírt kiinduló hely, raise: Set(kulcs) }
  function flip(containers, render, hint) {
    containers = containers.filter(Boolean);
    if (reduced() || containers.length === 0) { render(); return; }
    hint = hint || {};

    const before = snapshot(containers);
    const heights = containers.map(c => c.getBoundingClientRect().height);
    if (hint.from) hint.from.forEach((rect, k) => {
      const cur = before.get(k);
      before.set(k, { el: cur ? cur.el : null, rect });
    });

    suspended++;
    try { render(); } finally { Promise.resolve().then(() => { suspended--; }); }

    const after = snapshot(containers);
    const initial = before.size === 0; // első kirajzolás: nincs mit animálni

    after.forEach(({ el, rect }, k) => {
      const old = before.get(k);
      if (!old) {
        if (initial) return;
        el.animate(
          [{ opacity: 0, scale: '0.96' }, { opacity: 1, scale: '1' }],
          { duration: DUR, easing: EASE }
        );
        return;
      }
      const dx = old.rect.left - rect.left;
      const dy = old.rect.top - rect.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      const raise = hint.raise && hint.raise.has(k);
      if (raise) { el.style.position = el.style.position || 'relative'; el.style.zIndex = '20'; }
      const a = el.animate(
        [{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }],
        { duration: DUR + 40, easing: EASE }
      );
      if (raise) a.onfinish = a.oncancel = () => { el.style.zIndex = ''; };
    });

    // Eltűnt elemek: a régi elem kiúszik a régi helyén (fix pozícióban, a lista fölött)
    if (!initial) {
      before.forEach(({ el, rect }, k) => {
        if (after.has(k) || !el || el.isConnected) return;
        ghostOut(el, rect);
      });
    }

    // Konténer-magasság fokozatos változása
    containers.forEach((c, i) => {
      const h = c.getBoundingClientRect().height;
      if (Math.abs(h - heights[i]) < 1 || initial) return;
      c.animate([{ height: heights[i] + 'px' }, { height: h + 'px' }], { duration: DUR, easing: EASE });
    });
  }

  function ghostOut(el, rect) {
    el.removeAttribute('id');
    el.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
    Object.assign(el.style, {
      position: 'fixed', left: rect.left + 'px', top: rect.top + 'px',
      width: rect.width + 'px', height: rect.height + 'px',
      margin: '0', zIndex: '60', pointerEvents: 'none', translate: 'none', scale: 'none'
    });
    document.body.appendChild(el);
    const a = el.animate(
      [{ opacity: 1, scale: '1' }, { opacity: 0, scale: '0.94' }],
      { duration: DUR, easing: EASE, fill: 'forwards' }
    );
    a.onfinish = a.oncancel = () => el.remove();
  }

  // --- 2) Láthatóság-figyelő -------------------------------------------------
  const HIDDEN_RE = /(^|\s)hidden(\s|$)/;
  function inlineDisplay(styleStr) {
    const m = /(?:^|;)\s*display\s*:\s*([^;!]+)/.exec(styleStr || '');
    return m ? m[1].trim() : '';
  }
  function shownBy(cls, style) {
    const d = inlineDisplay(style);
    if (d) return d !== 'none';
    return !HIDDEN_RE.test(cls || '');
  }
  function isOverlay(el) {
    return getComputedStyle(el).position === 'fixed';
  }
  function skip(el) {
    if (el.closest('[data-no-anim]')) return true;
    if (el.closest('.sortable-chosen, .sortable-drag, .task-drag-clone')) return true;
    // A Motion.flip által kezelt listák belseje
    if (suspended && el.closest('#tasksList, #completedTasksList, #active-projects, #completed-projects')) return true;
    return false;
  }

  function animateIn(el) {
    if (isOverlay(el)) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
      const panel = el.firstElementChild;
      if (panel) {
        panel.animate(
          [{ opacity: 0, translate: '0px 12px', scale: '0.96' }, { opacity: 1, translate: '0px 0px', scale: '1' }],
          { duration: DUR, easing: EASE }
        );
      }
      return;
    }
    const cs = getComputedStyle(el);
    if (cs.display === 'inline' || cs.position === 'absolute') {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
      return;
    }
    // Kinyílás: magasság, belső/külső margók 0-ról, közben beúszás
    const h = el.getBoundingClientRect().height;
    const prevOverflow = el.style.overflow;
    el.style.overflow = 'hidden';
    const a = el.animate([
      { height: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 },
      { height: h + 'px', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, marginTop: cs.marginTop, marginBottom: cs.marginBottom, opacity: 1 }
    ], { duration: DUR, easing: EASE });
    a.onfinish = a.oncancel = () => { el.style.overflow = prevOverflow; };
  }

  function animateOut(el, oldCls, oldStyle) {
    // Másolat a régi (látható) állapotban, ami a helyén összecsukódik / kiúszik
    const ghost = el.cloneNode(true);
    ghost.setAttribute('class', oldCls || '');
    if (oldStyle) ghost.setAttribute('style', oldStyle); else ghost.removeAttribute('style');
    ghost.removeAttribute('id');
    ghost.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
    const srcFields = el.querySelectorAll('input, textarea, select');
    ghost.querySelectorAll('input, textarea, select').forEach((f, i) => {
      if (srcFields[i]) { f.value = srcFields[i].value; f.checked = srcFields[i].checked; }
    });
    ghost.setAttribute('data-no-anim', '');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.pointerEvents = 'none';
    el.parentNode.insertBefore(ghost, el.nextSibling);

    let a;
    if (isOverlay(ghost)) {
      a = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' });
      const panel = ghost.firstElementChild;
      if (panel) {
        panel.animate([{ translate: '0px 0px', scale: '1' }, { translate: '0px 8px', scale: '0.96' }],
          { duration: 180, easing: 'ease-in', fill: 'forwards' });
      }
    } else {
      const cs = getComputedStyle(ghost);
      if (cs.display === 'inline' || cs.position === 'absolute') {
        a = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' });
      } else {
        const h = ghost.getBoundingClientRect().height;
        ghost.style.overflow = 'hidden';
        a = ghost.animate([
          { height: h + 'px', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, marginTop: cs.marginTop, marginBottom: cs.marginBottom, opacity: 1 },
          { height: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 }
        ], { duration: DUR - 40, easing: EASE, fill: 'forwards' });
      }
    }
    a.onfinish = a.oncancel = () => ghost.remove();
  }

  function onMutations(records) {
    if (reduced()) return;
    // Elemenként: a köteg ELEJI állapot vs. a mostani
    const start = new Map();
    records.forEach(r => {
      const el = r.target;
      if (!(el instanceof HTMLElement)) return;
      let s = start.get(el);
      if (!s) { s = {}; start.set(el, s); }
      if (r.attributeName === 'class' && !('cls' in s)) s.cls = r.oldValue || '';
      if (r.attributeName === 'style' && !('style' in s)) s.style = r.oldValue || '';
    });
    start.forEach((s, el) => {
      if (!el.isConnected || skip(el)) return;
      const curCls = el.getAttribute('class') || '';
      const curStyle = el.getAttribute('style') || '';
      const oldCls = 'cls' in s ? s.cls : curCls;
      const oldStyle = 'style' in s ? s.style : curStyle;
      const was = shownBy(oldCls, oldStyle);
      const now = shownBy(curCls, curStyle);
      if (was === now) return;
      // Ha egy ős sem látszik, nincs mit animálni
      if (el.parentElement && el.parentElement.closest('.hidden')) return;
      if (now) animateIn(el);
      else animateOut(el, oldCls, oldStyle);
    });
  }

  function start() {
    if (!('MutationObserver' in window) || !Element.prototype.animate) return;
    new MutationObserver(onMutations).observe(document.body, {
      subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'style']
    });
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);

  return { flip };
})();

// Befejezett feladaton ténylegesen eltöltött idő (mp). Régi, mérés nélkül
// befejezett feladatoknál a tervezett időtartam.
function taskWorkedSeconds(task) {
  return typeof task.actualSeconds === 'number' ? task.actualSeconds : task.duration * 60;
}

// Eltelt idő olvasható formában: 1ó 5p · 12p 30mp · 45mp
function formatWorkedTime(seconds) {
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}ó ${m}p`;
  if (m > 0) return s > 0 ? `${m}p ${s}mp` : `${m}p`;
  return `${s}mp`;
}

// ---- Területek (kategóriák): feladatonként egy, a statisztikához ----

// HTML-be írt felhasználói szöveg biztonságossá tétele
function escapeHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Az összes projektben használt területek, a leggyakoribb elöl
function getAllCategories() {
  const counts = new Map();
  getProjects().forEach(p => (p.tasks || []).forEach(t => {
    if (t.category) counts.set(t.category, (counts.get(t.category) || 0) + 1);
  }));
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'hu'))
    .map(e => e[0]);
}

// Beírt terület egységesítése: szóközök rendbetétele, és ha már létezik
// (kis-nagybetűtől függetlenül), a meglévő írásmód használata
function normalizeCategory(name) {
  const clean = String(name || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const existing = getAllCategories().find(c => c.toLowerCase() === clean.toLowerCase());
  return existing || clean;
}

// Állandó szín a terület nevéből (nem kell kézzel beállítani)
function categoryHue(name) {
  let h = 0;
  const s = String(name || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}
function categoryColor(name, alpha) {
  const hue = categoryHue(name);
  return alpha == null ? `hsl(${hue} 65% 50%)` : `hsl(${hue} 65% 50% / ${alpha})`;
}

// Kis színes címke a feladatkártyákra
function categoryBadgeHtml(name) {
  if (!name) return '';
  return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap align-middle" style="color: ${categoryColor(name)}; background-color: ${categoryColor(name, 0.14)}; border: 1px solid ${categoryColor(name, 0.4)};">${escapeHtml(name)}</span>`;
}
