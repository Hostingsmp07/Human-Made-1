// PlaceMentor AI — Main Application
// Single-page application with hash-based routing.
// Renderers consume js/data.js (AppData) and the component classes in css/style.css.

const AppState = {
  currentPage: 'landing',
  user: null,
  theme: localStorage.getItem('theme') || 'dark',
  sidebarOpen: true,
  quizState: null,
  quizTimer: null,
  interviewState: null,
  interviewTimer: null,
  calendarMonth: 6,          // July 2026 (matches seeded data)
  calendarYear: 2026,
  companyDetail: null,
  resourceFilter: 'All',
  communitySort: 'recent',
  leaderboardFilter: 'overall',
  resumeAnalysisDone: false,
  resumeUploaded: false,
  selectedTemplate: 'modern',
  dashCompany: null,
  expandedTopics: {}
};

// ── Router ────────────────────────────────────────────────────────────────
const APP_PAGES = ['dashboard', 'company', 'aptitude', 'dsa', 'resume-analyzer',
  'resume-builder', 'interview', 'contest', 'calendar', 'resources',
  'community', 'analytics', 'leaderboard', 'profile', 'settings'];

function navigateTo(page, data = null) {
  const landing = document.getElementById('landing-page');
  const login = document.getElementById('login-page');
  const signup = document.getElementById('signup-page');
  const appShell = document.getElementById('app-shell');
  const landingNav = document.querySelector('.landing-nav');

  [landing, login, signup, appShell].forEach(el => { if (el) el.style.display = 'none'; });
  closeNotifications();

  if (APP_PAGES.includes(page)) {
    if (appShell) appShell.style.display = 'flex';
    if (landingNav) landingNav.style.display = 'none';
    renderAppPage(page);
    localStorage.setItem('lastPage', page);
  } else if (page === 'login') {
    if (login) login.style.display = 'flex';
    if (landingNav) landingNav.style.display = 'none';
  } else if (page === 'signup') {
    if (signup) signup.style.display = 'flex';
    if (landingNav) landingNav.style.display = 'none';
  } else {
    page = 'landing';
    if (landing) landing.style.display = 'block';
    if (landingNav) landingNav.style.display = 'flex';
  }

  AppState.currentPage = page;
  if (data) AppState[page + 'Data'] = data;
  updateSidebarActive(page);
  window.location.hash = page === 'landing' ? '' : page;
  window.scrollTo({ top: 0, behavior: 'instant' });

  if (page === 'landing') initLandingAnimations();
  setTimeout(() => initPage(page), 50);
}

function updateSidebarActive(page) {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.page === page);
  });
}

function renderAppPage(page) {
  const container = document.getElementById('page-container');
  if (!container) return;
  const renderers = {
    'dashboard': renderDashboard,
    'company': renderCompany,
    'aptitude': renderAptitude,
    'dsa': renderDSA,
    'resume-analyzer': renderResumeAnalyzer,
    'resume-builder': renderResumeBuilder,
    'interview': renderInterview,
    'contest': renderContest,
    'calendar': renderCalendar,
    'resources': renderResources,
    'community': renderCommunity,
    'analytics': renderAnalytics,
    'leaderboard': renderLeaderboard,
    'profile': renderProfile,
    'settings': renderSettings
  };
  const fn = renderers[page];
  if (fn) swap(container, fn());
}

function initPage(page) {
  if (page === 'dashboard') initDashboard();
  if (page === 'aptitude') initAptitude();
  if (page === 'dsa') initDSA();
  if (page === 'interview') initInterview();
  if (page === 'analytics') initAnalytics();
  if (page === 'resume-analyzer') initResumeAnalyzer();
}

// ── Helpers ───────────────────────────────────────────────────────────────
function getData() { return typeof AppData !== 'undefined' ? AppData : {}; }
function fa(icon, extra) { return '<i class="fas ' + icon + (extra ? ' ' + extra : '') + '" aria-hidden="true"></i>'; }
function diff(d) { return (d || 'medium').toLowerCase(); }

function swap(container, html) {
  container.style.opacity = '0';
  container.innerHTML = html;
  requestAnimationFrame(() => { container.style.transition = 'opacity 0.3s ease'; container.style.opacity = '1'; });
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + type;
  toast.setAttribute('role', 'status');
  const icons = { success: '✓', error: '✗', info: 'ℹ', warning: '⚠' };
  toast.innerHTML = '<span class="toast-icon">' + (icons[type] || '') + '</span><span class="toast-msg">' + message + '</span>';
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('toast-show'));
  setTimeout(() => { toast.classList.remove('toast-show'); setTimeout(() => toast.remove(), 300); }, 3000);
}

// ── Theme ─────────────────────────────────────────────────────────────────
function applyTheme(theme) {
  AppState.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  const isLight = theme === 'light';
  document.querySelectorAll('#theme-icon, #landing-theme-icon').forEach(function(el) {
    el.className = 'fas ' + (isLight ? 'fa-sun' : 'fa-moon');
  });
  document.querySelectorAll('.theme-toggle').forEach(function(el) { el.checked = isLight; });
}
function toggleTheme() { applyTheme(AppState.theme === 'dark' ? 'light' : 'dark'); }

function toggleSidebar() {
  const sidebar = document.querySelector('.sidebar');
  const main = document.querySelector('.main-content');
  if (!sidebar) return;
  if (window.innerWidth <= 768) {
    sidebar.classList.toggle('open');
    document.body.classList.toggle('sidebar-open', sidebar.classList.contains('open'));
  } else {
    AppState.sidebarOpen = !AppState.sidebarOpen;
    sidebar.classList.toggle('collapsed', !AppState.sidebarOpen);
    if (main) main.classList.toggle('sidebar-collapsed', !AppState.sidebarOpen);
  }
}

// ── Notifications ─────────────────────────────────────────────────────────
function toggleNotifications() {
  let panel = document.getElementById('notification-panel');
  let overlay = document.getElementById('notif-overlay');
  if (!panel) {
    panel = document.createElement('aside');
    panel.id = 'notification-panel';
    panel.className = 'notification-panel';
    panel.setAttribute('aria-label', 'Notifications');
    document.body.appendChild(panel);
    overlay = document.createElement('div');
    overlay.id = 'notif-overlay';
    overlay.className = 'notif-overlay';
    overlay.onclick = closeNotifications;
    document.body.appendChild(overlay);
  }
  const notifs = getData().notifications || [];
  panel.innerHTML =
    '<div class="notification-panel-header"><h3 style="font-size:1.1rem;font-weight:700">Notifications</h3>' +
    '<div style="display:flex;gap:8px;align-items:center"><button class="btn-sm btn-outline" onclick="markAllRead()">Mark all read</button>' +
    '<button class="icon-btn" aria-label="Close notifications" onclick="closeNotifications()">' + fa('fa-xmark') + '</button></div></div>' +
    notifs.map(function(n) {
      return '<div class="notification-item' + (n.read ? '' : ' unread') + '">' +
        '<div class="activity-icon" style="background:rgba(108,92,231,0.15);color:var(--accent)">' + fa(n.icon) + '</div>' +
        '<div class="activity-content"><div class="activity-text"><strong>' + n.title + '</strong></div>' +
        '<div class="suggestion-desc">' + n.message + '</div>' +
        '<div class="activity-time">' + n.time + '</div></div></div>';
    }).join('');
  const open = panel.classList.toggle('open');
  overlay.classList.toggle('open', open);
  const dot = document.querySelector('.notif-dot');
  if (open && dot) dot.style.display = 'none';
}
function closeNotifications() {
  const panel = document.getElementById('notification-panel');
  const overlay = document.getElementById('notif-overlay');
  if (panel) panel.classList.remove('open');
  if (overlay) overlay.classList.remove('open');
}
function markAllRead() {
  (getData().notifications || []).forEach(function(n) { n.read = true; });
  const panel = document.getElementById('notification-panel');
  if (panel && panel.classList.contains('open')) { toggleNotifications(); toggleNotifications(); }
  showToast('All notifications marked as read', 'success');
}

