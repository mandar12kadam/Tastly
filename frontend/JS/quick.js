/* ════════════════════════════════════════
   CONFIG
════════════════════════════════════════ */
const API_BASE = 'http://localhost:8000';

const CAT_ICONS = {
    quick: '⚡', breakfast: '🌅', lunch: '🥗',
    dinner: '🍛', snack: '🥨', drink: '🍵', dessert: '🍮'
};
const DIET_LABELS = {
    vegetarian: '🥦 Veg', 'non-vegetarian': '🍗 Non-Veg', vegan: '🌱 Vegan', both: '🔀 Both'
};

/* ════════════════════════════════════════
   STATE
════════════════════════════════════════ */
let allRecipes    = [];
let activeFilter  = 'all';
let activeSearch  = '';
let currentRecipe = null;
let favSet        = new Set();

/* ════════════════════════════════════════
   AUTH HELPER
════════════════════════════════════════ */
function getLoggedInUser() {
    const keys = ['loggedInUser', 'tastly_user', 'currentUser'];
    for (const key of keys) {
        try {
            const u = JSON.parse(localStorage.getItem(key) || 'null');
            if (u && u.id) return u;
        } catch {}
    }
    return null;
}

/* ════════════════════════════════════════
   FAVOURITES — DB-BACKED
════════════════════════════════════════ */
async function loadFavsFromDB() {
    const user = getLoggedInUser();
    if (!user) { favSet = new Set(); updateFavBadge(); return; }
    try {
        const res = await fetch(`${API_BASE}/favourites/${user.id}`, {
            signal: AbortSignal.timeout(5000)
        });
        if (!res.ok) throw new Error('not ok');
        const recipes = await res.json();
        favSet = new Set(recipes.map(r => r.id));
    } catch {
        favSet = new Set();
    }
    updateFavBadge();
}

function isFav(id) { return favSet.has(id); }

async function toggleFav(id) {
    const user = getLoggedInUser();
    if (!user) { showToast('Please log in to save favourites', 'warn'); return false; }

    if (favSet.has(id)) {
        favSet.delete(id); updateFavBadge();
        try {
            await fetch(`${API_BASE}/favourites/remove`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: user.id, recipe_id: id }),
                signal: AbortSignal.timeout(5000)
            });
        } catch {
            favSet.add(id); updateFavBadge();
            showToast('Failed to remove favourite', 'error');
            return true;
        }
        return false;
    } else {
        favSet.add(id); updateFavBadge();
        try {
            const res = await fetch(`${API_BASE}/favourites/add`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: user.id, recipe_id: id }),
                signal: AbortSignal.timeout(5000)
            });
            if (!res.ok) throw new Error('not ok');
        } catch {
            favSet.delete(id); updateFavBadge();
            showToast('Failed to save favourite', 'error');
            return false;
        }
        return true;
    }
}

function updateFavBadge() {
    const b = document.getElementById('favBadge');
    if (!b) return;
    b.textContent = favSet.size;
    b.classList.add('bump');
    setTimeout(() => b.classList.remove('bump'), 300);
}

/* ════════════════════════════════════════
   TOAST
════════════════════════════════════════ */
let _toastTimer;
function showToast(msg, type = 'info') {
    let t = document.getElementById('_quickToast');
    if (!t) {
        t = document.createElement('div');
        t.id = '_quickToast';
        t.style.cssText = [
            'position:fixed','bottom:24px','left:50%','transform:translateX(-50%) translateY(20px)',
            'background:#333','color:#fff','padding:10px 20px','border-radius:8px',
            'font-size:.9rem','z-index:9999','opacity:0',
            'transition:opacity .25s,transform .25s','pointer-events:none'
        ].join(';');
        document.body.appendChild(t);
    }
    const colors = { info:'#444', warn:'#b06000', error:'#c0392b', success:'#2e7d32' };
    t.style.background = colors[type] || '#444';
    t.textContent = msg;
    requestAnimationFrame(() => {
        t.style.opacity = '1';
        t.style.transform = 'translateX(-50%) translateY(0)';
    });
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => {
        t.style.opacity = '0';
        t.style.transform = 'translateX(-50%) translateY(20px)';
    }, 2800);
}

/* ════════════════════════════════════════
   FETCH RECIPES
════════════════════════════════════════ */
async function fetchRecipes() {
    const grid = document.getElementById('recipesGrid');
    grid.innerHTML = `<div class="loader-state"><div class="spinner"></div><div>Loading recipes...</div></div>`;
    try {
        const res = await fetch(`${API_BASE}/recipes`, {
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(8000)
        });
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        allRecipes = await res.json();
        applyFilters();
    } catch (err) {
        grid.innerHTML = `
            <div class="api-error">
                <div class="err-icon">⚠️</div>
                <h3>Could not connect to the server</h3>
                <p>Make sure your FastAPI backend is running at <strong>${API_BASE}</strong><br>
                   and that CORS is enabled for this origin.</p>
                <button class="retry-btn" onclick="fetchRecipes()">↻ Retry</button>
            </div>`;
        document.getElementById('resultsInfo').textContent = '';
    }
}

