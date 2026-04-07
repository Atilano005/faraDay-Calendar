const DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTHS = ['January','February','March','April','May','June',
                'July','August','September','October','November','December'];
const PRESET_COLORS = ['#c8f135','#ff4757','#ffa502','#2ed573','#1e90ff',
                        '#a29bfe','#fd79a8','#fdcb6e','#00cec9','#e17055'];

let today          = new Date();
let currentView    = 'month';
let currentDate    = new Date(today);
let events         = [];
let crossedDays    = [];
let editingEventId = null;
let viewingEventId = null;
let selectedColor  = PRESET_COLORS[0];
let customColor    = '#ffffff';


// ── Persistence via local Python server ──────────────────────────────────────
async function saveData() {
  try {
    await fetch('/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events, crossedDays })
    });
    flashSaved();
  } catch(e) { console.error('Save failed', e); }
}

async function loadData() {
  try {
    const res  = await fetch('/load');
    const data = await res.json();
    events      = data.events      || [];
    crossedDays = data.crossedDays || [];
  } catch(e) { console.error('Load failed', e); }
  render();
}

function flashSaved() {
  const el = document.getElementById('saveIndicator');
  el.textContent = '✓ saved';
  el.classList.add('saved');
  setTimeout(() => { el.textContent = '· saved'; el.classList.remove('saved'); }, 1500);
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function dateKey(y, m, d) { return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`; }
function parseKey(k) { const [y,m,d] = k.split('-').map(Number); return { y, m: m-1, d }; }

// ── View switching ────────────────────────────────────────────────────────────
function switchView(v) {
  currentView = v;
  ['month','week','day'].forEach(x => {
    document.getElementById(x+'View').classList.toggle('active', x === v);
    document.getElementById('tab'+x.charAt(0).toUpperCase()+x.slice(1)).classList.toggle('active', x === v);
  });
  render();
}

document.getElementById('prevBtn').onclick  = () => navigate(-1);
document.getElementById('nextBtn').onclick  = () => navigate(1);
document.getElementById('todayBtn').onclick = () => { currentDate = new Date(today); render(); };

function navigate(dir) {
  if (currentView === 'month')      currentDate.setMonth(currentDate.getMonth() + dir);
  else if (currentView === 'week')  currentDate.setDate(currentDate.getDate() + dir * 7);
  else                              currentDate.setDate(currentDate.getDate() + dir);
  render();
}

function render() {
  if (currentView === 'month')      renderMonth();
  else if (currentView === 'week')  renderWeek();
  else                              renderDay();
}

// ── Month view ────────────────────────────────────────────────────────────────
function renderMonth() {
  const y = currentDate.getFullYear(), m = currentDate.getMonth();
  document.getElementById('currentLabel').textContent = `${MONTHS[m]} ${y}`;

  document.getElementById('dayLabels').innerHTML =
    DAYS.map(d => `<div class="day-label">${d}</div>`).join('');

  const grid = document.getElementById('monthGrid');
  grid.innerHTML = '';

  const firstDay     = new Date(y, m, 1).getDay();
  const daysInMonth  = new Date(y, m+1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    const el = document.createElement('div');
    el.className = 'day-cell empty';
    grid.appendChild(el);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const key      = dateKey(y, m, d);
    const isToday  = y === today.getFullYear() && m === today.getMonth() && d === today.getDate();
    const isCrossed = crossedDays.includes(key);
    const dayEvents = events.filter(e => e.date === key);

    const cell = document.createElement('div');
    cell.className = 'day-cell' + (isToday ? ' today' : '') + (isCrossed ? ' crossed' : '');
    cell.dataset.key = key;
    cell.innerHTML = `
      <span class="day-num">${d}</span>
      <button class="cross-btn" title="Cross out day" onclick="toggleCross(event,'${key}')">✕</button>
    `;

    if (dayEvents.length) {
      const eb = document.createElement('div');
      eb.className = 'event-block' + (dayEvents.length === 1 ? ' single-event' : '');
      dayEvents.slice(0, 4).forEach(ev => {
        const chip = document.createElement('div');
        chip.className = 'event-chip';
        chip.style.background = ev.color;
        chip.textContent = ev.title;
        chip.onclick = (e) => { e.stopPropagation(); showDetail(ev.id); };
        eb.appendChild(chip);
      });
      if (dayEvents.length > 4) {
        const more = document.createElement('div');
        more.style.cssText = 'font-size:9px;color:var(--text-muted);padding:1px 4px;';
        more.textContent = `+${dayEvents.length - 4} more`;
        eb.appendChild(more);
      }
      cell.appendChild(eb);
    }

    cell.addEventListener('click', (e) => {
      if (e.target.closest('.event-chip') || e.target.closest('.cross-btn')) return;
      openAddModal(key);
    });

    grid.appendChild(cell);
  }
}

function toggleCross(e, key) {
  e.stopPropagation();
  const idx = crossedDays.indexOf(key);
  if (idx >= 0) crossedDays.splice(idx, 1);
  else crossedDays.push(key);
  saveData();
  renderMonth();
}

// ── Week view ─────────────────────────────────────────────────────────────────
function renderWeek() {
  const dow       = currentDate.getDay();
  const weekStart = new Date(currentDate);
  weekStart.setDate(currentDate.getDate() - dow);

  const days = Array.from({length:7}, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  const startStr = `${MONTHS[days[0].getMonth()].slice(0,3)} ${days[0].getDate()}`;
  const endStr   = `${MONTHS[days[6].getMonth()].slice(0,3)} ${days[6].getDate()}, ${days[6].getFullYear()}`;
  document.getElementById('currentLabel').textContent = `${startStr} — ${endStr}`;

  const grid = document.getElementById('weekGrid');
  grid.innerHTML = '';

  const timeHeaderCell = document.createElement('div');
  timeHeaderCell.className = 'week-header-cell';
  timeHeaderCell.style.background = 'var(--surface2)';
  grid.appendChild(timeHeaderCell);

  days.forEach(d => {
    const isToday = d.toDateString() === today.toDateString();
    const cell = document.createElement('div');
    cell.className = 'week-header-cell' + (isToday ? ' today-col' : '');
    cell.innerHTML = `<div class="wday">${DAYS[d.getDay()]}</div><div class="wdate">${d.getDate()}</div>`;
    grid.appendChild(cell);
  });

  const hours = Array.from({length:18}, (_, i) => i + 6);

  hours.forEach(h => {
    const timeLabel = document.createElement('div');
    timeLabel.className = 'time-slot-label';
    timeLabel.textContent = h === 12 ? '12pm' : h > 12 ? `${h-12}pm` : `${h}am`;
    grid.appendChild(timeLabel);

    days.forEach(d => {
      const isToday = d.toDateString() === today.toDateString();
      const key  = dateKey(d.getFullYear(), d.getMonth(), d.getDate());
      const col  = document.createElement('div');
      col.className = 'week-col' + (isToday ? ' today-col' : '');

      const slot = document.createElement('div');
      slot.className = 'week-time-slot';
      slot.onclick = () => openAddModal(key, `${String(h).padStart(2,'0')}:00`, `${String(h+1).padStart(2,'0')}:00`);

      events.filter(e => e.date === key && parseInt(e.startTime?.split(':')[0] || 0) === h)
        .forEach(ev => {
          const evEl = document.createElement('div');
          evEl.className = 'week-event';
          evEl.style.background = ev.color;
          evEl.textContent = ev.title;
          evEl.onclick = (e) => { e.stopPropagation(); showDetail(ev.id); };
          const startMin  = parseInt(ev.startTime?.split(':')[1] || 0);
          const endH      = parseInt(ev.endTime?.split(':')[0]   || h+1);
          const endMin    = parseInt(ev.endTime?.split(':')[1]   || 0);
          const durationH = (endH - h) + (endMin - startMin) / 60;
          evEl.style.top    = `${(startMin / 60) * 48}px`;
          evEl.style.height = `${Math.max(durationH * 48 - 2, 20)}px`;
          slot.appendChild(evEl);
        });

      if (isToday && h === today.getHours()) {
        const nowLine = document.createElement('div');
        nowLine.className = 'now-line';
        nowLine.style.top = `${(today.getMinutes() / 60) * 48}px`;
        slot.appendChild(nowLine);
      }

      col.appendChild(slot);
      grid.appendChild(col);
    });
  });
}

// ── Day view ──────────────────────────────────────────────────────────────────
function renderDay() {
  const y = currentDate.getFullYear(), m = currentDate.getMonth(), d = currentDate.getDate();
  const key = dateKey(y, m, d);
  document.getElementById('currentLabel').textContent  = `${DAYS[currentDate.getDay()]}, ${MONTHS[m]} ${d}, ${y}`;
  document.getElementById('dayViewDate').textContent   = String(d).padStart(2, '0');
  document.getElementById('dayViewDow').textContent    = `— ${DAYS[currentDate.getDay()]} — ${MONTHS[m]} ${y} —`;

  const timeline = document.getElementById('dayTimeline');
  timeline.innerHTML = '';
  const isToday = currentDate.toDateString() === today.toDateString();
  const hours   = Array.from({length:18}, (_, i) => i + 6);

  hours.forEach(h => {
    const timeEl = document.createElement('div');
    timeEl.className = 'day-time-label';
    timeEl.textContent = h === 12 ? '12pm' : h > 12 ? `${h-12}pm` : `${h}am`;
    timeline.appendChild(timeEl);

    const slot = document.createElement('div');
    slot.className = 'day-slot';
    slot.onclick = () => openAddModal(key, `${String(h).padStart(2,'0')}:00`, `${String(h+1).padStart(2,'0')}:00`);

    events.filter(e => e.date === key && parseInt(e.startTime?.split(':')[0] || 0) === h)
      .forEach(ev => {
        const evEl      = document.createElement('div');
        evEl.className  = 'day-event';
        evEl.style.background = ev.color;
        const startMin  = parseInt(ev.startTime?.split(':')[1] || 0);
        const endH      = parseInt(ev.endTime?.split(':')[0]   || h+1);
        const endMin    = parseInt(ev.endTime?.split(':')[1]   || 0);
        const durationH = (endH - h) + (endMin - startMin) / 60;
        evEl.style.top    = `${(startMin / 60) * 56}px`;
        evEl.style.height = `${Math.max(durationH * 56 - 2, 24)}px`;
        evEl.textContent  = `${ev.title} · ${ev.startTime}–${ev.endTime}`;
        evEl.onclick = (e) => { e.stopPropagation(); showDetail(ev.id); };
        slot.appendChild(evEl);
      });

    if (isToday && h === today.getHours()) {
      const nowLine = document.createElement('div');
      nowLine.className = 'now-line';
      nowLine.style.top = `${(today.getMinutes() / 60) * 56}px`;
      slot.appendChild(nowLine);
    }

    timeline.appendChild(slot);
  });
}

// ── Modals ────────────────────────────────────────────────────────────────────
function openAddModal(dateStr, startTime, endTime) {
  editingEventId = null;
  document.getElementById('addModalTitle').textContent    = 'NEW EVENT';
  document.getElementById('deleteEvBtn').style.display    = 'none';
  document.getElementById('evTitle').value  = '';
  document.getElementById('evDesc').value   = '';
  document.getElementById('evDate').value   = dateStr    || '';
  document.getElementById('evStart').value  = startTime  || '09:00';
  document.getElementById('evEnd').value    = endTime    || '10:00';
  selectedColor = PRESET_COLORS[0];
  buildColorPicker();
  document.getElementById('addModal').classList.add('open');
  setTimeout(() => document.getElementById('evTitle').focus(), 100);
}

function openEditModal(id) {
  const ev = events.find(e => e.id === id);
  if (!ev) return;
  editingEventId = id;
  document.getElementById('addModalTitle').textContent    = 'EDIT EVENT';
  document.getElementById('deleteEvBtn').style.display    = 'block';
  document.getElementById('evTitle').value  = ev.title;
  document.getElementById('evDesc').value   = ev.description || '';
  document.getElementById('evDate').value   = ev.date;
  document.getElementById('evStart').value  = ev.startTime   || '09:00';
  document.getElementById('evEnd').value    = ev.endTime     || '10:00';
  selectedColor = ev.color;
  buildColorPicker();
  document.getElementById('addModal').classList.add('open');
}

function closeModal(id) { document.getElementById(id).classList.remove('open'); }

function buildColorPicker() {
  const row = document.getElementById('colorPicker');
  row.innerHTML = '';
  PRESET_COLORS.forEach(c => {
    const sw = document.createElement('div');
    sw.className = 'color-swatch' + (selectedColor === c ? ' selected' : '');
    sw.style.background = c;
    sw.onclick = () => { selectedColor = c; buildColorPicker(); };
    row.appendChild(sw);
  });
  const custom  = document.createElement('div');
  custom.className = 'color-custom';
  custom.title     = 'Custom color';
  const preview    = document.createElement('div');
  preview.className = 'color-custom-preview';
  preview.style.background = customColor;
  const inp = document.createElement('input');
  inp.type  = 'color';
  inp.value = customColor;
  inp.oninput = (e) => {
    customColor   = e.target.value;
    selectedColor = customColor;
    preview.style.background = customColor;
    row.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
  };
  custom.appendChild(preview);
  custom.appendChild(inp);
  row.appendChild(custom);
}

function saveEvent() {
  const title = document.getElementById('evTitle').value.trim();
  if (!title) { document.getElementById('evTitle').style.borderColor = 'var(--red)'; return; }
  document.getElementById('evTitle').style.borderColor = '';

  const ev = {
    id:          editingEventId || Date.now().toString(),
    title,
    description: document.getElementById('evDesc').value.trim(),
    date:        document.getElementById('evDate').value,
    startTime:   document.getElementById('evStart').value,
    endTime:     document.getElementById('evEnd').value,
    color:       selectedColor,
  };

  if (editingEventId) {
    const idx = events.findIndex(e => e.id === editingEventId);
    if (idx >= 0) events[idx] = ev;
  } else {
    events.push(ev);
  }

  saveData();
  closeModal('addModal');
  render();
}

function deleteCurrentEvent() {
  if (!editingEventId) return;
  events = events.filter(e => e.id !== editingEventId);
  saveData();
  closeModal('addModal');
  render();
}

function showDetail(id) {
  const ev = events.find(e => e.id === id);
  if (!ev) return;
  viewingEventId = id;
  document.getElementById('detailColorBar').style.background = ev.color;
  document.getElementById('detailTitle').textContent = ev.title;
  const { y, m, d } = parseKey(ev.date);
  document.getElementById('detailTime').textContent =
    `${DAYS[new Date(y,m,d).getDay()]}, ${MONTHS[m]} ${d}, ${y}  ·  ${ev.startTime} – ${ev.endTime}`;
  document.getElementById('detailDesc').textContent = ev.description || 'No description.';
  document.getElementById('detailModal').classList.add('open');
}

function editFromDetail() { closeModal('detailModal'); openEditModal(viewingEventId); }

document.getElementById('fabAdd').onclick = () => {
  const key = dateKey(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
  openAddModal(key);
};

document.querySelectorAll('.overlay').forEach(el => {
  el.addEventListener('click', function(e) { if (e.target === this) closeModal(this.id); });
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeModal('addModal'); closeModal('detailModal'); }
});

// ── Heartbeat — tells server the tab is still open ───────────────────────────
setInterval(() => fetch('/heartbeat').catch(() => {}), 5000);

// ── Init ──────────────────────────────────────────────────────────────────────
buildColorPicker();
loadData();