// ── Small UI builders ───────────────────────────────────────────────────────
function animateNumber(element, target, duration, decimals) {
  if (!element) return;
  duration = duration || 1500;
  const startTime = performance.now();
  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = target * eased;
    element.textContent = decimals ? current.toFixed(1) : Math.round(current).toLocaleString();
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function ringColor(v) { return v >= 80 ? 'var(--success)' : v >= 60 ? 'var(--warning)' : 'var(--danger)'; }

// Score ring (uses .progress-ring styled classes + helper classes from CSS)
function scoreRing(score, size, label, colorOverride, decimals) {
  size = size || 140;
  const sw = size >= 130 ? 10 : 6;
  const r = (size - sw) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  const color = colorOverride || ringColor(score);
  const shown = decimals ? score.toFixed(1) : Math.round(score);
  return '<div class="progress-ring score-ring" style="width:' + size + 'px;height:' + size + 'px">' +
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
    '<circle class="ring-bg" cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" style="stroke-width:' + sw + '"/>' +
    '<circle class="ring-fill" cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" ' +
    'style="stroke:' + color + ';stroke-width:' + sw + ';stroke-dasharray:' + c + ';stroke-dashoffset:' + offset + '"/></svg>' +
    '<div class="ring-text"><span class="ring-num" style="font-size:' + (size / 4.5) + 'px">' + shown + '</span>' +
    (label ? '<span class="ring-sub">' + label + '</span>' : '') + '</div></div>';
}

function progressBar(pct, colorClass) {
  return '<div class="progress-bar"><div class="progress-fill' + (colorClass ? ' ' + colorClass : '') +
    '" style="width:' + pct + '%' + (colorClass ? '' : ';background:' + ringColor(pct)) + '"></div></div>';
}

function pageHeader(title, subtitle, actionHtml) {
  return '<div class="page-header" style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap">' +
    '<div><h1 style="font-size:1.8rem;font-weight:800">' + title + '</h1>' +
    (subtitle ? '<p style="color:var(--text-secondary);margin-top:4px">' + subtitle + '</p>' : '') + '</div>' +
    (actionHtml || '') + '</div>';
}

// ── Page: Dashboard ─────────────────────────────────────────────────────────
const PAGE_NAMES = {
  'dashboard': 'Dashboard', 'company': 'Company Hub', 'aptitude': 'Aptitude Arena',
  'dsa': 'DSA Tracker', 'resume-analyzer': 'Resume Analyzer', 'resume-builder': 'Resume Builder',
  'interview': 'Mock Interview', 'contest': 'Coding Contest', 'calendar': 'Calendar',
  'resources': 'Resources', 'community': 'Community', 'analytics': 'Analytics',
  'leaderboard': 'Leaderboard', 'profile': 'Profile', 'settings': 'Settings'
};

function renderDashboard() {
  const d = getData();
  const user = d.user || {};
  const rd = d.readiness || {};
  const stats = d.stats || {};
  const scores = user.readinessScores || {};
  const selected = AppState.dashCompany || rd.company || 'Amazon';
  const overall = scores[selected] != null ? scores[selected] : (rd.overall || 0);
  const upcoming = (d.calendar || []).filter(e => new Date(e.date) >= new Date('2026-07-18')).slice(0, 4);
  const lastPage = localStorage.getItem('lastPage');

  const companyOptions = Object.keys(scores).map(function(c) {
    return '<option value="' + c + '"' + (c === selected ? ' selected' : '') + '>' + c + '</option>';
  }).join('');

  const ringOffset = 553 - (overall / 100) * 553;

  const continueBanner = (lastPage && lastPage !== 'dashboard' && PAGE_NAMES[lastPage]) ?
    '<div class="card" style="margin-bottom:16px;padding:14px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid var(--accent);background:var(--bg-card)">' +
    '<span style="font-size:.9rem;color:var(--text-secondary)"><i class="fas fa-history" style="color:var(--accent);margin-right:8px"></i>You were last on <strong style="color:var(--text-primary)">' + PAGE_NAMES[lastPage] + '</strong></span>' +
    '<button class="btn btn-outline" onclick="navigateTo(\'' + lastPage + '\')" style="white-space:nowrap">Continue</button></div>' : '';

  return '<div class="page dashboard-page">' +
    '<div class="page-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">' +
    '<div class="welcome-section"><h1>Welcome back, ' + (user.name || 'Student') + '! 👋</h1>' +
    '<p style="color:var(--text-secondary)">Here\'s your placement snapshot for today.</p></div>' +
    '<span class="streak-badge">' + fa('fa-fire') + ' ' + (stats.streak || 0) + '-day streak</span></div>' +
    continueBanner +

    '<div class="dashboard-grid">' +

    // Readiness meter
    '<div class="card readiness-card">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:8px">' +
    '<h3 style="margin:0">Placement Readiness</h3>' +
    '<label class="dash-select"><span>Target:</span> <select onchange="changeReadinessCompany(this.value)" aria-label="Target company">' + companyOptions + '</select></label></div>' +
    '<div class="readiness-meter">' +
    '<div class="readiness-ring-wrap">' +
    '<svg viewBox="0 0 200 200" class="readiness-svg">' +
    '<defs><linearGradient id="rg" x1="0%" y1="0%" x2="100%" y2="100%">' +
    '<stop offset="0%" stop-color="#6c5ce7"/><stop offset="100%" stop-color="#00cec9"/></linearGradient></defs>' +
    '<circle cx="100" cy="100" r="88" class="ring-bg"/>' +
    '<circle cx="100" cy="100" r="88" class="ring-fill readiness-ring" stroke="url(#rg)" ' +
    'stroke-dasharray="553" stroke-dashoffset="553" data-target="' + ringOffset + '"/></svg>' +
    '<div class="readiness-center"><span class="readiness-pct" data-target="' + overall + '">0</span>' +
    '<span class="readiness-label">Ready for ' + selected + '</span></div></div>' +
    '<div class="readiness-breakdown">' +
    breakdown('Resume', rd.resume) + breakdown('Aptitude', rd.aptitude) +
    breakdown('DSA', rd.dsa) + breakdown('Interview', rd.interview) +
    breakdown('Communication', rd.communication) + '</div></div></div>' +

    // Stats row
    '<div class="stats-row">' +
    statCard('Problems Solved', stats.solved, 'fa-code', 'purple') +
    statCard('Weekly Hours', stats.weeklyHours, 'fa-clock', 'teal') +
    statCard('Study Streak', stats.streak, 'fa-fire', 'pink') +
    statCard('Global Rank', '#' + (stats.rank || '—'), 'fa-trophy', 'green') + '</div>' +

    // Weekly progress chart
    '<div class="card"><div class="card-header"><h3 class="card-title">Weekly Problems Solved</h3></div>' +
    '<div class="chart-container" id="weekly-chart" style="border:none;padding:8px 0 24px;background:none"></div></div>' +

    // Today's goal
    '<div class="card"><div class="card-header"><h3 class="card-title">Today\'s Goals</h3></div>' +
    goalRow('Solve 3 DSA problems', 66) + goalRow('Complete 1 aptitude quiz', 100) + goalRow('30 min mock interview', 20) +
    '</div>' +

    // Upcoming drives
    '<div class="card"><div class="card-header"><h3 class="card-title">Upcoming Drives & Events</h3></div>' +
    (upcoming.length ? upcoming.map(function(e) {
      return '<div class="event-card"><div class="event-color" style="background:' + e.color + '"></div>' +
        '<div class="event-info"><div class="event-title">' + e.title + '</div>' +
        '<div class="event-time">' + formatDate(e.date) + '</div></div>' +
        '<span class="tag">' + e.type + '</span></div>';
    }).join('') : '<p style="color:var(--text-secondary)">No upcoming events.</p>') + '</div>' +

    // Recent activity
    '<div class="card"><div class="card-header"><h3 class="card-title">Recent Activity</h3></div>' +
    (d.activities || []).slice(0, 5).map(function(a) {
      return '<div class="activity-item"><div class="activity-icon" style="background:var(--bg-card)">' + a.icon + '</div>' +
        '<div class="activity-content"><div class="activity-text">' + a.title + '</div>' +
        '<div class="activity-time">' + a.time + '</div></div></div>';
    }).join('') + '</div>' +

    // Mini leaderboard
    '<div class="card"><div class="card-header"><h3 class="card-title">Leaderboard — Top 5</h3>' +
    '<a class="link" style="cursor:pointer;color:var(--accent);font-size:.85rem" onclick="navigateTo(\'leaderboard\')">View all</a></div>' +
    '<ul class="leaderboard-mini">' +
    (d.leaderboard || []).slice(0, 5).map(function(u, i) {
      const cls = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
      return '<li><span class="leaderboard-rank ' + cls + '">' + (i + 1) + '</span>' +
        '<div class="avatar-sm" style="background:' + u.avatar + ';width:32px;height:32px;font-size:.75rem">' + u.initials + '</div>' +
        '<span class="leaderboard-name">' + u.name + '</span>' +
        '<span class="leaderboard-xp">' + u.xp.toLocaleString() + '</span></li>';
    }).join('') + '</ul></div>' +

    '</div></div>';
}

function breakdown(label, value) {
  value = value || 0;
  return '<div class="breakdown-item"><div class="breakdown-header"><span>' + label + '</span><span>' + value + '%</span></div>' +
    progressBar(value) +
    '<button class="btn-sm btn-outline" onclick="improveArea(\'' + label + '\')">Improve</button></div>';
}
function statCard(label, value, icon) {
  const num = typeof value === 'number';
  return '<div class="stat-card"><span class="stat-icon" style="color:var(--accent)">' + fa(icon) + '</span>' +
    '<div class="stat-value"' + (num ? ' data-count="' + value + '"' : '') + '>' + (num ? '0' : value) + '</div>' +
    '<div class="stat-label">' + label + '</div></div>';
}
function goalRow(text, pct) {
  return '<div class="goal-card"><div class="goal-card-header"><span class="goal-card-title">' + text + '</span>' +
    '<span class="goal-card-percent">' + pct + '%</span></div>' + progressBar(pct, pct >= 100 ? 'green' : '') + '</div>';
}
function improveArea(label) {
  const map = { Resume: 'resume-analyzer', Aptitude: 'aptitude', DSA: 'dsa', Interview: 'interview', Communication: 'interview' };
  showToast('Loading your ' + label + ' improvement plan…', 'info');
  setTimeout(function() { navigateTo(map[label] || 'dashboard'); }, 500);
}
function changeReadinessCompany(company) { AppState.dashCompany = company; renderAppPage('dashboard'); initDashboard(); }

function initDashboard() {
  document.querySelectorAll('.readiness-pct').forEach(el => animateNumber(el, parseInt(el.dataset.target), 1400));
  document.querySelectorAll('.stat-value[data-count]').forEach(el => animateNumber(el, parseInt(el.dataset.count), 1400));
  const ring = document.querySelector('.readiness-ring');
  if (ring) setTimeout(() => { ring.setAttribute('stroke-dashoffset', ring.dataset.target); }, 120);
  renderBars('weekly-chart', (getData().analytics || {}).weeklySolved || [5, 8, 3, 12, 10, 15, 7],
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], 'linear-gradient(180deg,#6c5ce7,#a78bfa)');
}

function renderBars(id, data, labels, gradient) {
  const el = document.getElementById(id);
  if (!el) return;
  const max = Math.max.apply(null, data) || 1;
  el.innerHTML = '<div class="bar-chart">' + data.map(function(v, i) {
    return '<div class="bar" style="height:0;background:' + gradient + '" data-h="' + ((v / max) * 100) + '">' +
      '<span class="bar-value">' + v + '</span><span class="bar-label">' + labels[i] + '</span></div>';
  }).join('') + '</div>';
  requestAnimationFrame(() => el.querySelectorAll('.bar').forEach(b => { b.style.height = b.dataset.h + '%'; }));
}

