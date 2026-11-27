const KEY = 'sleep-streak-pwa-v1';
const $ = (selector) => document.querySelector(selector);
let state = JSON.parse(localStorage.getItem(KEY) || '{"goal":"23:00","reminder":false,"records":{}}');

const dayKey = (date = new Date()) => {
  const y = date.getFullYear(); const m = String(date.getMonth() + 1).padStart(2, '0'); const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
const fmt = (date, options) => new Intl.DateTimeFormat('zh-CN', options).format(date);
const goalDate = () => { const [h, m] = state.goal.split(':').map(Number); const date = new Date(); date.setHours(h, m, 59, 999); return date; };
const isToday = (key) => key === dayKey();

function render() {
  const now = new Date(); const today = dayKey(now); const record = state.records[today];
  $('#todayLabel').textContent = fmt(now, { month: 'long', day: 'numeric', weekday: 'long' });
  $('#goalTime').textContent = state.goal;
  $('#heroKicker').textContent = record ? (record.onTime ? '今晚准时完成打卡' : '今晚已经打卡') : '今晚，早一点睡';
  $('#heroTitle').textContent = record ? (record.onTime ? '做得真好，安心休息吧' : '记录下来，明天继续') : '给明天留一点元气';
  $('#checkinButton').textContent = record ? '更新打卡时间' : '现在打卡';
  $('#undoButton').classList.toggle('hidden', !record);
  renderWeek(now); renderStats(); renderRecords();
}

function renderWeek(today) {
  const week = $('#week'); week.innerHTML = '';
  for (let offset = -6; offset <= 0; offset++) {
    const date = new Date(today); date.setDate(today.getDate() + offset); const record = state.records[dayKey(date)];
    const cell = document.createElement('div'); cell.className = `day ${isToday(dayKey(date)) ? 'today ' : ''}${record ? (record.onTime ? 'on-time' : 'late') : ''}`;
    cell.innerHTML = `<span>${fmt(date, { weekday: 'narrow' })}</span><span class="day-number">${date.getDate()}</span>`; week.append(cell);
  }
  const count = Object.values(state.records).filter(r => r.onTime && new Date(r.checkedAt) >= startOfWeek()).length;
  $('#weekCount').textContent = `${count} 次准时`;
}

function startOfWeek() { const date = new Date(); const day = date.getDay() || 7; date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - day + 1); return date; }
function renderStats() {
  let streak = 0; const cursor = new Date(); cursor.setHours(0, 0, 0, 0);
  while (state.records[dayKey(cursor)]?.onTime) { streak++; cursor.setDate(cursor.getDate() - 1); }
  $('#streak').textContent = streak;
  $('#weekOnTime').textContent = Object.values(state.records).filter(r => r.onTime && new Date(r.checkedAt) >= startOfWeek()).length;
}
function renderRecords() {
  const entries = Object.entries(state.records).sort(([a], [b]) => b.localeCompare(a)).slice(0, 7); const root = $('#records');
  root.innerHTML = entries.length ? entries.map(([key, record]) => `<div class="record"><span class="record-icon ${record.onTime ? 'on-time' : 'late'}">${record.onTime ? '✓' : '•'}</span><span>${fmt(new Date(`${key}T12:00:00`), { month: 'long', day: 'numeric', weekday: 'short' })}</span><time>${record.onTime ? '准时' : '晚了点'} · ${record.time}</time></div>`).join('') : '<p class="empty-records">还没有记录。今晚完成第一次打卡吧。</p>';
}
function checkIn() {
  const now = new Date(); state.records[dayKey(now)] = { checkedAt: now.toISOString(), time: now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }), onTime: now <= goalDate() }; save(); render(); toast(now <= goalDate() ? '准时打卡，晚安！' : '已记录，明天继续早睡。');
}
function toast(message) { const node = $('#toast'); node.textContent = message; node.classList.add('show'); setTimeout(() => node.classList.remove('show'), 2600); }

$('#checkinButton').addEventListener('click', checkIn);
$('#undoButton').addEventListener('click', () => { delete state.records[dayKey()]; save(); render(); toast('已撤销今天的记录'); });
$('#settingsButton').addEventListener('click', () => { $('#goalInput').value = state.goal; $('#reminderInput').checked = state.reminder; $('#settingsDialog').showModal(); });
$('#saveSettings').addEventListener('click', async () => { state.goal = $('#goalInput').value; state.reminder = $('#reminderInput').checked; if (state.reminder && 'Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); save(); render(); scheduleReminder(); toast('设置已保存'); });
$('#clearData').addEventListener('click', () => { if (confirm('确定清除这台设备上的全部打卡记录吗？')) { state = { goal: '23:00', reminder: false, records: {} }; save(); $('#settingsDialog').close(); render(); toast('本地数据已清除'); } });
function scheduleReminder() { if (!state.reminder || !('Notification' in window) || Notification.permission !== 'granted') return; const delay = goalDate() - new Date(); if (delay > 0) setTimeout(() => new Notification('该准备睡觉啦', { body: '完成今晚的早睡打卡，守住你的连续记录。', icon: 'icons/icon.svg' }), delay); }
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('service-worker.js'));
render(); scheduleReminder();
