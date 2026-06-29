/* ══════════════════════════════════════════════════════
   MY PLAN — myplan.js
   Fully server-driven. Zero localStorage for plan data.
   Only reads localStorage for the session user object
   set by the login page.
   Added: kcal (calories) field on every plan entry.
══════════════════════════════════════════════════════ */

const API_BASE = 'http://localhost:8000';
const DAYS     = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

/* ── Session ─────────────────────────────────────── */
function getUser() {
    const keys = ['tastly_user','user','currentUser','loggedInUser','tastly_session'];
    for (const k of keys) {
        try {
            const p = JSON.parse(localStorage.getItem(k));
            if (p && (p.id || p.user_id)) return p;
        } catch { }
    }
    return null;
}
const USER      = getUser();
const USER_ID   = USER?.id || USER?.user_id || null;
const USER_NAME = USER?.fullName || USER?.full_name || USER?.name || 'Guest';

/* ── In-memory plan state ────────────────────────── */
// plans = array of {id, week, day, time, recipe, kcal, notes}
let plans      = [];
let activeWeek = 1;

/* ── Tiny UUID generator ─────────────────────────── */
function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* ══════════════════════════════════════════════════
   SESSION PILL
══════════════════════════════════════════════════ */
function renderSessionPill() {
    const el = document.getElementById('sessionPill');
    if (!el) return;
    if (USER_ID) {
        el.innerHTML =
            `<span class="session-pill online">
                <span class="session-dot"></span>
                Logged in as <strong style="margin-left:3px;">${esc(USER_NAME)}</strong>
             </span>`;
    } else {
        el.innerHTML =
            `<span class="session-pill offline">
                <span class="session-dot"></span>
                Not logged in —
                <a href="login.html" style="color:#8b6f47;font-weight:700;text-decoration:underline;margin-left:3px;">Log in</a>
                to save your plan
             </span>`;
    }
}

/* ══════════════════════════════════════════════════
   LOAD FROM SERVER  (source of truth)
══════════════════════════════════════════════════ */
async function loadFromServer() {
    if (!USER_ID) { renderGuestWall(); return; }
    showLoader(true);
    try {
        const res = await fetch(`${API_BASE}/my-plan/${USER_ID}`, {
            signal: AbortSignal.timeout(7000)
        });
        if (res.ok) {
            const data = await res.json();
            plans = Array.isArray(data.plans) ? data.plans : [];
        } else {
            plans = [];
            toast('Could not load plan from server.', true);
        }
    } catch {
        plans = [];
        toast('Cannot reach server. Is the API running?', true);
    }
    showLoader(false);
    renderWeek();
}

/* ══════════════════════════════════════════════════
   SAVE TO SERVER  (full plans[] as JSON blob)
══════════════════════════════════════════════════ */
async function saveToServer() {
    if (!USER_ID) return;
    try {
        const res = await fetch(`${API_BASE}/my-plan/save`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ user_id: USER_ID, plans_json: JSON.stringify(plans) }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            toast('Save error: ' + (err.detail || 'Unknown'), true);
        }
    } catch {
        toast('Cannot reach server — changes may not be saved.', true);
    }
}

/* ══════════════════════════════════════════════════
   SUBMIT — Add or Update
══════════════════════════════════════════════════ */
async function submitPlan() {
    if (!USER_ID) { toast('Please log in to manage your plan.', true); return; }

    const week   = parseInt(document.getElementById('fWeek').value);
    const day    = document.getElementById('fDay').value;
    const time   = document.getElementById('fTime').value.trim();
    const recipe = document.getElementById('fRecipe').value.trim();
    const kcal   = parseInt(document.getElementById('fKcal').value) || null;
    const notes  = document.getElementById('fNotes').value.trim();
    const editId = document.getElementById('fEditId').value;

    if (!time)   { toast('Enter a meal / time.', true);    return; }
    if (!recipe) { toast('Enter a recipe name.', true);    return; }
    if (kcal !== null && (kcal < 0 || kcal > 9999)) {
        toast('Calories must be between 0 and 9999.', true);
        return;
    }

    const btn = document.getElementById('submitBtn');
    btn.disabled    = true;
    btn.textContent = editId ? 'Saving…' : 'Adding…';

    if (editId) {
        const idx = plans.findIndex(p => p.id === editId);
        if (idx > -1) {
            plans[idx] = { ...plans[idx], week, day, time, recipe, kcal, notes };
        }
    } else {
        plans.push({ id: uid(), week, day, time, recipe, kcal, notes });
    }

    await saveToServer();

    // Sync active week to the week just added/edited
    activeWeek = week;
    setActiveTab(week);

    cancelEdit();
    btn.disabled    = false;
    btn.textContent = 'Add to Plan';
    renderWeek();
    toast(editId ? '✓ Entry updated!' : '✓ Added to plan!');
}