// ── Page: Company Hub ───────────────────────────────────────────────────────
function renderCompany() {
  const d = getData();
  if (AppState.companyDetail) return renderCompanyDetail(AppState.companyDetail);
  const companies = d.companies || [];
  return '<div class="page company-page">' +
    pageHeader('Company Hub', 'Explore ' + companies.length + ' top recruiters, their hiring process & prep tips') +
    '<div class="company-grid">' +
    companies.map(function(c) {
      return '<div class="company-card" role="button" tabindex="0" onclick="showCompanyDetail(\'' + c.id + '\')" onkeydown="if(event.key===\'Enter\')showCompanyDetail(\'' + c.id + '\')">' +
        '<div class="company-card-header"><div class="company-logo" style="background:' + c.color + '22;color:' + c.color + '">' + c.logo + '</div>' +
        '<div><div class="company-name">' + c.name + '</div><div class="company-type">' + c.package + '</div></div></div>' +
        '<div class="company-meta"><span class="difficulty-badge ' + diff(c.difficulty) + '">' + c.difficulty + '</span>' +
        '<span class="tag">' + fa('fa-star') + '&nbsp;' + c.rating + '</span></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
        (c.importantTopics || []).slice(0, 3).map(t => '<span class="tag tag-accent">' + t + '</span>').join('') + '</div>' +
        '<button class="btn btn-outline btn-sm" style="margin-top:16px;width:100%">View Details ' + fa('fa-arrow-right') + '</button></div>';
    }).join('') + '</div></div>';
}
function showCompanyDetail(id) {
  const c = (getData().companies || []).find(x => x.id === id);
  if (!c) return;
  AppState.companyDetail = c;
  swap(document.getElementById('page-container'), renderCompanyDetail(c));
}
function backToCompanies() { AppState.companyDetail = null; renderAppPage('company'); }

function renderCompanyDetail(c) {
  const el = c.eligibilityDetails || {};
  const sal = c.salaryRange || {};
  return '<div class="page company-detail"><button class="btn btn-outline btn-sm" onclick="backToCompanies()" style="margin-bottom:24px">' + fa('fa-arrow-left') + ' Back to Companies</button>' +
    '<div class="company-detail-header"><div class="company-detail-logo" style="background:' + c.color + '22;color:' + c.color + '">' + c.logo + '</div>' +
    '<div><h1 style="font-size:1.8rem;font-weight:800">' + c.name + '</h1>' +
    '<div class="company-meta" style="margin-top:8px"><span class="difficulty-badge ' + diff(c.difficulty) + '">' + c.difficulty + '</span>' +
    '<span class="tag">' + fa('fa-indian-rupee-sign') + '&nbsp;' + c.package + '</span>' +
    '<span class="tag">' + fa('fa-star') + '&nbsp;' + c.rating + ' / 5</span></div></div></div>' +

    '<div class="analytics-grid">' +
    // Hiring process
    '<div class="card" style="grid-column:1/-1"><div class="card-header"><h3 class="card-title">Hiring Process</h3></div>' +
    '<div class="hiring-process">' +
    (c.hiringProcess || []).map(function(s, i) {
      const state = i < 2 ? 'completed' : i === 2 ? '' : 'pending';
      return '<div class="hiring-step"><span class="hiring-step-dot ' + state + '"></span>' +
        '<div class="hiring-step-title">' + fa(s.icon) + '&nbsp; ' + s.step + '</div>' +
        '<div class="hiring-step-desc">' + s.desc + '</div></div>';
    }).join('') + '</div></div>' +

    // Eligibility
    '<div class="card"><div class="card-header"><h3 class="card-title">Eligibility</h3></div>' +
    '<p style="color:var(--text-secondary);margin-bottom:12px">' + (c.eligibility || '') + '</p>' +
    infoRow('Degree', el.degree) + infoRow('Percentage', el.percentage) +
    infoRow('Backlogs', el.backlogs) + infoRow('Branches', el.branches) + '</div>' +

    // Salary
    '<div class="card"><div class="card-header"><h3 class="card-title">Salary Range</h3></div>' +
    infoRow('Freshers', sal.freshers) + infoRow('Experienced', sal.experienced) +
    '<div style="margin-top:12px" class="tag tag-accent">CTC: ' + c.package + '</div></div>' +

    // Important topics
    '<div class="card"><div class="card-header"><h3 class="card-title">Important Topics</h3></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px">' +
    (c.importantTopics || []).map(t => '<span class="skill-tag">' + t + '</span>').join('') + '</div></div>' +

    // Top questions
    '<div class="card" style="grid-column:1/-1"><div class="card-header"><h3 class="card-title">Frequently Asked Questions</h3></div>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px">' +
    (c.topQuestions || []).map(q => '<div class="suggestion-item"><span class="suggestion-severity low"></span><span>' + q + '</span></div>').join('') + '</div></div>' +

    // Prep tips
    '<div class="card" style="grid-column:1/-1"><div class="card-header"><h3 class="card-title">Preparation Tips</h3></div>' +
    (c.prepTips || []).map(t => '<div class="suggestion-item">' + fa('fa-lightbulb', 'tip-icon') + '<span>' + t + '</span></div>').join('') + '</div>' +

    '</div></div>';
}
function infoRow(k, v) {
  if (!v) return '';
  return '<div class="setting-item" style="padding:10px 0"><span class="setting-label" style="margin:0">' + k + '</span><span style="color:var(--text-secondary)">' + v + '</span></div>';
}

// ── Page: Aptitude Arena ────────────────────────────────────────────────────
const APT_META = {
  quant: { name: 'Quantitative Aptitude', icon: 'fa-square-root-variable', color: '#6c5ce7', desc: 'Numbers, algebra, arithmetic' },
  logical: { name: 'Logical Reasoning', icon: 'fa-puzzle-piece', color: '#00cec9', desc: 'Patterns, sequences, puzzles' },
  verbal: { name: 'Verbal Ability', icon: 'fa-book-open', color: '#fd79a8', desc: 'Grammar, vocabulary, comprehension' },
  di: { name: 'Data Interpretation', icon: 'fa-chart-pie', color: '#fdcb6e', desc: 'Charts, tables, graphs' }
};

function renderAptitude() {
  if (AppState.quizState) return renderQuiz();
  const q = getData().aptitudeQuestions || {};
  return '<div class="page aptitude-page">' +
    pageHeader('Aptitude Arena', 'Timed practice with instant explanations across 4 categories') +
    '<div class="company-grid">' +
    Object.keys(APT_META).map(function(key) {
      const m = APT_META[key];
      const count = (q[key] || []).length;
      return '<div class="category-card" role="button" tabindex="0" onclick="startQuiz(\'' + key + '\')" onkeydown="if(event.key===\'Enter\')startQuiz(\'' + key + '\')">' +
        '<div class="category-icon" style="background:' + m.color + '22;color:' + m.color + '">' + fa(m.icon) + '</div>' +
        '<div class="category-name">' + m.name + '</div>' +
        '<div class="category-count">' + count + ' questions · ' + m.desc + '</div>' +
        '<button class="btn btn-primary btn-sm" style="margin-top:16px">Start Quiz</button></div>';
    }).join('') + '</div></div>';
}

function startQuiz(categoryId) {
  const questions = (getData().aptitudeQuestions || {})[categoryId] || [];
  if (!questions.length) { showToast('No questions available', 'error'); return; }
  AppState.quizState = {
    category: categoryId, questions: questions, current: 0, answers: [], score: 0,
    timeLeft: questions.length * 60, total: questions.length * 60, startTime: Date.now(), answered: false
  };
  swap(document.getElementById('page-container'), renderQuiz());
  startQuizTimer();
}

function renderQuiz() {
  const qs = AppState.quizState;
  if (!qs) return '';
  if (qs.current >= qs.questions.length) return renderQuizResults();
  const q = qs.questions[qs.current];
  const pct = (qs.current / qs.questions.length) * 100;
  return '<div class="page quiz-container">' +
    '<div class="quiz-header"><div class="quiz-progress">' +
    '<div class="quiz-progress-bar"><div class="quiz-progress-fill" style="width:' + pct + '%"></div></div>' +
    '<span class="quiz-progress-text">' + (qs.current + 1) + ' / ' + qs.questions.length + '</span></div>' +
    '<div class="quiz-progress-text" id="quiz-timer">' + fa('fa-clock') + ' ' + fmtTime(qs.timeLeft) + '</div></div>' +

    '<div class="question-card"><div class="question-number">' + APT_META[qs.category].name +
    ' · <span class="difficulty-badge ' + diff(q.difficulty) + '">' + q.difficulty + '</span> · ' + (q.topic || '') + '</div>' +
    '<div class="question-text">' + q.question + '</div>' +
    '<div class="options-list">' +
    q.options.map(function(opt, i) {
      let cls = 'option';
      if (qs.answered) { if (i === q.correct) cls += ' correct'; else if (qs.answers[qs.current] === i) cls += ' incorrect'; }
      else if (qs.answers[qs.current] === i) cls += ' selected';
      return '<button class="' + cls + '" onclick="selectAnswer(' + i + ')"' + (qs.answered ? ' disabled' : '') + '>' +
        '<span class="option-marker">' + 'ABCD'[i] + '</span><span>' + opt + '</span></button>';
    }).join('') + '</div>' +
    (qs.answered ? '<div class="suggestion-item" style="margin-top:20px"><span class="suggestion-severity ' +
      (qs.answers[qs.current] === q.correct ? 'low' : 'high') + '"></span><div class="suggestion-content">' +
      '<div class="suggestion-title">' + (qs.answers[qs.current] === q.correct ? 'Correct!' : 'Explanation') + '</div>' +
      '<div class="suggestion-desc">' + q.explanation + '</div></div></div>' +
      '<button class="btn btn-primary" style="margin-top:20px" onclick="nextQuestion()">' +
      (qs.current < qs.questions.length - 1 ? 'Next Question ' + fa('fa-arrow-right') : 'View Results') + '</button>' : '') +
    '</div></div>';
}
function selectAnswer(i) {
  const qs = AppState.quizState;
  if (!qs || qs.answered) return;
  qs.answers[qs.current] = i; qs.answered = true;
  if (i === qs.questions[qs.current].correct) qs.score++;
  document.getElementById('page-container').innerHTML = renderQuiz();
}
function nextQuestion() {
  const qs = AppState.quizState;
  qs.current++; qs.answered = false;
  swap(document.getElementById('page-container'), renderQuiz());
}
function startQuizTimer() {
  clearInterval(AppState.quizTimer);
  AppState.quizTimer = setInterval(function() {
    const qs = AppState.quizState;
    if (!qs) { clearInterval(AppState.quizTimer); return; }
    qs.timeLeft--;
    const t = document.getElementById('quiz-timer');
    if (t) t.innerHTML = fa('fa-clock') + ' ' + fmtTime(qs.timeLeft);
    if (qs.timeLeft <= 0) { clearInterval(AppState.quizTimer); qs.current = qs.questions.length; swap(document.getElementById('page-container'), renderQuiz()); }
  }, 1000);
}
function fmtTime(s) { const m = Math.floor(s / 60); const sec = s % 60; return m + ':' + (sec < 10 ? '0' : '') + sec; }

