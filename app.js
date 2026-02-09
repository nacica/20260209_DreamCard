const db = new Dexie('DreamCards');
db.version(1).stores({ cards: '++id,createdAt', views: '++id,cardId,viewedAt' });

const $ = id => document.getElementById(id);
let cards = [], idx = 0, editingId = null;

function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

// Nav
document.querySelectorAll('.nav-btn').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.nav-btn').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.mode').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  $(b.dataset.mode + '-mode').classList.add('active');
  ({ view: loadView, edit: loadEdit, stats: loadStats })[b.dataset.mode]();
}));

// View
async function loadView() {
  cards = await db.cards.toArray();
  const has = cards.length > 0;
  $('card-display').style.display = has ? 'flex' : 'none';
  $('card-counter').style.display = has ? 'block' : 'none';
  $('no-cards').style.display = has ? 'none' : 'block';
  if (has) { idx = 0; showCard(); }
}

function showCard() {
  $('card-title').textContent = cards[idx].title;
  $('card-desc').textContent = cards[idx].description || '';
  $('card-counter').textContent = `${idx + 1} / ${cards.length}`;
}

$('card-display').addEventListener('click', async () => {
  if (!cards.length) return;
  await db.views.add({ cardId: cards[idx].id, viewedAt: new Date() });
  idx = (idx + 1) % cards.length;
  showCard();
});

// Edit
async function loadEdit() {
  cards = await db.cards.toArray();
  $('card-list').innerHTML = cards.map(c => `
    <div class="card-item">
      <div class="card-item-text">
        <div class="card-item-title">${esc(c.title)}</div>
        <div class="card-item-desc">${esc(c.description || '')}</div>
      </div>
      <div class="card-item-actions">
        <button onclick="startEdit(${c.id})">✎</button>
        <button onclick="delCard(${c.id})">✕</button>
      </div>
    </div>`).join('');
}

$('btn-save').addEventListener('click', async () => {
  const title = $('input-title').value.trim();
  if (!title) return;
  const data = { title, description: $('input-desc').value.trim() };
  if (editingId) {
    await db.cards.update(editingId, data);
    editingId = null;
    $('btn-cancel').style.display = 'none';
  } else {
    data.createdAt = new Date();
    await db.cards.add(data);
  }
  $('input-title').value = '';
  $('input-desc').value = '';
  loadEdit();
});

window.startEdit = async id => {
  const c = await db.cards.get(id);
  $('input-title').value = c.title;
  $('input-desc').value = c.description || '';
  editingId = id;
  $('btn-cancel').style.display = 'inline-block';
};

$('btn-cancel').addEventListener('click', () => {
  editingId = null;
  $('input-title').value = '';
  $('input-desc').value = '';
  $('btn-cancel').style.display = 'none';
});

window.delCard = async id => {
  if (!confirm('削除しますか？')) return;
  await db.cards.delete(id);
  await db.views.where('cardId').equals(id).delete();
  loadEdit();
};

// Stats
async function loadStats() {
  const allCards = await db.cards.toArray();
  const allViews = await db.views.toArray();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayCount = allViews.filter(v => new Date(v.viewedAt) >= today).length;
  $('stats-summary').innerHTML = `<h2>${allViews.length}</h2><p>総閲覧回数</p>
    <p style="margin-top:8px;color:#e94560;font-size:18px">${todayCount}</p><p>今日の閲覧</p>`;
  const cm = {};
  allViews.forEach(v => cm[v.cardId] = (cm[v.cardId] || 0) + 1);
  $('stats-list').innerHTML = allCards.map(c =>
    `<div class="stat-item"><span>${esc(c.title)}</span><span class="stat-count">${cm[c.id] || 0}</span></div>`
  ).join('');
}

// Init
loadView();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