/* ══════════════════════════════════════════════════
   DELETE single entry
══════════════════════════════════════════════════ */
async function deleteEntry(id) {
    if (!confirm('Remove this meal from your plan?')) return;
    plans = plans.filter(p => p.id !== id);
    await saveToServer();
    renderWeek();
    toast('Entry removed.');
}

/* ══════════════════════════════════════════════════
   EDIT — populate form
══════════════════════════════════════════════════ */
function editEntry(id) {
    const p = plans.find(e => e.id === id);
    if (!p) return;

    document.getElementById('fWeek').value   = p.week;
    document.getElementById('fDay').value    = p.day;
    document.getElementById('fTime').value   = p.time;
    document.getElementById('fRecipe').value = p.recipe;
    document.getElementById('fKcal').value   = p.kcal || '';
    document.getElementById('fNotes').value  = p.notes || '';
    document.getElementById('fEditId').value = p.id;

    document.getElementById('formTitle').textContent   = '✏️ Edit Meal';
    document.getElementById('submitBtn').textContent   = 'Save Changes';
    document.getElementById('cancelBtn').style.display = 'inline-flex';
    document.getElementById('formPanel').classList.add('editing');

    document.getElementById('formPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cancelEdit() {
    document.getElementById('fWeek').value   = activeWeek;
    document.getElementById('fDay').value    = 'Monday';
    document.getElementById('fTime').value   = '';
    document.getElementById('fRecipe').value = '';
    document.getElementById('fKcal').value   = '';
    document.getElementById('fNotes').value  = '';
    document.getElementById('fEditId').value = '';

    document.getElementById('formTitle').textContent    = '➕ Add Meal';
    document.getElementById('submitBtn').textContent    = 'Add to Plan';
    document.getElementById('cancelBtn').style.display  = 'none';
    document.getElementById('formPanel').classList.remove('editing');
}

/* ══════════════════════════════════════════════════
   CLEAR whole week
══════════════════════════════════════════════════ */
async function clearWeek(week) {
    if (!confirm(`Clear all meals from Week ${week}?`)) return;
    plans = plans.filter(p => p.week !== week);
    await saveToServer();
    renderWeek();
    toast(`Week ${week} cleared.`);
}

/* ══════════════════════════════════════════════════
   WEEK TAB SWITCHING
══════════════════════════════════════════════════ */
function switchWeek(week) {
    activeWeek = week;
    setActiveTab(week);
    document.getElementById('fWeek').value = week;
    cancelEdit();
    renderWeek();
}

function setActiveTab(week) {
    document.querySelectorAll('.week-tab').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.week) === week);
    });
}