function renderQuizResults() {
  const qs = AppState.quizState;
  clearInterval(AppState.quizTimer);
  const total = qs.questions.length, correct = qs.score;
  const accuracy = Math.round((correct / total) * 100);
  const timeTaken = Math.round((Date.now() - qs.startTime) / 1000);
  return '<div class="page"><div class="quiz-result">' +
    '<div class="quiz-result-score">' + accuracy + '%</div>' +
    '<div class="quiz-result-label">' + (accuracy >= 80 ? 'Excellent work! 🎉' : accuracy >= 50 ? 'Good effort — keep practising!' : 'Keep going, you\'ll improve!') + '</div>' +
    '<div class="quiz-result-stats">' +
    '<div class="quiz-result-stat"><div class="quiz-result-stat-value">' + correct + '/' + total + '</div><div class="quiz-result-stat-label">Correct</div></div>' +
    '<div class="quiz-result-stat"><div class="quiz-result-stat-value">' + fmtTime(timeTaken) + '</div><div class="quiz-result-stat-label">Time</div></div>' +
    '<div class="quiz-result-stat"><div class="quiz-result-stat-value">+' + (correct * 10) + '</div><div class="quiz-result-stat-label">XP Earned</div></div></div>' +
    '<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">' +
    '<button class="btn btn-primary" onclick="startQuiz(\'' + qs.category + '\')">Try Again</button>' +
    '<button class="btn btn-outline" onclick="AppState.quizState=null;renderAppPage(\'aptitude\')">Back to Categories</button></div></div></div>';
}
function initAptitude() { if (AppState.quizState && AppState.quizState.current < AppState.quizState.questions.length) startQuizTimer(); }

// ── Page: DSA Tracker ───────────────────────────────────────────────────────
function renderDSA() {
  const topics = getData().dsaTopics || [];
  const totalProblems = topics.reduce((a, t) => a + t.totalProblems, 0);
  const totalSolved = topics.reduce((a, t) => a + t.solved, 0);
  const pct = totalProblems ? Math.round((totalSolved / totalProblems) * 100) : 0;

  return '<div class="page dsa-page">' +
    pageHeader('DSA Tracker', 'Master data structures & algorithms topic by topic') +
    '<div class="card" style="display:flex;align-items:center;gap:40px;flex-wrap:wrap;margin-bottom:28px">' +
    scoreRing(pct, 150, 'Solved') +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:20px;flex:1;min-width:240px">' +
    dsaStat(totalSolved, 'Problems Solved') + dsaStat(totalProblems, 'Total Problems') +
    dsaStat(topics.length, 'Topics') + dsaStat(topics.filter(t => t.solved >= t.totalProblems).length, 'Completed') +
    '</div></div>' +
    '<div class="analytics-grid">' +
    topics.map(function(t) {
      const p = Math.round((t.solved / t.totalProblems) * 100);
      const status = t.solved >= t.totalProblems ? 'done' : (t.status || 'in-progress');
      const expanded = AppState.expandedTopics[t.id];
      return '<div class="topic-card">' +
        '<div class="topic-card-header"><div style="display:flex;align-items:center;gap:12px">' +
        '<div class="metric-icon" style="background:rgba(108,92,231,0.15);color:var(--accent)">' + fa(t.icon) + '</div>' +
        '<div><div class="topic-card-title">' + t.name + '</div>' +
        '<div class="topic-card-count">' + t.solved + ' / ' + t.totalProblems + ' · ' + t.timeSpent + '</div></div></div>' +
        '<span class="status-badge ' + status + '">' + status.replace('-', ' ') + '</span></div>' +
        progressBar(p, 'green') +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px">' +
        '<span class="difficulty-badge ' + diff(t.difficulty) + '">' + t.difficulty + '</span>' +
        '<button class="btn-sm btn-outline" onclick="toggleTopic(\'' + t.id + '\')">' + (expanded ? 'Hide' : 'View') + ' Problems</button></div>' +
        (expanded ? '<div class="problem-list">' + (t.problems || []).map(function(pr, idx) {
          return '<div class="problem-item" onclick="toggleProblem(\'' + t.id + '\',' + idx + ')">' +
            '<span class="problem-check' + (pr.done ? ' done' : '') + '">' + (pr.done ? fa('fa-check') : '') + '</span>' +
            '<span class="problem-name' + (pr.done ? ' done' : '') + '">' + pr.name + '</span>' +
            '<span class="difficulty-badge ' + diff(pr.difficulty) + '">' + pr.difficulty + '</span></div>';
        }).join('') + '</div>' : '') +
        '</div>';
    }).join('') + '</div></div>';
}
function dsaStat(v, l) {
  return '<div style="text-align:center"><div style="font-size:1.8rem;font-weight:800" data-count="' + v + '">0</div>' +
    '<div style="font-size:.8rem;color:var(--text-secondary)">' + l + '</div></div>';
}
function toggleTopic(id) { AppState.expandedTopics[id] = !AppState.expandedTopics[id]; renderAppPage('dsa'); initDSA(); }
function toggleProblem(topicId, idx) {
  const t = (getData().dsaTopics || []).find(x => x.id === topicId);
  if (!t || !t.problems[idx]) return;
  const pr = t.problems[idx];
  pr.done = !pr.done;
  t.solved = Math.max(0, Math.min(t.totalProblems, t.solved + (pr.done ? 1 : -1)));
  renderAppPage('dsa'); initDSA();
  showToast(pr.name + (pr.done ? ' marked solved ✓' : ' marked unsolved'), pr.done ? 'success' : 'info');
}
function initDSA() { document.querySelectorAll('[data-count]').forEach(el => animateNumber(el, parseInt(el.dataset.count), 1000)); }

// ── Page: Resume Analyzer ───────────────────────────────────────────────────
function renderResumeAnalyzer() {
  if (AppState.resumeAnalysisDone) return renderAnalysisResults();
  return '<div class="page resume-analyzer-page">' +
    pageHeader('Resume Analyzer', 'Upload your resume for instant AI-powered feedback') +
    '<div class="upload-zone" id="upload-zone" role="button" tabindex="0" aria-label="Upload resume">' +
    '<div class="upload-zone-icon">' + fa('fa-cloud-arrow-up') + '</div>' +
    '<div class="upload-zone-text" id="upload-text">Drag & drop your resume here</div>' +
    '<div class="upload-zone-hint">or click to browse — PDF, DOCX (max 5MB)</div>' +
    '<input type="file" id="resume-file" accept=".pdf,.docx,.doc" hidden></div>' +
    '<button class="btn btn-primary" id="analyze-btn" style="margin-top:24px" onclick="analyzeResume()" disabled>Analyze Resume</button>' +
    '</div>';
}
function initResumeAnalyzer() {
  const zone = document.getElementById('upload-zone');
  const input = document.getElementById('resume-file');
  const btn = document.getElementById('analyze-btn');
  if (!zone || !input) return;
  const onFile = function() {
    if (!input.files.length) return;
    AppState.resumeUploaded = true;
    document.getElementById('upload-text').innerHTML = fa('fa-file-circle-check') + ' ' + input.files[0].name;
    if (btn) btn.disabled = false;
  };
  zone.addEventListener('click', () => input.click());
  zone.addEventListener('keydown', e => { if (e.key === 'Enter') input.click(); });
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files.length) { input.files = e.dataTransfer.files; onFile(); } });
  input.addEventListener('change', onFile);
}
function analyzeResume() {
  const btn = document.getElementById('analyze-btn');
  if (btn) { btn.innerHTML = 'Analyzing… ' + fa('fa-spinner', 'fa-spin'); btn.disabled = true; }
  setTimeout(function() {
    AppState.resumeAnalysisDone = true;
    swap(document.getElementById('page-container'), renderAnalysisResults());
    showToast('Resume analysis complete!', 'success');
  }, 1600);
}
function renderAnalysisResults() {
  const r = getData().resumeAnalysis || {};
  const sections = r.sections || {};
  return '<div class="page">' +
    pageHeader('Resume Analysis', 'AI insights & ATS compatibility',
      '<button class="btn btn-outline" onclick="AppState.resumeAnalysisDone=false;AppState.resumeUploaded=false;renderAppPage(\'resume-analyzer\')">Analyze Another</button>') +
    '<div class="analysis-results">' +
    '<div class="card" style="text-align:center">' + scoreRing(r.score || 0, 160, 'Overall') +
    '<div class="tag tag-accent" style="margin-top:8px">Grade ' + (r.overallGrade || '—') + '</div></div>' +
    '<div class="card" style="text-align:center">' + scoreRing(r.atsScore || 0, 160, 'ATS Score') +
    '<p style="color:var(--text-secondary);margin-top:8px;font-size:.85rem">Applicant Tracking System compatibility</p></div>' +

    '<div class="card"><div class="card-header"><h3 class="card-title">Section Scores</h3></div>' +
    Object.keys(sections).map(function(k) {
      const s = sections[k];
      return '<div class="skill-bar"><div class="skill-bar-header"><span style="text-transform:capitalize">' + k + '</span><span>' + s.score + '%</span></div>' +
        progressBar(s.score) + '</div>';
    }).join('') + '</div>' +

    '<div class="card"><div class="card-header"><h3 class="card-title">Missing Skills</h3></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px">' +
    (r.missingSkills || []).map(s => '<span class="skill-tag" style="border-color:var(--warning);color:var(--warning)">' + fa('fa-plus') + ' ' + s + '</span>').join('') + '</div></div>' +

    '<div class="card"><div class="card-header"><h3 class="card-title">Recommended Keywords</h3></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px">' +
    (r.keywordSuggestions || []).map(s => '<span class="skill-tag" style="border-color:var(--success);color:var(--success)">' + s + '</span>').join('') + '</div></div>' +

    '<div class="card" style="grid-column:1/-1"><div class="card-header"><h3 class="card-title">Grammar & Wording Suggestions</h3></div>' +
    (r.grammarSuggestions || []).map(function(g) {
      return '<div class="suggestion-item"><span class="suggestion-severity ' + (g.severity === 'warning' ? 'medium' : 'low') + '"></span>' +
        '<div class="suggestion-content"><div class="suggestion-title">' + fa('fa-quote-left') + ' ' + g.text + '</div>' +
        '<div class="suggestion-desc">' + fa('fa-arrow-right') + ' ' + g.suggestion + '</div></div></div>';
    }).join('') + '</div>' +

    '<div class="card" style="grid-column:1/-1"><div class="card-header"><h3 class="card-title">Top Improvements</h3></div>' +
    (r.improvements || []).map(i => '<div class="suggestion-item">' + fa('fa-circle-check', 'tip-icon') + '<span>' + i + '</span></div>').join('') + '</div>' +
    '</div></div>';
}