/* ════════════════════════════════════════
   FILTER & SORT
════════════════════════════════════════ */
function applyFilters() {
    let recipes = [...allRecipes];

    if (activeFilter !== 'all') {
        recipes = recipes.filter(r =>
            r.diet === activeFilter || r.category === activeFilter
        );
    }

    if (activeSearch) {
        const q = activeSearch.toLowerCase();
        recipes = recipes.filter(r =>
            r.name.toLowerCase().includes(q) ||
            (r.description || '').toLowerCase().includes(q) ||
            (r.category || '').toLowerCase().includes(q) ||
            (r.diet || '').toLowerCase().includes(q) ||
            (Array.isArray(r.ingredients) ? r.ingredients.join(' ') : (r.ingredients || '')).toLowerCase().includes(q)
        );
    }

    const sortEl = document.getElementById('sortSelect');
    const sort = sortEl ? sortEl.value : 'newest';
    if      (sort === 'newest')    recipes.sort((a, b) => (b.id || 0) - (a.id || 0));
    else if (sort === 'time-asc')  recipes.sort((a, b) => (a.cook_time_minutes || 99) - (b.cook_time_minutes || 99));
    else if (sort === 'time-desc') recipes.sort((a, b) => (b.cook_time_minutes || 0) - (a.cook_time_minutes || 0));
    else if (sort === 'cal-asc')   recipes.sort((a, b) => (a.calories_per_serving || 9999) - (b.calories_per_serving || 9999));
    else if (sort === 'name')      recipes.sort((a, b) => a.name.localeCompare(b.name));

    renderRecipes(recipes);
}

// Expose globally so common.js can call it
window.applyFilters = applyFilters;

/* ════════════════════════════════════════
   RENDER GRID
════════════════════════════════════════ */
function renderRecipes(recipes) {
    const grid = document.getElementById('recipesGrid');
    const info = document.getElementById('resultsInfo');

    info.textContent = recipes.length
        ? `Showing ${recipes.length} recipe${recipes.length !== 1 ? 's' : ''}`
        : '';

    if (!recipes.length) {
        grid.innerHTML = `
            <div class="empty-state">
                <div class="big">🍽️</div>
                <h3>No recipes found</h3>
                <p>Try a different filter or search term.</p>
            </div>`;
        return;
    }

    grid.innerHTML = recipes.map((r, i) => {
        const cat      = r.category || 'quick';
        const icon     = CAT_ICONS[cat] || '🍽️';
        const dietLbl  = DIET_LABELS[r.diet] || '';
        const favoured = isFav(r.id);

        const meta = [
            r.cook_time_minutes ? `${r.cook_time_minutes} min` : '',
            r.servings ? `${r.servings} serving${r.servings !== 1 ? 's' : ''}` : '',
        ].filter(Boolean).join(' • ');

        const imgHTML = r.image_url
            ? `<img src="${esc(r.image_url)}" alt="${esc(r.name)}" class="hover-img"
                   onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
               <div class="img-placeholder" style="display:none;">${icon}</div>`
            : `<div class="img-placeholder">${icon}</div>`;

        return `
        <div class="recipe-card" data-id="${r.id}" style="animation-delay:${Math.min(i * 50, 350)}ms">
            <div class="recipe-img-wrap">${imgHTML}</div>
            <div class="recipe-summary">
                ${meta ? `<div class="recipe-meta-row">${esc(meta)}</div>` : ''}
                <div class="recipe-name">${esc(r.name)}</div>
                <p class="recipe-desc">${esc(r.description || '')}</p>
            </div>
            <div class="recipe-actions">
                <button class="fav-btn ${favoured ? 'active' : ''}"
                    data-id="${r.id}"
                    title="${favoured ? 'Remove from Favorites' : 'Save to Favorites'}"
                    onclick="event.stopPropagation();handleFavCardClick(${r.id},this)">
                    ${favoured ? '❤️' : '♡'}
                </button>
                <button class="view-btn" onclick="openModal(${r.id})">View</button>
            </div>
        </div>`;
    }).join('');

    bindCursorBadge();
}

/* ════════════════════════════════════════
   FAV BUTTON HANDLERS
════════════════════════════════════════ */
async function handleFavCardClick(id, btn) {
    btn.disabled = true;
    const saved = await toggleFav(id);
    syncCardFavBtn(id, saved);
    btn.disabled = false;
}

function syncCardFavBtn(id, saved) {
    document.querySelectorAll(`.fav-btn[data-id="${id}"]`).forEach(b => {
        b.textContent = saved ? '❤️' : '♡';
        b.classList.toggle('active', saved);
        b.title = saved ? 'Remove from Favorites' : 'Save to Favorites';
    });
}

