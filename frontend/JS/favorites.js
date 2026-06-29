// Favourites page — TASTLY
// Uses identical card/modal structure as quick.html
(function () {
    'use strict';

    const API_BASE = 'http://localhost:8000';

    const CAT_ICONS = {
        quick: '⚡', breakfast: '🌅', lunch: '🥗',
        dinner: '🍛', snack: '🥨', drink: '🍵', dessert: '🍮'
    };
    const DIET_LABELS = {
        vegetarian: '🥦 Veg', 'non-vegetarian': '🍗 Non-Veg',
        vegan: '🌱 Vegan', both: '🔀 Both'
    };

    let allFavourites = [];   // full recipe objects from DB
    let currentRecipe = null; // recipe open in modal

    /* ── Auth ──────────────────────────────────────── */
    function getUser() {
        const keys = ['loggedInUser', 'tastly_user', 'currentUser', 'user'];
        for (const key of keys) {
            try {
                const u = JSON.parse(localStorage.getItem(key) || 'null');
                if (u && u.id) return u;
            } catch {}
        }
        return null;
    }

    /* ── Escape ────────────────────────────────────── */
    function esc(s) {
        return s ? String(s)
            .replace(/&/g,'&amp;').replace(/</g,'&lt;')
            .replace(/>/g,'&gt;').replace(/"/g,'&quot;') : '';
    }
    function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }

    /* ── Badge ─────────────────────────────────────── */
    function setBadge(n) {
        const b = document.getElementById('favBadge');
        if (b) { b.textContent = n; b.classList.add('bump'); setTimeout(()=>b.classList.remove('bump'),300); }
    }

    /* ── Render grid — IDENTICAL card HTML to quick.js ── */
    function renderGrid(recipes) {
        const grid = document.getElementById('recipesGrid');

        if (!recipes || recipes.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <div class="big">💔</div>
                    <h3>No favourites yet</h3>
                    <p>Tap ♡ on any recipe in <a href="quick.html" style="color:var(--brown);font-weight:600;">Quick Recipes</a> to save it here.</p>
                </div>`;
            setBadge(0);
            return;
        }

        setBadge(recipes.length);

        grid.innerHTML = recipes.map((r, i) => {
            const cat  = r.category || 'quick';
            const icon = CAT_ICONS[cat] || '🍽️';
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
            <div class="recipe-card" data-id="${r.id}" style="animation:card-in .35s ${Math.min(i*60,400)}ms both">
                <div class="recipe-img-wrap">${imgHTML}</div>
                <div class="recipe-summary">
                    ${meta ? `<div class="recipe-meta-row">${esc(meta)}</div>` : ''}
                    <div class="recipe-name">${esc(r.name)}</div>
                    <p class="recipe-desc">${esc(r.description || '')}</p>
                </div>
                <div class="recipe-actions">
                    <button class="fav-btn active" data-id="${r.id}"
                        title="Remove from Favourites"
                        onclick="event.stopPropagation();removeFav(${r.id},this)">❤️</button>
                    <button class="view-btn" onclick="openModal(${r.id})">View</button>
                </div>
            </div>`;
        }).join('');
    }

    /* ── Remove from favourites ────────────────────── */
    window.removeFav = async function(id, btn) {
        const user = getUser();
        if (!user) return;
        btn.disabled = true;
        btn.textContent = '…';
        try {
            const res = await fetch(`${API_BASE}/favourites/remove`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: Number(user.id), recipe_id: Number(id) })
            });
            if (!res.ok) throw new Error();
            // Remove from local list and re-render
            allFavourites = allFavourites.filter(r => r.id !== id);
            renderGrid(allFavourites);
            // Close modal if it was open for this recipe
            if (currentRecipe && currentRecipe.id === id) closeModal();
        } catch {
            btn.disabled = false;
            btn.textContent = '❤️';
            showToast('Could not remove — please try again', 'error');
        }
    };

    /* ── Modal — identical to quick.js ─────────────── */
    window.openModal = function(id) {
        const r = allFavourites.find(x => x.id === id);
        if (!r) return;
        currentRecipe = r;

        const icon = CAT_ICONS[r.category] || '🍽️';

        const imgWrap = document.getElementById('modalImgWrap');
        imgWrap.innerHTML = r.image_url
            ? `<img class="modal-img" src="${esc(r.image_url)}" alt="${esc(r.name)}"
                 onerror="this.outerHTML='<div class=\'modal-img-placeholder\'>${icon}</div>'">`
            : `<div class="modal-img-placeholder">${icon}</div>`;

        document.getElementById('modalName').textContent = r.name;

        const meta = [
            r.cook_time_minutes    ? `<span>⏱ ${r.cook_time_minutes} min</span>`       : '',
            r.calories_per_serving ? `<span>🔥 ${r.calories_per_serving} kcal</span>`  : '',
            r.servings             ? `<span>👤 ${r.servings} servings</span>`           : '',
            r.difficulty           ? `<span>📊 ${cap(r.difficulty)}</span>`             : '',
            DIET_LABELS[r.diet]    ? `<span>${DIET_LABELS[r.diet]}</span>`              : '',
        ].filter(Boolean).join('<span style="color:var(--accent)">·</span>');
        document.getElementById('modalMeta').innerHTML = meta;

        const ings = Array.isArray(r.ingredients) ? r.ingredients
            : String(r.ingredients||'').split('\n').map(s=>s.trim()).filter(Boolean);
        document.getElementById('modalIngredients').innerHTML =
            ings.length ? ings.map(i=>`<li>${esc(i)}</li>`).join('') : '<li>No ingredients listed.</li>';

        const insts = Array.isArray(r.instructions) ? r.instructions
            : String(r.instructions||'').split('\n').map(s=>s.trim()).filter(Boolean);
        document.getElementById('modalInstructions').innerHTML =
            insts.length ? insts.map(s=>`<li>${esc(s)}</li>`).join('') : '<li>No instructions listed.</li>';

        document.getElementById('recipeModal').classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    };

    function closeModal() {
        document.getElementById('recipeModal').classList.add('hidden');
        document.body.style.overflow = '';
        currentRecipe = null;
    }

    document.getElementById('modalClose').addEventListener('click', closeModal);
    document.getElementById('recipeModal').addEventListener('click', e => {
        if (e.target === document.getElementById('recipeModal')) closeModal();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

    // Remove from modal
    document.getElementById('modalRemoveBtn').addEventListener('click', () => {
        if (!currentRecipe) return;
        const btn = document.querySelector(`.fav-btn[data-id="${currentRecipe.id}"]`);
        removeFav(currentRecipe.id, btn || document.getElementById('modalRemoveBtn'));
    });

    /* ── Search ────────────────────────────────────── */
    document.getElementById('searchInput').addEventListener('input', function () {
        const q = this.value.toLowerCase();
        document.querySelectorAll('.recipe-card').forEach(card => {
            const name = card.querySelector('.recipe-name')?.textContent.toLowerCase() || '';
            const desc = card.querySelector('.recipe-desc')?.textContent.toLowerCase() || '';
            card.style.display = (name.includes(q) || desc.includes(q)) ? '' : 'none';
        });
    });

    /* ── Toast ─────────────────────────────────────── */
    let _tt;
    function showToast(msg, type='info') {
        let t = document.getElementById('_toast');
        if (!t) {
            t = document.createElement('div'); t.id = '_toast';
            t.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%) translateY(20px);background:#333;color:#fff;padding:10px 20px;border-radius:8px;font-size:.9rem;z-index:9999;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none';
            document.body.appendChild(t);
        }
        t.style.background = {error:'#c0392b',success:'#2e7d32',warn:'#b06000'}[type]||'#444';
        t.textContent = msg;
        requestAnimationFrame(()=>{ t.style.opacity='1'; t.style.transform='translateX(-50%) translateY(0)'; });
        clearTimeout(_tt);
        _tt = setTimeout(()=>{ t.style.opacity='0'; t.style.transform='translateX(-50%) translateY(20px)'; }, 2800);
    }

    /* ── Init ──────────────────────────────────────── */
    async function init() {
        const user  = getUser();
        const grid  = document.getElementById('recipesGrid');

        if (!user) {
            grid.innerHTML = `
                <div class="empty-state">
                    <div class="big">🔒</div>
                    <h3>Not logged in</h3>
                    <p><a href="login.html" style="color:var(--brown);font-weight:600;">Log in</a> to see your favourites.</p>
                </div>`;
            setBadge(0);
            return;
        }

        grid.innerHTML = `<div class="loader-state"><div class="spinner"></div><div>Loading your favourites…</div></div>`;

        try {
            const res = await fetch(`${API_BASE}/favourites/${user.id}`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            allFavourites = await res.json();
            renderGrid(allFavourites);
        } catch (err) {
            grid.innerHTML = `
                <div class="api-error">
                    <div class="err-icon">⚠️</div>
                    <h3>Could not load favourites</h3>
                    <p>Make sure your backend is running at <strong>${API_BASE}</strong>.<br><small>${err.message}</small></p>
                    <button class="retry-btn" onclick="location.reload()">↻ Retry</button>
                </div>`;
        }
    }

    init();
})();