// ── Page: Resume Builder ────────────────────────────────────────────────────
function renderResumeBuilder() {
  const templates = getData().resumeTemplates || [];
  return '<div class="page resume-builder-page">' +
    pageHeader('Resume Builder', 'Build an ATS-friendly resume with a live preview',
      '<button class="btn btn-primary" onclick="showToast(\'Resume exported as PDF!\',\'success\')">' + fa('fa-download') + ' Download PDF</button>') +
    '<div class="builder-layout">' +
    '<div class="builder-sidebar">' +
    '<div class="card"><h3 class="card-title" style="margin-bottom:16px">Template</h3>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
    templates.map(function(t) {
      return '<div class="template-card' + (AppState.selectedTemplate === t.id ? ' selected' : '') + '" onclick="selectTemplate(\'' + t.id + '\')">' +
        '<div class="template-preview" style="background:linear-gradient(135deg,' + t.color + '33,' + t.color + '11);color:' + t.color + '">' + fa('fa-file-lines') + '</div>' +
        '<div class="template-name">' + t.name + '</div><div class="template-desc">' + t.description + '</div></div>';
    }).join('') + '</div></div>' +
    '<div class="card"><h3 class="card-title" style="margin-bottom:16px">Details</h3>' +
    field('rb-name', 'Full Name', 'John Doe') + field('rb-role', 'Professional Title', 'Software Engineer') +
    field('rb-email', 'Email', 'john@college.edu') + field('rb-phone', 'Phone', '+91 98765 43210') +
    field('rb-summary', 'Summary', 'Passionate CS student…', true) +
    field('rb-skills', 'Skills (comma separated)', 'Java, React, SQL, DSA') +
    '</div></div>' +
    '<div class="resume-preview" id="resume-preview">' + resumePreviewHTML() + '</div>' +
    '</div></div>';
}
function field(id, label, placeholder, area) {
  const tag = area ? '<textarea id="' + id + '" class="form-textarea" rows="3" placeholder="' + placeholder + '" oninput="updatePreview()"></textarea>'
    : '<input id="' + id + '" class="form-input" placeholder="' + placeholder + '" oninput="updatePreview()">';
  return '<div class="form-group"><label for="' + id + '">' + label + '</label>' + tag + '</div>';
}
function val(id, fallback) { const el = document.getElementById(id); return (el && el.value.trim()) || fallback; }
function resumePreviewHTML() {
  const name = val('rb-name', 'Your Name'), role = val('rb-role', 'Professional Title');
  const email = val('rb-email', 'you@email.com'), phone = val('rb-phone', '+91 00000 00000');
  const summary = val('rb-summary', 'A short professional summary highlighting your strengths and career goals.');
  const skills = val('rb-skills', 'Skill 1, Skill 2, Skill 3').split(',').map(s => s.trim()).filter(Boolean);
  return '<h1>' + name + '</h1><p style="color:#6c5ce7;font-weight:600">' + role + '</p>' +
    '<p>' + email + ' · ' + phone + '</p>' +
    '<h2>Summary</h2><p>' + summary + '</p>' +
    '<h2>Skills</h2><p>' + skills.map(s => '<span style="display:inline-block;background:#6c5ce711;color:#6c5ce7;padding:2px 10px;border-radius:6px;margin:2px;font-size:.8rem">' + s + '</span>').join('') + '</p>' +
    '<h2>Education</h2><p><strong>B.Tech Computer Science</strong><br>Your University · 2022 – 2026</p>' +
    '<h2>Experience</h2><p><strong>Software Engineering Intern</strong><br>Add your experience details here.</p>';
}
function selectTemplate(id) { AppState.selectedTemplate = id; renderAppPage('resume-builder'); showToast('Template "' + id + '" selected', 'info'); }
function updatePreview() { const p = document.getElementById('resume-preview'); if (p) p.innerHTML = resumePreviewHTML(); }

// ── Page: Mock Interview ─────────────────────────────────────────────────────
const INT_CATS = [
  { id: 'hr', name: 'HR Interview', icon: 'fa-user-tie', color: '#6c5ce7' },
  { id: 'java', name: 'Technical — Java', icon: 'fa-mug-hot', color: '#e17055' },
  { id: 'python', name: 'Technical — Python', icon: 'fa-python', color: '#00cec9', brand: true },
  { id: 'webdev', name: 'Technical — Web Dev', icon: 'fa-globe', color: '#fd79a8' }
];
function renderInterview() {
  if (AppState.interviewState) return renderChat();
  return '<div class="page interview-page">' +
    pageHeader('Mock Interview', 'Practice with an AI interviewer and get scored feedback') +
    '<div class="company-grid">' +
    INT_CATS.map(function(c) {
      const icon = c.brand ? '<i class="fab ' + c.icon + '" aria-hidden="true"></i>' : fa(c.icon);
      return '<div class="category-card" role="button" tabindex="0" onclick="startInterview(\'' + c.id + '\')" onkeydown="if(event.key===\'Enter\')startInterview(\'' + c.id + '\')">' +
        '<div class="category-icon" style="background:' + c.color + '22;color:' + c.color + '">' + icon + '</div>' +
        '<div class="category-name">' + c.name + '</div>' +
        '<div class="category-count">Real questions · AI feedback</div>' +
        '<button class="btn btn-primary btn-sm" style="margin-top:16px">Start Session</button></div>';
    }).join('') + '</div></div>';
}
function getInterviewQuestions(id) {
  const iq = getData().interviewQuestions || {};
  const list = id === 'hr' ? (iq.hr || []) : ((iq.technical || {})[id] || []);
  return list.map(q => q.question);
}
function startInterview(id) {
  const questions = getInterviewQuestions(id);
  if (!questions.length) { showToast('No questions available', 'error'); return; }
  AppState.interviewState = {
    category: id, questions: questions, current: 0,
    messages: [{ role: 'ai', text: 'Hi! I\'ll be your interviewer today. Take your time and answer naturally.\n\n' + questions[0] }],
    responses: []
  };
  swap(document.getElementById('page-container'), renderChat());
  scrollChat();
}
function renderChat() {
  const s = AppState.interviewState;
  if (!s) return '';
  if (s.current >= s.questions.length) return renderInterviewResults();
  const catName = (INT_CATS.find(c => c.id === s.category) || {}).name || 'Interview';
  return '<div class="page"><div class="page-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">' +
    '<div><h1 style="font-size:1.4rem;font-weight:800">' + catName + '</h1>' +
    '<p style="color:var(--text-secondary)">Question ' + (s.current + 1) + ' of ' + s.questions.length + '</p></div>' +
    '<button class="btn btn-outline btn-sm" onclick="endInterview()">End Session</button></div>' +
    '<div class="chat-container card" style="padding:0">' +
    '<div class="chat-messages" id="chat-messages">' +
    s.messages.map(function(m) {
      if (m.typing) return '<div class="message ai"><div class="message-avatar">' + fa('fa-robot') + '</div><div class="chat-typing"><span></span><span></span><span></span></div></div>';
      return '<div class="message ' + m.role + '"><div class="message-avatar">' + (m.role === 'ai' ? fa('fa-robot') : (getData().user || {}).initials || 'U') + '</div>' +
        '<div class="message-bubble">' + m.text.replace(/\n/g, '<br>') + '</div></div>';
    }).join('') + '</div>' +
    '<div class="chat-input"><input id="chat-input" placeholder="Type your answer…" aria-label="Your answer" onkeydown="if(event.key===\'Enter\')sendAnswer()">' +
    '<button class="btn btn-primary" onclick="sendAnswer()">' + fa('fa-paper-plane') + '</button></div></div></div>';
}
function sendAnswer() {
  const input = document.getElementById('chat-input');
  const s = AppState.interviewState;
  if (!input || !s || !input.value.trim()) return;
  const answer = input.value.trim();
  s.messages.push({ role: 'user', text: answer });
  s.responses.push(answer);
  input.value = '';
  s.messages.push({ role: 'ai', typing: true });
  document.getElementById('page-container').innerHTML = renderChat();
  scrollChat();
  clearTimeout(AppState.interviewTimer);
  AppState.interviewTimer = setTimeout(function() {
    s.messages.pop();
    s.current++;
    const acks = ['Great, thanks for sharing.', 'Good answer — I like the structure.', 'Interesting, that shows real insight.', 'Nice. Let\'s continue.'];
    const ack = acks[s.current % acks.length];
    if (s.current < s.questions.length) s.messages.push({ role: 'ai', text: ack + '\n\n' + s.questions[s.current] });
    else s.messages.push({ role: 'ai', text: ack + '\n\nThat wraps up our session. Generating your feedback…' });
    document.getElementById('page-container').innerHTML = renderChat();
    scrollChat();
    if (s.current >= s.questions.length) setTimeout(() => swap(document.getElementById('page-container'), renderChat()), 1200);
  }, 1300);
}
function scrollChat() { setTimeout(function() { const el = document.getElementById('chat-messages'); if (el) el.scrollTop = el.scrollHeight; }, 60); }
function endInterview() { const s = AppState.interviewState; if (s) { s.current = s.questions.length; swap(document.getElementById('page-container'), renderChat()); } }
function renderInterviewResults() {
  const s = AppState.interviewState;
  const answered = s.responses.length;
  const base = Math.min(95, 55 + answered * 6);
  const confidence = Math.min(98, base + 5), communication = Math.max(50, base - 3), content = base;
  const overall = Math.round((confidence + communication + content) / 3);
  return '<div class="page"><div class="quiz-result">' +
    '<h2 style="font-size:1.6rem;font-weight:800;margin-bottom:8px">Interview Summary</h2>' +
    '<p class="quiz-result-label">You answered ' + answered + ' question' + (answered === 1 ? '' : 's') + '. Here\'s your feedback.</p>' +
    '<div style="display:flex;justify-content:center;margin-bottom:24px">' + scoreRing(overall, 160, 'Overall') + '</div>' +
    '<div class="interview-scores" style="max-width:640px;margin:0 auto 32px">' +
    iScore('Confidence', confidence) + iScore('Communication', communication) + iScore('Content', content) + '</div>' +
    '<div class="card" style="text-align:left;max-width:640px;margin:0 auto 28px"><h3 class="card-title" style="margin-bottom:12px">Tips to Improve</h3>' +
    ['Use the STAR method (Situation, Task, Action, Result) for behavioural questions.',
     'Quantify your impact with numbers and metrics wherever possible.',
     'Keep answers concise — aim for 60–90 seconds per question.'].map(t => '<div class="suggestion-item">' + fa('fa-lightbulb', 'tip-icon') + '<span>' + t + '</span></div>').join('') + '</div>' +
    '<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">' +
    '<button class="btn btn-primary" onclick="startInterview(\'' + s.category + '\')">Practice Again</button>' +
    '<button class="btn btn-outline" onclick="AppState.interviewState=null;renderAppPage(\'interview\')">Back</button></div></div></div>';
}
function iScore(label, v) {
  return '<div class="interview-score-card"><div class="interview-score-value" style="color:' + ringColor(v) + '">' + v + '</div>' +
    '<div class="interview-score-label">' + label + '</div></div>';
}
function initInterview() {}

