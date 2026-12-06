// Statisztikák inicializálása
function initStatistics() {
  setupStatisticsEventListeners();
  setupCategoryPeriodButtons();
  loadCategoryStats();
  loadStatistics();
}

// Event listenerek beállítása iOS/Xcode kompatibilitáshoz
function setupStatisticsEventListeners() {
  // Header gombok
  const backBtn = document.getElementById('backBtn');
  if (backBtn) {
    backBtn.addEventListener('click', function (e) {
      e.preventDefault();
      goBack();
    });
    backBtn.addEventListener('touchend', function (e) {
      e.preventDefault();
      goBack();
    });
  }

  const themeToggleBtn = document.getElementById('themeToggleBtn');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function (e) {
      e.preventDefault();
      toggleThemeFromButton();
    });
    themeToggleBtn.addEventListener('touchend', function (e) {
      e.preventDefault();
      toggleThemeFromButton();
    });
  }

  const settingsBtn = document.getElementById('settingsBtn');
  if (settingsBtn) {
    settingsBtn.addEventListener('click', function (e) {
      e.preventDefault();
      window.location.href = 'settings.html';
    });
    settingsBtn.addEventListener('touchend', function (e) {
      e.preventDefault();
      window.location.href = 'settings.html';
    });
  }
}

// Statisztikák betöltése
function loadStatistics() {
  const projects = getProjects();

  // Összesített statisztikák
  const totalProjects = projects.length;
  const completedProjects = projects.filter(p => p.completed).length;
  const totalTasks = projects.reduce((sum, p) => sum + p.tasks.length, 0);

  document.getElementById('totalProjects').textContent = totalProjects;
  document.getElementById('completedProjects').textContent = completedProjects;
  document.getElementById('totalTasks').textContent = totalTasks;

  // Projektek listája
  const projectsList = document.getElementById('projectsList');

  if (projects.length === 0) {
    projectsList.innerHTML = `
      <div class="text-center py-8">
        <p class="text-gray-500 dark:text-gray-400">Még nincsenek projektjeid.</p>
      </div>
    `;
    return;
  }

  projectsList.innerHTML = '';
  projects.forEach(project => {
    const progress = calculateProjectProgress(project);
    const totalTime = calculateTotalTime(project);
    const completedTasks = project.tasks.filter(t => t.completed).length;

    projectsList.innerHTML += `
      <div class="flex flex-col gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg ${project.completed ? 'opacity-60' : ''
      }">
        <div class="flex justify-between items-start">
          <div>
            <h3 class="text-lg font-bold text-gray-900 dark:text-white">${project.name
      }</h3>
            <p class="text-sm text-gray-500 dark:text-gray-400">
              ${completedTasks}/${project.tasks.length} feladat befejezve
            </p>
          </div>
          <span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${project.completed
        ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
        : 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400'
      }">
            ${project.completed ? 'Befejezett' : 'Aktív'}
          </span>
        </div>
        <div class="flex items-center gap-4">
          <div class="flex-1">
            <div class="flex justify-between text-sm mb-1">
              <span class="text-gray-600 dark:text-gray-400">Haladás</span>
              <span class="font-semibold">${progress}%</span>
            </div>
            <div class="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
              <div class="h-2 rounded-full bg-primary transition-all" style="width: ${progress}%;"></div>
            </div>
          </div>
          <div class="text-sm text-gray-600 dark:text-gray-400">
            <span class="material-symbols-outlined text-base align-middle">timer</span>
            ${formatTime(totalTime)}
          </div>
        </div>
      </div>
    `;
  });
}

// ---- Idő területenként ----
let categoryPeriod = 'all';

// Az időszak kezdete (helyi idő szerint); 'all' esetén nincs szűrés
function periodStart(period) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'today') return start;
  if (period === 'week') {
    const dow = (start.getDay() + 6) % 7; // hétfő = 0
    start.setDate(start.getDate() - dow);
    return start;
  }
  if (period === 'month') return new Date(now.getFullYear(), now.getMonth(), 1);
  return null;
}