/* ══════════════════════════════════════════════════
   RENDER — week view
══════════════════════════════════════════════════ */
function renderWeek() {
    const display = document.getElementById('planDisplay');
    if (!USER_ID) { renderGuestWall(); return; }

    const weekPlans = plans.filter(p => p.week === activeWeek);

    // Sort by day order, then by time string
    const dayOrder = {};
    DAYS.forEach((d, i) => dayOrder[d] = i);
    weekPlans.sort((a, b) => {
        const dd = dayOrder[a.day] - dayOrder[b.day];
        if (dd !== 0) return dd;
        return (a.time || '').localeCompare(b.time || '');
    });

    // Group by day
    const byDay = {};
    DAYS.forEach(d => byDay[d] = []);
    weekPlans.forEach(p => { if (byDay[p.day]) byDay[p.day].push(p); });

    // Total kcal for the week
    const totalKcal = weekPlans.reduce((sum, p) => sum + (p.kcal || 0), 0);
    const hasKcal   = weekPlans.some(p => p.kcal);
    const hasEntries = weekPlans.length > 0;

    let html = `
        <div class="week-meta-bar">
            <div class="week-meta-left">
                <span class="week-meal-count">${weekPlans.length} meal${weekPlans.length !== 1 ? 's' : ''} planned for Week ${activeWeek}</span>
                ${hasKcal ? `<span class="week-kcal-total">🔥 ${totalKcal.toLocaleString()} kcal this week</span>` : ''}
            </div>
            ${hasEntries ? `<button class="btn-clear-week" onclick="clearWeek(${activeWeek})">🗑 Clear Week ${activeWeek}</button>` : ''}
        </div>
        <div class="myplan-display">
    `;

    if (!hasEntries) {
        html += `
            <div class="week-empty">
                <div class="week-empty-icon">📋</div>
                <p>No meals planned for Week ${activeWeek} yet.</p>
                <p style="margin-top:6px;font-size:12px;">Use the form on the left to add meals.</p>
            </div>
        `;
    } else {
        DAYS.forEach(day => {
            const items = byDay[day];
            if (!items.length) return; // skip empty days

            const dayKcal = items.reduce((s, p) => s + (p.kcal || 0), 0);
            const dayHasKcal = items.some(p => p.kcal);

            html += `
            <div class="day-card">
                <div class="day-card-head">
                    <div class="day-card-head-left">
                        <span class="day-card-title">${day}</span>
                        <span class="day-count-badge">${items.length} meal${items.length !== 1 ? 's' : ''}</span>
                    </div>
                    ${dayHasKcal ? `<span class="day-kcal-badge">🔥 ${dayKcal.toLocaleString()} kcal</span>` : ''}
                </div>
                <ul class="day-items">
            `;
            items.forEach(p => {
                html += `
                <li class="plan-item">
                    <span class="plan-item-time">${esc(p.time)}</span>
                    <div class="plan-item-body">
                        <div class="plan-item-recipe">${esc(p.recipe)}</div>
                        <div class="plan-item-meta">
                            ${p.kcal ? `<span class="plan-item-kcal">🔥 ${Number(p.kcal).toLocaleString()} kcal</span>` : ''}
                            ${p.notes ? `<span class="plan-item-notes">${esc(p.notes)}</span>` : ''}
                        </div>
                    </div>
                    <div class="plan-item-controls">
                        <button class="pi-btn"     onclick="editEntry('${p.id}')">✏️ Edit</button>
                        <button class="pi-btn del" onclick="deleteEntry('${p.id}')">✕ Remove</button>
                    </div>
                </li>`;
            });
            html += `</ul></div>`;
        });
    }

    html += `</div>`; // /myplan-display
    display.innerHTML = html;
}

/* ── Guest wall ─────────────────────────────────── */
function renderGuestWall() {
    const display = document.getElementById('planDisplay');
    display.innerHTML = `
        <div class="guest-wall">
            <div class="guest-wall-icon">🔒</div>
            <h3>Login Required</h3>
            <p>Your weekly meal plan is saved to your account.<br>Please log in to create and manage your plan.</p>
            <a href="login.html" class="mp-btn mp-btn-primary" style="display:inline-block;text-decoration:none;padding:10px 28px;">
                Log In
            </a>
        </div>`;

    const form = document.getElementById('formPanel');
    if (form) {
        form.style.opacity       = '.45';
        form.style.pointerEvents = 'none';
    }
}

/* ── Loader ─────────────────────────────────────── */
function showLoader(on) {
    const display = document.getElementById('planDisplay');
    if (on) {
        display.innerHTML =
            `<div class="mp-loader"><span class="mp-spinner"></span>Loading your plan…</div>`;
    }
}

/* ── Toast ──────────────────────────────────────── */
function toast(msg, err = false) {
    const t = document.getElementById('mp-toast');
    t.style.background = err ? '#d9534f' : '#4caf7d';
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(t._t);
    t._t = setTimeout(() => t.style.display = 'none', 3200);
}

/* ── Escape HTML ────────────────────────────────── */
function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c =>
        ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

/* ══════════════════════════════════════════════════
   INIT
══════════════════════════════════════════════════ */

// 1. Session pill
renderSessionPill();

// 2. Week tabs
document.querySelectorAll('.week-tab').forEach(btn => {
    btn.addEventListener('click', () => switchWeek(parseInt(btn.dataset.week)));
});

// 3. Sync form week selector
document.getElementById('fWeek').value = activeWeek;

// 4. Load from server (only source of truth)
loadFromServer();