// ── Page: Coding Contest ─────────────────────────────────────────────────────
function renderContest() {
  const contests = getData().codingContests || [];
  return '<div class="page contest-page">' +
    pageHeader('Coding Contests', 'Compete, climb the ranks and earn XP') +
    '<div class="analytics-grid">' +
    contests.map(function(c) {
      const st = c.status === 'upcoming' ? 'upcoming' : c.status === 'active' ? 'live' : 'ended';
      const stLabel = st === 'live' ? 'Live' : st.charAt(0).toUpperCase() + st.slice(1);
      const btn = c.status === 'upcoming'
        ? '<button class="btn btn-primary" onclick="showToast(\'Registered! We\\\'ll remind you.\',\'success\')">Register</button>'
        : c.status === 'active'
          ? '<button class="btn btn-primary" onclick="showToast(\'Joining contest…\',\'info\')">Join Now</button>'
          : '<button class="btn btn-outline" onclick="showToast(\'Loading results…\',\'info\')">View Results</button>';
      return '<div class="contest-card"><div class="contest-card-header"><div class="contest-card-title">' + c.title + '</div>' +
        '<span class="contest-status ' + st + '">' + stLabel + '</span></div>' +
        '<div class="contest-meta" style="flex-wrap:wrap"><span>' + fa('fa-calendar') + ' ' + formatDate(c.date) + '</span>' +
        '<span>' + fa('fa-clock') + ' ' + c.time + '</span><span>' + fa('fa-hourglass-half') + ' ' + c.duration + '</span>' +
        '<span>' + fa('fa-users') + ' ' + c.participants + '</span></div>' +
        '<div style="margin:16px 0;display:flex;gap:8px;flex-wrap:wrap">' +
        '<span class="difficulty-badge ' + diff(c.difficulty) + '">' + c.difficulty + '</span>' +
        '<span class="tag tag-accent">' + fa('fa-gift') + ' ' + c.prize + '</span></div>' + btn + '</div>';
    }).join('') + '</div>' +
    '<div class="card" style="margin-top:28px"><div class="card-header"><h3 class="card-title">Your Recent Results</h3></div>' +
    '<div style="overflow-x:auto"><table class="leaderboard-table"><thead><tr><th>Contest</th><th>Date</th><th>Rank</th><th>Score</th></tr></thead><tbody>' +
    '<tr><td>DSA Sprint #11</td><td>Jul 07, 2026</td><td><span class="rank-badge silver">12</span></td><td>850</td></tr>' +
    '<tr><td>Weekly Challenge #11</td><td>Jul 01, 2026</td><td><span class="rank-badge bronze">8</span></td><td>920</td></tr>' +
    '<tr><td>Monthly Grand — June</td><td>Jun 28, 2026</td><td>#28</td><td>720</td></tr>' +
    '</tbody></table></div></div></div>';
}

// ── Page: Calendar ───────────────────────────────────────────────────────────
function renderCalendar() {
  const events = getData().calendar || [];
  const year = AppState.calendarYear, month = AppState.calendarMonth;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = new Date(year, month).toLocaleString('default', { month: 'long' });
  const today = new Date();
  const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  let cells = labels.map(l => '<div class="calendar-day-label">' + l + '</div>').join('');
  for (let i = 0; i < firstDay; i++) cells += '<div class="calendar-day other-month"></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    const dayEvents = events.filter(e => e.date === ds);
    const isToday = today.getDate() === d && today.getMonth() === month && today.getFullYear() === year;
    cells += '<div class="calendar-day' + (isToday ? ' today' : '') + '"' +
      (dayEvents.length ? ' title="' + dayEvents.map(e => e.title).join(', ') + '"' : '') + '>' + d +
      dayEvents.map(e => '<span class="event-dot" style="background:' + e.color + '"></span>').join('') + '</div>';
  }
  const upcoming = events.filter(e => new Date(e.date) >= new Date('2026-07-18')).sort((a, b) => new Date(a.date) - new Date(b.date));

  return '<div class="page calendar-page">' +
    pageHeader('Calendar', 'Track drives, hackathons, deadlines & workshops') +
    '<div class="analytics-grid" style="grid-template-columns:2fr 1fr">' +
    '<div class="card"><div class="calendar-header"><h3>' + monthName + ' ' + year + '</h3>' +
    '<div class="calendar-nav"><button class="btn-sm btn-outline" onclick="changeMonth(-1)" aria-label="Previous month">' + fa('fa-chevron-left') + '</button>' +
    '<button class="btn-sm btn-outline" onclick="changeMonth(1)" aria-label="Next month">' + fa('fa-chevron-right') + '</button></div></div>' +
    '<div class="calendar-grid">' + cells + '</div></div>' +
    '<div class="card"><div class="card-header"><h3 class="card-title">Upcoming</h3></div>' +
    (upcoming.length ? upcoming.map(function(e) {
      return '<div class="event-card"><div class="event-color" style="background:' + e.color + '"></div>' +
        '<div class="event-info"><div class="event-title">' + e.title + '</div>' +
        '<div class="event-time">' + formatDate(e.date) + (e.company ? ' · ' + e.company : '') + '</div></div>' +
        '<span class="tag">' + e.type + '</span></div>';
    }).join('') : '<p style="color:var(--text-secondary)">No upcoming events.</p>') + '</div></div></div>';
}
function changeMonth(delta) {
  AppState.calendarMonth += delta;
  if (AppState.calendarMonth > 11) { AppState.calendarMonth = 0; AppState.calendarYear++; }
  if (AppState.calendarMonth < 0) { AppState.calendarMonth = 11; AppState.calendarYear--; }
  renderAppPage('calendar');
}

