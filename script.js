/**
 * TaskFlow — Premium To-Do App
 * Features: localStorage, priorities, filter, drag-and-drop, inline edit modal, theme toggle, toast
 */

'use strict';

// ── DOM ──────────────────────────────────────────────────────────────────────
const taskInput     = document.getElementById('task-input');
const addBtn        = document.getElementById('add-btn');
const taskList      = document.getElementById('task-list');
const emptyState    = document.getElementById('empty-state');
const themeToggle   = document.getElementById('theme-toggle');
const clearBtn      = document.getElementById('clear-completed');
const filterBtns    = document.querySelectorAll('.filter-btn');
const priorityBtns  = document.querySelectorAll('.priority-btn');
const dateDisplay   = document.getElementById('date-display');
const statTotal     = document.getElementById('stat-total');
const statDone      = document.getElementById('stat-done');
const statRemaining = document.getElementById('stat-remaining');
const progressFill  = document.getElementById('progress-fill');
const toastEl       = document.getElementById('toast');
const modalOverlay  = document.getElementById('modal-overlay');
const modalInput    = document.getElementById('modal-input');
const modalSave     = document.getElementById('modal-save');
const modalCancel   = document.getElementById('modal-cancel');

// ── State ────────────────────────────────────────────────────────────────────
let tasks          = JSON.parse(localStorage.getItem('tf_tasks')) || [];
let currentFilter  = 'all';
let currentPriority = 'low';
let editingId      = null;
let dragSrcId      = null;
let toastTimer     = null;

// ── Init ─────────────────────────────────────────────────────────────────────
function init() {
  loadTheme();
  setDateDisplay();
  renderAll();
}

// ── Persistence ──────────────────────────────────────────────────────────────
function save() {
  localStorage.setItem('tf_tasks', JSON.stringify(tasks));
}

// ── Theme ─────────────────────────────────────────────────────────────────────
function loadTheme() {
  const saved = localStorage.getItem('tf_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
}
themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('tf_theme', next);
});

// ── Date Display ─────────────────────────────────────────────────────────────
function setDateDisplay() {
  const now = new Date();
  const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  dateDisplay.textContent = now.toLocaleDateString('ar-EG', opts);
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2500);
}

// ── Priority Selection ────────────────────────────────────────────────────────
priorityBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    priorityBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentPriority = btn.dataset.priority;
  });
});

// ── Filter Selection ──────────────────────────────────────────────────────────
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderAll();
  });
});

// ── Add Task ──────────────────────────────────────────────────────────────────
function addTask() {
  const text = taskInput.value.trim();
  if (!text) {
    taskInput.classList.add('shake');
    setTimeout(() => taskInput.classList.remove('shake'), 400);
    return;
  }
  const task = {
    id:        Date.now().toString(),
    text,
    completed: false,
    priority:  currentPriority,
    createdAt: new Date().toISOString(),
  };
  tasks.unshift(task);
  save();
  taskInput.value = '';
  renderAll();
  showToast('✅ تمت إضافة المهمة');
}

addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });

// ── Toggle Complete ───────────────────────────────────────────────────────────
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  save();
  renderAll();
  showToast(task.completed ? '🎉 أحسنت! مهمة مكتملة' : '↩️ تم إلغاء الإكمال');
}

// ── Delete Task ───────────────────────────────────────────────────────────────
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  save();
  renderAll();
  showToast('🗑️ تم حذف المهمة');
}

// ── Edit Task (Modal) ─────────────────────────────────────────────────────────
function openEdit(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  editingId = id;
  modalInput.value = task.text;
  modalOverlay.classList.add('active');
  setTimeout(() => modalInput.focus(), 100);
}
function closeModal() {
  modalOverlay.classList.remove('active');
  editingId = null;
}
modalCancel.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });
modalSave.addEventListener('click', () => {
  if (!editingId) return;
  const val = modalInput.value.trim();
  if (!val) return;
  const task = tasks.find(t => t.id === editingId);
  if (task) { task.text = val; save(); renderAll(); showToast('✏️ تم تعديل المهمة'); }
  closeModal();
});
modalInput.addEventListener('keydown', e => { if (e.key === 'Enter') modalSave.click(); if (e.key === 'Escape') closeModal(); });

// ── Clear Completed ───────────────────────────────────────────────────────────
clearBtn.addEventListener('click', () => {
  const count = tasks.filter(t => t.completed).length;
  if (!count) { showToast('لا توجد مهام مكتملة'); return; }
  tasks = tasks.filter(t => !t.completed);
  save();
  renderAll();
  showToast(`🗑️ تم حذف ${count} مهمة مكتملة`);
});