/* ════════════════════════════════════════
   MODAL
════════════════════════════════════════ */
async function openModal(id) {
    try {
        let r = allRecipes.find(x => x.id === id);
        try {
            r = await fetch(`${API_BASE}/recipes/${id}`, { signal: AbortSignal.timeout(4000) })
                .then(res => res.ok ? res.json() : Promise.reject());
        } catch {}

        if (!r) return;
        currentRecipe = r;

        const icon     = CAT_ICONS[r.category] || '🍽️';
        const favoured = isFav(r.id);

        const imgWrap = document.getElementById('modalImgWrap');
        imgWrap.innerHTML = r.image_url
            ? `<img class="modal-img" src="${esc(r.image_url)}" alt="${esc(r.name)}"
                onerror="this.outerHTML='<div class=\'modal-img-placeholder\'>${icon}</div>'">`
            : `<div class="modal-img-placeholder">${icon}</div>`;

        document.getElementById('modalName').textContent = r.name;

        const meta = [
            r.cook_time_minutes    ? `<span>⏱ ${r.cook_time_minutes} min</span>`        : '',
            r.calories_per_serving ? `<span>🔥 ${r.calories_per_serving} kcal</span>`   : '',
            r.servings             ? `<span>👤 ${r.servings} servings</span>`            : '',
            r.difficulty           ? `<span>📊 ${cap(r.difficulty)}</span>`              : '',
            DIET_LABELS[r.diet]    ? `<span>${DIET_LABELS[r.diet]}</span>`               : '',
        ].filter(Boolean).join('<span style="color:var(--accent)">·</span>');
        document.getElementById('modalMeta').innerHTML = meta;

        const ings = Array.isArray(r.ingredients)
            ? r.ingredients
            : String(r.ingredients || '').split('\n').map(s => s.trim()).filter(Boolean);
        document.getElementById('modalIngredients').innerHTML =
            ings.length ? ings.map(i => `<li>${esc(i)}</li>`).join('') : '<li>No ingredients listed.</li>';

        const insts = Array.isArray(r.instructions)
            ? r.instructions
            : String(r.instructions || '').split('\n').map(s => s.trim()).filter(Boolean);
        document.getElementById('modalInstructions').innerHTML =
            insts.length ? insts.map(s => `<li>${esc(s)}</li>`).join('') : '<li>No instructions listed.</li>';

        const fb = document.getElementById('modalFavBtn');
        fb.textContent = favoured ? '❤️ Saved to Favorites' : '🤍 Save to Favorites';
        fb.className   = 'modal-fav-btn' + (favoured ? ' active' : '');

        document.getElementById('recipeModal').classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    } catch (e) {
        console.error('openModal error:', e);
    }
}

function closeModal() {
    document.getElementById('recipeModal').classList.add('hidden');
    document.body.style.overflow = '';
    currentRecipe = null;
}

/* ════════════════════════════════════════
   FILTER BUTTONS + SEARCH + SORT
════════════════════════════════════════ */
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeFilter = btn.dataset.filter;
        applyFilters();
    });
});

const searchInput = document.getElementById('searchInput');
if (searchInput) {
    let debounce;
    searchInput.addEventListener('input', function () {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
            activeSearch = this.value.trim();
            window.activeSearch = activeSearch;
            applyFilters();
        }, 200);
    });
    searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            this.value = '';
            activeSearch = '';
            window.activeSearch = '';
            applyFilters();
        }
    });
}

const sortSelect = document.getElementById('sortSelect');
if (sortSelect) sortSelect.addEventListener('change', applyFilters);

/* ════════════════════════════════════════
   MODAL EVENT LISTENERS
════════════════════════════════════════ */
document.getElementById('modalClose').addEventListener('click', closeModal);
document.getElementById('recipeModal').addEventListener('click', e => {
    if (e.target === document.getElementById('recipeModal')) closeModal();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
document.getElementById('modalFavBtn').addEventListener('click', async () => {
    if (!currentRecipe) return;
    const fb = document.getElementById('modalFavBtn');
    fb.disabled = true;
    const saved = await toggleFav(currentRecipe.id);
    fb.textContent = saved ? '❤️ Saved to Favorites' : '🤍 Save to Favorites';
    fb.className   = 'modal-fav-btn' + (saved ? ' active' : '');
    syncCardFavBtn(currentRecipe.id, saved);
    fb.disabled = false;
});

/* ════════════════════════════════════════
   UTILS
════════════════════════════════════════ */
function esc(s) {
    if (!s) return '';
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }

/* ════════════════════════════════════════
   CURSOR BADGE (smooth lerp follow)
════════════════════════════════════════ */
const badge = document.getElementById('cursor-badge');
let curX = 0, curY = 0, posX = 0, posY = 0;

document.addEventListener('mousemove', e => { curX = e.clientX; curY = e.clientY; });

function lerp(a, b, t) { return a + (b - a) * t; }
(function loop() {
    posX = lerp(posX, curX, 0.18);
    posY = lerp(posY, curY, 0.18);
    if (badge) { badge.style.left = posX + 'px'; badge.style.top = posY + 'px'; }
    requestAnimationFrame(loop);
})();

function bindCursorBadge() {
    document.querySelectorAll('.hover-img').forEach(img => {
        img.addEventListener('mouseenter', () => badge && badge.classList.add('visible'));
        img.addEventListener('mouseleave', () => badge && badge.classList.remove('visible'));
    });
}

/* ════════════════════════════════════════
   INIT
════════════════════════════════════════ */
loadFavsFromDB().then(() => fetchRecipes());
setInterval(fetchRecipes, 30000);