// ── Page: Resources ──────────────────────────────────────────────────────────
function renderResources() {
  const resources = getData().resources || [];
  const cats = ['All'].concat(Array.from(new Set(resources.map(r => r.category))));
  const filtered = AppState.resourceFilter === 'All' ? resources : resources.filter(r => r.category === AppState.resourceFilter);
  const colors = { video: '#e17055', pdf: '#6c5ce7', notes: '#00cec9', roadmap: '#fdcb6e', cheatsheet: '#fd79a8' };
  return '<div class="page resources-page">' +
    pageHeader('Resources', 'Curated learning material for every stage of prep') +
    '<div class="category-filter">' +
    cats.map(f => '<button class="category-pill' + (AppState.resourceFilter === f ? ' active' : '') + '" onclick="filterResources(\'' + f + '\')">' + f + '</button>').join('') + '</div>' +
    '<div class="resource-grid">' +
    filtered.map(function(r) {
      const col = colors[r.type] || '#6c5ce7';
      return '<div class="resource-card" onclick="showToast(\'Opening ' + r.title.replace(/'/g, '') + '…\',\'info\')">' +
        '<div class="resource-card-icon" style="background:' + col + '22;color:' + col + '">' + fa(r.icon) + '</div>' +
        '<div class="resource-card-title">' + r.title + '</div>' +
        '<div class="resource-card-desc">' + r.category + ' · ' + r.type + '</div>' +
        '<div class="resource-card-meta"><span>' + fa('fa-clock') + ' ' + r.duration + '</span>' +
        '<span style="color:var(--accent)">' + fa('fa-arrow-right') + ' Open</span></div></div>';
    }).join('') + '</div></div>';
}
function filterResources(f) { AppState.resourceFilter = f; renderAppPage('resources'); }

// ── Page: Community ──────────────────────────────────────────────────────────
function renderCommunity() {
  let posts = (getData().community || []).slice();
  if (AppState.communitySort === 'popular') posts.sort((a, b) => b.votes - a.votes);
  else if (AppState.communitySort === 'unanswered') posts.sort((a, b) => a.answers - b.answers);
  const pinned = posts.filter(p => p.pinned), regular = posts.filter(p => !p.pinned);
  return '<div class="page community-page">' +
    pageHeader('Community', 'Learn from peers, share experiences, ask questions',
      '<button class="btn btn-primary" onclick="showToast(\'Post editor coming soon!\',\'info\')">' + fa('fa-plus') + ' New Post</button>') +
    '<div class="category-filter">' +
    ['recent', 'popular', 'unanswered'].map(s => '<button class="category-pill' + (AppState.communitySort === s ? ' active' : '') + '" onclick="sortCommunity(\'' + s + '\')">' + s.charAt(0).toUpperCase() + s.slice(1) + '</button>').join('') + '</div>' +
    pinned.concat(regular).map(renderPost).join('') + '</div>';
}
function renderPost(p) {
  return '<div class="forum-post">' + (p.pinned ? '<span class="post-tag">' + fa('fa-thumbtack') + ' Pinned</span>' : '') +
    '<div class="forum-post-header"><div class="avatar-sm" style="background:var(--accent);width:40px;height:40px">' + p.authorInitials + '</div>' +
    '<div><div class="forum-post-author">' + p.author + '</div><div class="forum-post-time">' + p.timeAgo + '</div></div></div>' +
    '<div class="forum-post-title" onclick="showToast(\'Opening thread…\',\'info\')">' + p.title + '</div>' +
    '<div class="forum-post-body">' + p.content + '</div>' +
    '<div style="margin-bottom:12px">' + p.tags.map(t => '<span class="post-tag">' + t + '</span>').join('') + '</div>' +
    '<div class="forum-post-footer">' +
    '<span class="forum-post-stat" onclick="showToast(\'Upvoted!\',\'success\')">' + fa('fa-arrow-up') + ' ' + p.votes + '</span>' +
    '<span class="forum-post-stat">' + fa('fa-comment') + ' ' + p.answers + ' answers</span>' +
    '<span class="forum-post-stat" onclick="showToast(\'Link copied!\',\'success\')">' + fa('fa-share') + ' Share</span></div></div>';
}
function sortCommunity(s) { AppState.communitySort = s; renderAppPage('community'); }

// ── Page: Analytics ──────────────────────────────────────────────────────────
function renderAnalytics() {
  const a = getData().analytics || {};
  return '<div class="page analytics-page">' +
    pageHeader('Analytics', 'Track your performance and growth over time') +
    '<div class="analytics-grid" style="margin-bottom:24px">' +
    metric('fa-code', a.totalProblems, 'Problems Solved', '+12% this week') +
    metric('fa-bullseye', a.avgAccuracy, 'Avg Accuracy %', '+5% this week') +
    metric('fa-clock', a.totalHours, 'Study Hours', '23h this week') +
    metric('fa-trophy', a.currentRank, 'Global Rank', '↑ 4 places', true) + '</div>' +
    '<div class="analytics-grid">' +
    '<div class="card"><div class="card-header"><h3 class="card-title">Weekly Study Hours</h3></div><div id="an-hours" style="padding-bottom:24px"></div></div>' +
    '<div class="card"><div class="card-header"><h3 class="card-title">Weekly Accuracy</h3></div><div id="an-acc" style="padding-bottom:24px"></div></div>' +
    '<div class="card"><div class="card-header"><h3 class="card-title">Skill Distribution</h3></div><div class="skill-distribution" id="an-skills"></div></div>' +
    '<div class="card"><div class="card-header"><h3 class="card-title">Problem Difficulty</h3></div><div id="an-donut"></div></div>' +
    '<div class="card" style="grid-column:1/-1"><div class="card-header"><h3 class="card-title">Cumulative Problems Solved</h3></div><div id="an-line"></div></div>' +
    '</div></div>';
}
function metric(icon, value, label, trend, rank) {
  return '<div class="metric-card"><div class="metric-icon" style="background:rgba(108,92,231,0.15);color:var(--accent)">' + fa(icon) + '</div>' +
    '<div class="metric-info"><div class="metric-value" data-count="' + value + '" data-rank="' + (rank ? 1 : 0) + '">0</div>' +
    '<div class="metric-label">' + label + '</div>' +
    '<div class="metric-trend up">' + fa('fa-arrow-trend-up') + ' ' + trend + '</div></div></div>';
}
function initAnalytics() {
  const a = getData().analytics || {};
  document.querySelectorAll('.metric-value[data-count]').forEach(function(el) {
    const t = parseInt(el.dataset.count);
    if (el.dataset.rank === '1') { el.textContent = '#' + t; } else animateNumber(el, t, 1400);
  });
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  renderBars('an-hours', a.weeklyHours || [], days, 'linear-gradient(180deg,#6c5ce7,#a78bfa)');
  renderBars('an-acc', a.accuracy || [], days, 'linear-gradient(180deg,#00cec9,#55efc4)');

  const skills = a.skillDistribution || {};
  const skillEl = document.getElementById('an-skills');
  if (skillEl) skillEl.innerHTML = Object.keys(skills).map(function(k) {
    return '<div class="skill-bar-row"><span class="skill-bar-label">' + k + '</span>' +
      '<div class="skill-bar"><div class="skill-bar-fill" style="width:' + skills[k] + '%;background:' + ringColor(skills[k]) + '"></div></div>' +
      '<span class="skill-bar-value">' + skills[k] + '%</span></div>';
  }).join('');

  const donut = document.getElementById('an-donut');
  if (donut) donut.innerHTML =
    '<div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;justify-content:center"><div style="width:150px;height:150px;border-radius:50%;background:conic-gradient(#00b894 0 45%,#fdcb6e 45% 75%,#e17055 75% 100%)"></div>' +
    '<div style="display:flex;flex-direction:column;gap:10px">' +
    donutLegend('#00b894', 'Easy', '45%') + donutLegend('#fdcb6e', 'Medium', '30%') + donutLegend('#e17055', 'Hard', '25%') + '</div></div>';

  const line = document.getElementById('an-line');
  const data = a.monthlyGrowth || [];
  if (line && data.length) {
    const months = ['Mar', 'Apr', 'May', 'Jun', 'Jul'];
    const w = 600, h = 220, pad = 30, maxV = Math.max.apply(null, data);
    const pts = data.map((v, i) => [pad + (i / (data.length - 1)) * (w - 2 * pad), h - pad - (v / maxV) * (h - 2 * pad)]);
    const poly = pts.map(p => p[0].toFixed(0) + ',' + p[1].toFixed(0)).join(' ');
    const area = pad + ',' + (h - pad) + ' ' + poly + ' ' + (w - pad) + ',' + (h - pad);
    line.innerHTML = '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto" role="img" aria-label="Cumulative problems solved line chart">' +
      '<defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6c5ce7" stop-opacity="0.35"/><stop offset="100%" stop-color="#6c5ce7" stop-opacity="0"/></linearGradient></defs>' +
      '<polygon points="' + area + '" fill="url(#lg)"/>' +
      '<polyline points="' + poly + '" fill="none" stroke="#6c5ce7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      pts.map((p, i) => '<circle cx="' + p[0].toFixed(0) + '" cy="' + p[1].toFixed(0) + '" r="4" fill="#6c5ce7"/>' +
        '<text x="' + p[0].toFixed(0) + '" y="' + (h - 8) + '" text-anchor="middle" fill="var(--text-secondary)" font-size="12">' + months[i] + '</text>' +
        '<text x="' + p[0].toFixed(0) + '" y="' + (p[1] - 12).toFixed(0) + '" text-anchor="middle" fill="var(--text-primary)" font-size="12" font-weight="700">' + data[i] + '</text>').join('') +
      '</svg>';
  }
}
function donutLegend(color, label, pct) {
  return '<span style="display:flex;align-items:center;gap:8px;font-size:.9rem"><i style="width:12px;height:12px;border-radius:3px;background:' + color + ';display:inline-block"></i>' + label + ' — ' + pct + '</span>';
}

// ── Page: Leaderboard ────────────────────────────────────────────────────────
function renderLeaderboard() {
  const lb = (getData().leaderboard || []).slice().sort((a, b) => a.rank - b.rank);
  const top3 = lb.slice(0, 3);
  const maxXp = Math.max.apply(null, lb.map(u => u.xp)) || 1;
  return '<div class="page leaderboard-page">' +
    pageHeader('Leaderboard', 'See where you rank among ' + lb.length + '+ learners') +
    '<div class="category-filter">' +
    ['overall', 'weekly', 'monthly'].map(f => '<button class="category-pill' + (AppState.leaderboardFilter === f ? ' active' : '') + '" onclick="filterLeaderboard(\'' + f + '\')">' + f.charAt(0).toUpperCase() + f.slice(1) + '</button>').join('') + '</div>' +
    '<div class="podium">' +
    [top3[1], top3[0], top3[2]].map(function(u, idx) {
      if (!u) return '';
      const place = idx === 1 ? 'first' : idx === 0 ? 'second' : 'third';
      const rank = idx === 1 ? '🥇' : idx === 0 ? '🥈' : '🥉';
      return '<div class="podium-card ' + place + '"><div class="podium-rank">' + rank + '</div>' +
        '<div class="podium-avatar" style="background:' + u.avatar + '">' + u.initials + '</div>' +
        '<div class="podium-name">' + u.name + '</div><div class="podium-xp">' + u.xp.toLocaleString() + ' XP</div></div>';
    }).join('') + '</div>' +
    '<div class="card" style="overflow-x:auto"><table class="leaderboard-table"><thead><tr>' +
    '<th>Rank</th><th>User</th><th>Level</th><th>XP</th><th>Streak</th></tr></thead><tbody>' +
    lb.map(function(u) {
      const badge = u.rank === 1 ? 'gold' : u.rank === 2 ? 'silver' : u.rank === 3 ? 'bronze' : '';
      return '<tr' + (u.isCurrentUser ? ' style="background:rgba(108,92,231,0.12)"' : '') + '>' +
        '<td><span class="rank-badge ' + badge + '">' + u.rank + '</span></td>' +
        '<td><div style="display:flex;align-items:center;gap:12px"><div class="avatar-sm" style="background:' + u.avatar + '">' + u.initials + '</div>' +
        '<span style="font-weight:600">' + u.name + (u.isCurrentUser ? ' <span class="tag tag-accent">You</span>' : '') + '</span></div></td>' +
        '<td>Lv. ' + u.level + '</td>' +
        '<td><div class="xp-bar"><div class="xp-bar-track"><div class="xp-bar-fill" style="width:' + ((u.xp / maxXp) * 100) + '%"></div></div>' +
        '<span class="xp-bar-text">' + u.xp.toLocaleString() + '</span></div></td>' +
        '<td>' + fa('fa-fire') + ' ' + u.streak + '</td></tr>';
    }).join('') + '</tbody></table></div></div>';
}
function filterLeaderboard(f) { AppState.leaderboardFilter = f; renderAppPage('leaderboard'); showToast('Showing ' + f + ' rankings', 'info'); }