function loadCategoryStats() {
  const box = document.getElementById('categoryStats');
  if (!box) return;
  const from = periodStart(categoryPeriod);
  const totals = new Map();
  let undated = 0;

  getProjects().forEach(p => (p.tasks || []).forEach(t => {
    if (!t.completed) return;
    if (from) {
      if (!t.completedAt) { undated++; return; }
      if (new Date(t.completedAt) < from) return;
    }
    const key = t.category || '';
    const cur = totals.get(key) || { seconds: 0, count: 0 };
    cur.seconds += taskWorkedSeconds(t);
    cur.count++;
    totals.set(key, cur);
  }));

  document.querySelectorAll('#categoryPeriods .period-btn').forEach(btn => {
    const active = btn.getAttribute('data-period') === categoryPeriod;
    btn.className = 'period-btn px-4 py-2.5 rounded-full border text-sm font-semibold transition-colors ' + (active
      ? 'bg-primary border-primary text-white'
      : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800');
  });

  const rows = Array.from(totals.entries())
    .map(([name, v]) => ({ name, seconds: v.seconds, count: v.count }))
    .sort((a, b) => (a.name === '') - (b.name === '') || b.seconds - a.seconds);
  const total = rows.reduce((s, r) => s + r.seconds, 0);
  document.getElementById('categoryTotal').textContent = total > 0 ? 'Összesen: ' + formatWorkedTime(total) : '';

  if (rows.length === 0) {
    box.innerHTML = `<p class="text-gray-500 dark:text-gray-400 py-4">Ebben az időszakban még nincs befejezett feladat.</p>`;
    return;
  }

  const max = Math.max(...rows.map(r => r.seconds), 1);
  box.innerHTML = rows.map(r => {
    const pct = total > 0 ? Math.round(r.seconds / total * 100) : 0;
    const width = Math.max(2, r.seconds / max * 100);
    const color = r.name ? categoryColor(r.name) : '#9ca3af';
    const label = r.name ? escapeHtml(r.name) : 'Terület nélkül';
    return `
      <div>
        <div class="flex items-baseline justify-between gap-3 mb-1.5">
          <span class="font-semibold text-gray-900 dark:text-white min-w-0 truncate ${r.name ? '' : 'italic text-gray-500 dark:text-gray-400'}">${label}</span>
          <span class="text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap"><b class="text-gray-900 dark:text-white">${formatWorkedTime(r.seconds)}</b> · ${pct}% · ${r.count} feladat</span>
        </div>
        <div class="h-3 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
          <div class="h-3 rounded-full" style="width: ${width}%; background-color: ${color};"></div>
        </div>
      </div>`;
  }).join('') + (from && undated > 0
    ? `<p class="text-xs text-gray-400 dark:text-gray-500">${undated} korábban befejezett feladatnak nincs befejezési ideje, ezek csak az „Összes” nézetben számítanak.</p>`
    : '');
}

function setupCategoryPeriodButtons() {
  document.querySelectorAll('#categoryPeriods .period-btn').forEach(btn => {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      categoryPeriod = btn.getAttribute('data-period');
      loadCategoryStats();
    });
  });
}

// Projekt haladás számítása (ha nincs már definiálva)
if (typeof calculateProjectProgress === 'undefined') {
  function calculateProjectProgress(project) {
    if (project.tasks.length === 0) return 0;

    const totalDuration = project.tasks.reduce(
      (sum, task) => sum + task.duration,
      0
    );

    if (totalDuration === 0) return 0;

    let weightedProgress = 0;

    project.tasks.forEach(task => {
      const taskWeight = task.duration / totalDuration;
      const taskProgress = task.completed ? 100 : task.progress || 0;
      weightedProgress += taskWeight * taskProgress;
    });

    return Math.round(weightedProgress);
  }
}

// Összes idő számítása (ha nincs már definiálva)
if (typeof calculateTotalTime === 'undefined') {
  function calculateTotalTime(project) {
    return project.tasks.reduce((total, task) => total + task.duration, 0);
  }
}

// Vissza gomb
function goBack() {
  window.location.href = 'settings.html';
}

// Oldal betöltésekor
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initStatistics);
} else {
  initStatistics();
}