// ── Stats ─────────────────────────────────────────────────────────────────────
function updateStats() {
  const total    = tasks.length;
  const done     = tasks.filter(t => t.completed).length;
  const remaining = total - done;
  const pct      = total ? Math.round((done / total) * 100) : 0;

  statTotal.textContent     = total;
  statDone.textContent      = done;
  statRemaining.textContent = remaining;
  progressFill.style.width  = pct + '%';
}

// ── Render ─────────────────────────────────────────────────────────────────────
function renderAll() {
  taskList.innerHTML = '';

  const filtered = tasks.filter(task => {
    if (currentFilter === 'all')       return true;
    if (currentFilter === 'active')    return !task.completed;
    if (currentFilter === 'completed') return task.completed;
  });

  if (filtered.length === 0) {
    emptyState.classList.add('visible');
  } else {
    emptyState.classList.remove('visible');
    filtered.forEach(task => taskList.appendChild(buildItem(task)));
  }

  updateStats();
}

function priorityLabel(p) {
  return { low: 'منخفضة', medium: 'متوسطة', high: 'عالية' }[p] || '';
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const opts = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
  return d.toLocaleDateString('ar-EG', opts);
}

function buildItem(task) {
  const li = document.createElement('li');
  li.className  = 'task-item';
  li.dataset.id = task.id;
  li.dataset.priority = task.priority || 'low';
  li.draggable  = true;

  li.innerHTML = `
    <span class="drag-handle" title="اسحب لإعادة الترتيب">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <circle cx="9" cy="5" r="1" fill="currentColor"/><circle cx="15" cy="5" r="1" fill="currentColor"/>
        <circle cx="9" cy="12" r="1" fill="currentColor"/><circle cx="15" cy="12" r="1" fill="currentColor"/>
        <circle cx="9" cy="19" r="1" fill="currentColor"/><circle cx="15" cy="19" r="1" fill="currentColor"/>
      </svg>
    </span>
    <input type="checkbox" class="task-check" ${task.completed ? 'checked' : ''} aria-label="إكمال المهمة" />
    <div class="task-body">
      <span class="task-text ${task.completed ? 'done' : ''}">${escHtml(task.text)}</span>
      <div class="task-meta-row">
        <span class="task-meta-label ${task.priority || 'low'}">${priorityLabel(task.priority)}</span>
        <span class="task-date">${formatDate(task.createdAt)}</span>
      </div>
    </div>
    <div class="task-actions">
      <button class="task-action-btn edit" title="تعديل">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>
      </button>
      <button class="task-action-btn delete" title="حذف">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
          <path d="M10 11v6"/><path d="M14 11v6"/>
          <path d="M9 6V4h6v2"/>
        </svg>
      </button>
    </div>
  `;

  // Events
  li.querySelector('.task-check').addEventListener('change', () => toggleTask(task.id));
  li.querySelector('.edit').addEventListener('click', () => openEdit(task.id));
  li.querySelector('.delete').addEventListener('click', () => deleteTask(task.id));

  // Drag & Drop
  li.addEventListener('dragstart', onDragStart);
  li.addEventListener('dragover',  onDragOver);
  li.addEventListener('drop',      onDrop);
  li.addEventListener('dragend',   onDragEnd);
  li.addEventListener('dragleave', onDragLeave);

  return li;
}

// ── Escape HTML ───────────────────────────────────────────────────────────────
function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Drag & Drop ───────────────────────────────────────────────────────────────
function onDragStart(e) {
  dragSrcId = this.dataset.id;
  e.dataTransfer.effectAllowed = 'move';
  setTimeout(() => this.classList.add('dragging'), 0);
}
function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  this.classList.add('drag-over');
}
function onDragLeave() {
  this.classList.remove('drag-over');
}
function onDrop(e) {
  e.preventDefault();
  this.classList.remove('drag-over');
  const targetId = this.dataset.id;
  if (dragSrcId === targetId) return;
  const srcIdx    = tasks.findIndex(t => t.id === dragSrcId);
  const targetIdx = tasks.findIndex(t => t.id === targetId);
  if (srcIdx < 0 || targetIdx < 0) return;
  const [moved] = tasks.splice(srcIdx, 1);
  tasks.splice(targetIdx, 0, moved);
  save();
  renderAll();
}
function onDragEnd() {
  this.classList.remove('dragging');
  document.querySelectorAll('.task-item').forEach(el => el.classList.remove('drag-over'));
  dragSrcId = null;
}

// ── Shake animation (CSS class) ───────────────────────────────────────────────
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
  @keyframes shake {
    0%,100% { transform: translateX(0); }
    20%,60%  { transform: translateX(-6px); }
    40%,80%  { transform: translateX(6px); }
  }
  .shake { animation: shake 0.35s ease; }
`;
document.head.appendChild(shakeStyle);

// ── Start ─────────────────────────────────────────────────────────────────────
init();