// ── Page: Profile ────────────────────────────────────────────────────────────
function renderProfile() {
  const d = getData();
  const user = d.user || {};
  const badges = d.badges || [];
  const earned = badges.filter(b => b.earned).length;
  return '<div class="page profile-page">' +
    '<div class="profile-header"><div class="profile-cover"></div>' +
    '<div class="profile-avatar-wrapper"><div class="profile-avatar">' + (user.initials || 'U') + '</div></div></div>' +
    '<div class="profile-info"><div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px">' +
    '<div><div class="profile-name">' + user.name + '</div><div class="profile-email">' + user.email + '</div>' +
    '<span class="tag tag-accent">Level ' + user.level + ' · ' + user.title + '</span></div>' +
    '<button class="btn btn-outline" onclick="showToast(\'Profile editor coming soon!\',\'info\')">' + fa('fa-pen') + ' Edit Profile</button></div>' +
    '<div class="profile-stats" style="margin-top:20px">' +
    pStat(user.xp, 'XP') + pStat(user.totalSolved, 'Solved') + pStat(user.streak, 'Streak') + pStat('#' + (d.stats || {}).rank, 'Rank') + '</div></div>' +
    '<div class="analytics-grid">' +
    '<div class="card" style="grid-column:1/-1"><div class="card-header"><h3 class="card-title">Badges (' + earned + '/' + badges.length + ')</h3></div>' +
    '<div class="badges-grid">' +
    badges.map(function(b) {
      return '<div class="badge-item" title="' + b.description + '" style="' + (b.earned ? '' : 'opacity:.4') + '">' +
        '<div class="badge-icon" style="color:' + b.color + '">' + fa(b.icon) + '</div>' +
        '<div class="badge-name">' + b.name + '</div></div>';
    }).join('') + '</div></div>' +
    '<div class="card"><div class="card-header"><h3 class="card-title">Recent Activity</h3></div>' +
    (d.activities || []).slice(0, 6).map(a => '<div class="activity-item"><div class="activity-icon" style="background:var(--bg-card)">' + a.icon + '</div>' +
      '<div class="activity-content"><div class="activity-text">' + a.title + '</div><div class="activity-time">' + a.time + '</div></div></div>').join('') + '</div>' +
    '<div class="card"><div class="card-header"><h3 class="card-title">Target Company Readiness</h3></div>' +
    Object.keys(user.readinessScores || {}).map(function(c) {
      return '<div class="skill-bar"><div class="skill-bar-header"><span>' + c + '</span><span>' + user.readinessScores[c] + '%</span></div>' + progressBar(user.readinessScores[c]) + '</div>';
    }).join('') + '</div>' +
    '</div></div>';
}
function pStat(v, l) {
  const num = typeof v === 'number';
  return '<div class="profile-stat"><div class="profile-stat-value"' + (num ? ' data-count="' + v + '"' : '') + '>' + (num ? v.toLocaleString() : v) + '</div>' +
    '<div class="profile-stat-label">' + l + '</div></div>';
}

// ── Page: Settings ───────────────────────────────────────────────────────────
function renderSettings() {
  const isLight = AppState.theme === 'light';
  const user = getData().user || {};
  return '<div class="page settings-page" style="max-width:760px">' +
    pageHeader('Settings', 'Manage your account and preferences') +
    '<div class="settings-section"><div class="settings-section-title">Appearance</div>' +
    toggle('Light Mode', 'Switch between dark and light themes', 'theme-toggle', isLight, 'toggleTheme()') +
    toggle('Reduced Motion', 'Minimise animations across the app', '', false) + '</div>' +
    '<div class="settings-section"><div class="settings-section-title">Notifications</div>' +
    toggle('Push Notifications', 'Contest reminders and updates', '', true) +
    toggle('Email Digest', 'Weekly progress summary by email', '', false) +
    toggle('Study Reminders', 'Daily nudge to keep your streak', '', true) + '</div>' +
    '<div class="settings-section"><div class="settings-section-title">Study Preferences</div>' +
    '<div class="setting-item"><div class="setting-info"><div class="setting-label">Target Company</div>' +
    '<div class="setting-desc">Used to personalise your readiness score</div></div>' +
    '<select class="form-select" onchange="showToast(\'Target updated to \'+this.value,\'success\')">' +
    Object.keys(user.readinessScores || { Amazon: 1 }).map(c => '<option' + (c === user.targetCompany ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div>' +
    '<div class="setting-item"><div class="setting-info"><div class="setting-label">Difficulty</div>' +
    '<div class="setting-desc">Default problem difficulty</div></div>' +
    '<select class="form-select"><option>Beginner</option><option selected>Intermediate</option><option>Advanced</option></select></div></div>' +
    '<div class="settings-section"><div class="settings-section-title">Account</div>' +
    '<button class="btn btn-outline btn-full" style="margin-bottom:12px" onclick="showToast(\'Password reset link sent!\',\'success\')">Change Password</button>' +
    '<button class="btn btn-danger btn-full" style="margin-bottom:12px" onclick="showToast(\'Account deletion requires email confirmation\',\'warning\')">Delete Account</button>' +
    '<button class="btn btn-primary btn-full" onclick="logout()">Log Out</button></div>' +
    '<p style="color:var(--text-secondary);font-size:.85rem;text-align:center">PlaceMentor AI v1.0.0 · Built by Team Human Made</p>' +
    '</div>';
}
function toggle(label, desc, cls, checked, onchange) {
  return '<div class="setting-item"><div class="setting-info"><div class="setting-label">' + label + '</div>' +
    '<div class="setting-desc">' + desc + '</div></div>' +
    '<label class="toggle-switch"><input type="checkbox"' + (cls ? ' class="' + cls + '"' : '') + (checked ? ' checked' : '') +
    (onchange ? ' onchange="' + onchange + '"' : '') + ' aria-label="' + label + '"><span class="toggle-slider"></span></label></div>';
}

// ── Landing animations ───────────────────────────────────────────────────────
function initLandingAnimations() {
  setTimeout(function() {
    document.querySelectorAll('.stat-number[data-target]').forEach(function(el) {
      const t = parseFloat(el.dataset.target); if (t) animateNumber(el, t, 1800, t % 1 !== 0);
    });
  }, 1200);

  const bigObs = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) {
        e.target.querySelectorAll('.big-stat-number[data-target]').forEach(function(el) {
          const t = parseFloat(el.dataset.target); if (t) animateNumber(el, t, 2000, t % 1 !== 0);
        });
        bigObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.3 });
  const bs = document.querySelector('.big-stats-grid'); if (bs) bigObs.observe(bs);

  const orb = document.querySelector('.orb-progress'); const orbScore = document.getElementById('hero-orb-score');
  if (orb) setTimeout(() => { orb.style.strokeDashoffset = '96'; }, 800);
  if (orbScore) setTimeout(() => animateNumber(orbScore, 82, 1800), 800);
  document.querySelectorAll('.rd-ring').forEach(el => setTimeout(() => el.setAttribute('stroke-dashoffset', '144'), 500));

  const obs = new IntersectionObserver(function(entries) {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.1 });
  document.querySelectorAll('.feature-card, .testimonial-card, .big-stat-card, .pricing-card, .faq-item, .how-step, .how-connector, .fs-card, .ps-card, .showcase-item').forEach(function(el) {
    el.classList.add('animate-in'); obs.observe(el);
  });
}
function scrollToLanding(e, sectionId) {
  e.preventDefault();
  const links = document.getElementById('nav-links');
  if (links && links.classList.contains('open')) toggleLandingNav();
  if (AppState.currentPage !== 'landing') { navigateTo('landing'); setTimeout(() => scrollToSection(sectionId), 120); }
  else scrollToSection(sectionId);
}
function scrollToSection(id) { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
function toggleLandingNav() {
  const links = document.getElementById('nav-links');
  const overlay = document.getElementById('nav-overlay');
  const burger = document.getElementById('nav-hamburger');
  if (links) links.classList.toggle('open');
  if (overlay) overlay.classList.toggle('open');
  if (burger) burger.classList.toggle('open');
}

// ── Landing nav scroll shadow ────────────────────────────────────────────────
window.addEventListener('scroll', function() {
  const nav = document.getElementById('landing-nav');
  if (nav) nav.classList.toggle('scrolled', window.scrollY > 40);
});

// ── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function() {
  applyTheme(AppState.theme);

  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  const hash = location.hash.slice(1);
  let page = 'landing';

  if (hash && APP_PAGES.includes(hash) && isLoggedIn) {
    page = hash;
  } else if (isLoggedIn) {
    const lastPage = localStorage.getItem('lastPage');
    page = (lastPage && APP_PAGES.includes(lastPage)) ? lastPage : 'dashboard';
  } else {
    page = hash || 'landing';
  }

  navigateTo(page);

  const loginForm = document.getElementById('login-form');
  if (loginForm) loginForm.addEventListener('submit', function(e) {
    e.preventDefault();
    AppState.user = { name: (getData().user || {}).name || 'Student' };
    localStorage.setItem('isLoggedIn', 'true');
    showToast('Welcome back!', 'success');
    const lastPage = localStorage.getItem('lastPage');
    if (lastPage && APP_PAGES.includes(lastPage)) {
      navigateTo(lastPage);
    } else {
      navigateTo('dashboard');
    }
  });
  const signupForm = document.getElementById('signup-form');
  if (signupForm) signupForm.addEventListener('submit', function(e) {
    e.preventDefault();
    localStorage.setItem('isLoggedIn', 'true');
    showToast('Account created! Let\'s get you placed.', 'success');
    navigateTo('dashboard');
  });
});

window.addEventListener('hashchange', function() {
  const hash = location.hash.slice(1) || 'landing';
  const valid = APP_PAGES.concat(['login', 'signup', 'landing']);
  if (valid.indexOf(hash) !== -1 && hash !== AppState.currentPage) navigateTo(hash);
});

// ── Logout ───────────────────────────────────────────────────────────────────
function logout() {
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('lastPage');
  AppState.user = null;
  AppState.currentPage = 'landing';
  showToast('Logged out successfully', 'success');
  navigateTo('landing');
}

// ── Global exports for inline handlers ───────────────────────────────────────
Object.assign(window, {
  navigateTo, toggleTheme, toggleSidebar, toggleNotifications, closeNotifications, markAllRead, showToast,
  scrollToLanding, toggleLandingNav, logout,
  changeReadinessCompany, improveArea,
  showCompanyDetail, backToCompanies,
  startQuiz, selectAnswer, nextQuestion,
  toggleTopic, toggleProblem,
  analyzeResume, selectTemplate, updatePreview,
  startInterview, sendAnswer, endInterview,
  changeMonth, filterResources, sortCommunity, filterLeaderboard
});
