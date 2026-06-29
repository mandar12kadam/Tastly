/* ════════════════════════════════════════════════════════
   meal-plans.js  —  TASTLY
   Zero localStorage for plan data.
   Daily Meal Breakdown is built LIVE from GET /recipes
   filtered to the user's goal + diet preference.
   Stats (kcal target, protein, etc.) come from the saved
   meal_plan row.  Logout → reset, login → restore.
════════════════════════════════════════════════════════ */

const API_BASE = 'http://localhost:8000';

/* ── Session ── */
function getUser() {
    const keys = ['tastly_user','user','currentUser','loggedInUser','tastly_session'];
    for (const k of keys) {
        try { const p = JSON.parse(localStorage.getItem(k)); if (p && (p.id || p.user_id)) return p; } catch { }
    }
    return null;
}
const USER      = getUser();
const USER_ID   = USER?.id || USER?.user_id || null;
const USER_NAME = USER?.fullName || USER?.full_name || USER?.name || 'Guest';
const USER_DIET = USER?.diet || 'both';

function esc(s)        { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function capitalise(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
function shuffle(arr)  { const a=[...arr]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }

const CATEGORY_EMOJI = { breakfast:'🌅', lunch:'🥗', dinner:'🍽️', snack:'🍎', quick:'⚡', drink:'🥤', dessert:'🍮', default:'🍴' };

/* ════════════════════════════════════════════════════════
   LOGIN + API STATUS PILLS
════════════════════════════════════════════════════════ */
(function () {
    const dot  = document.getElementById('loginDot');
    const txt  = document.getElementById('loginPillText');
    const pill = document.getElementById('loginPill');
    if (USER_ID) {
        dot.className = 'mp-dot online'; txt.textContent = USER_NAME; pill.classList.add('online');
    } else {
        dot.className = 'mp-dot offline'; txt.textContent = 'Guest — not saved';
        document.getElementById('guestBanner')?.classList.remove('hidden');
    }
})();

(async function () {
    try {
        await fetch(API_BASE + '/health', { signal: AbortSignal.timeout(3000) });
        document.getElementById('apiDot').className        = 'mp-dot online';
        document.getElementById('apiPillText').textContent = 'API Online';
        document.getElementById('apiPill').classList.add('online');
    } catch {
        document.getElementById('apiDot').className        = 'mp-dot offline';
        document.getElementById('apiPillText').textContent = 'API Offline';
    }
})();

/* ════════════════════════════════════════════════════════
   FETCH SAVED MEAL PLAN STATS FROM DB
════════════════════════════════════════════════════════ */
async function loadPlanFromServer() {
    if (!USER_ID) return null;
    try {
        const res = await fetch(`${API_BASE}/meal-plan/${USER_ID}`, { signal: AbortSignal.timeout(6000) });
        if (!res.ok) return null;
        return await res.json();
    } catch { return null; }
}

/* ════════════════════════════════════════════════════════
   FETCH FITNESS PROFILE (for weight_delta fallback)
════════════════════════════════════════════════════════ */
async function loadFitnessProfile() {
    if (!USER_ID) return null;
    try {
        const res = await fetch(`${API_BASE}/fitness/profile/${USER_ID}`, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) return null;
        return await res.json();
    } catch { return null; }
}

/* ════════════════════════════════════════════════════════
   FETCH ALL RECIPES FROM DB
════════════════════════════════════════════════════════ */
async function fetchRecipes() {
    try {
        const res = await fetch(`${API_BASE}/recipes`, { signal: AbortSignal.timeout(6000) });
        if (!res.ok) return [];
        return await res.json();
    } catch { return []; }
}

/* ── Filter by user's diet preference ── */
function filterByDiet(recipes) {
    if (!USER_DIET || USER_DIET === 'both') return recipes;
    return recipes.filter(r => r.diet === 'both' || r.diet === USER_DIET);
}

/* ════════════════════════════════════════════════════════
   BUILD DAILY MEAL BREAKDOWN from live DB recipes
   Slots: Breakfast / Lunch / Dinner / Snacks
   Picks real recipes that match category + calorie target
════════════════════════════════════════════════════════ */
function buildMealBreakdown(recipes, direction, targetCalories) {
    const dietFiltered = filterByDiet(recipes);
    const pool         = dietFiltered.length ? dietFiltered : recipes;

    const SLOTS = [
        { id:'breakfast', emoji:'🌅', label:'Breakfast', pct:0.25, cats:['breakfast'] },
        { id:'lunch',     emoji:'🥗', label:'Lunch',     pct:0.35, cats:['lunch','quick'] },
        { id:'dinner',    emoji:'🍽️', label:'Dinner',    pct:0.30, cats:['dinner'] },
        { id:'snacks',    emoji:'🍎', label:'Snacks',    pct:0.10, cats:['snack','drink','dessert'] },
    ];

    const used = new Set();

    return SLOTS.map(slot => {
        const slotCal = Math.round(targetCalories * slot.pct);

        // 1. Match by category (prefer goal-appropriate calorie)
        let candidates = pool.filter(r => slot.cats.includes(r.category) && !used.has(r.id));

        // 2. Fallback: any unused recipe
        if (!candidates.length) candidates = pool.filter(r => !used.has(r.id));

        // 3. Last resort
        if (!candidates.length) candidates = [...pool];

        // Calorie-guided pick
        const withCal = candidates.filter(r => r.calories_per_serving > 0);
        let picked = null;
        if (withCal.length) {
            // For 'lose': prefer lower cal; 'gain': prefer higher; else closest
            if (direction === 'lose') {
                picked = [...withCal].sort((a,b) => a.calories_per_serving - b.calories_per_serving)[0];
            } else if (direction === 'gain') {
                picked = [...withCal].sort((a,b) => b.calories_per_serving - a.calories_per_serving)[0];
            } else {
                picked = withCal.reduce((best, r) =>
                    Math.abs(r.calories_per_serving - slotCal) < Math.abs(best.calories_per_serving - slotCal) ? r : best
                );
            }
        } else {
            picked = candidates[Math.floor(Math.random() * candidates.length)] || null;
        }

        if (picked) used.add(picked.id);

        return { slot, slotCal, recipe: picked };
    });
}

/* ════════════════════════════════════════════════════════
   RENDER FULL PLAN  (stats card + live meal breakdown)
════════════════════════════════════════════════════════ */
function renderPlan(planData, profileData, recipes) {
    const { direction, weeks, bmi, target_calories, protein_g, carbs_g, fats_g, tdee, weight_delta } = planData;

    // Weight delta with fallback to fitness profile
    let absDelta = parseFloat(weight_delta || 0);
    if (absDelta === 0 && profileData) {
        absDelta = Math.abs(parseFloat(profileData.desired_weight||0) - parseFloat(profileData.current_weight||0));
    }

    const dirLabel = { lose:'🔻 Lose', gain:'💪 Gain', maintain:'⚖️ Maintain' }[direction] || direction;

    // ── Stats card ──
    let html = `
    <div class="mp-summary-card">
        <div class="mp-summary-head">
            <div>
                <h3>Your Personalised Meal Plan</h3>
                <p class="mp-summary-sub">${dirLabel} ${absDelta.toFixed(1)} kg in ${weeks} weeks</p>
            </div>
            <span class="mp-saved-badge">✓ Saved to account</span>
        </div>
        <div class="mp-summary-grid">
            <div class="mp-stat"><div class="mp-stat-val">${target_calories}</div><div class="mp-stat-lbl">kcal / day</div></div>
            <div class="mp-stat"><div class="mp-stat-val">${protein_g}g</div><div class="mp-stat-lbl">Protein</div></div>
            <div class="mp-stat"><div class="mp-stat-val">${carbs_g}g</div><div class="mp-stat-lbl">Carbs</div></div>
            <div class="mp-stat"><div class="mp-stat-val">${fats_g}g</div><div class="mp-stat-lbl">Fats</div></div>
            <div class="mp-stat"><div class="mp-stat-val">${parseFloat(bmi).toFixed(1)}</div><div class="mp-stat-lbl">BMI</div></div>
            <div class="mp-stat"><div class="mp-stat-val">${tdee}</div><div class="mp-stat-lbl">TDEE</div></div>
        </div>
    </div>

    <h3 class="mp-section-title">Daily Meal Breakdown</h3>`;

    // ── Meal cards ──
    if (!recipes.length) {
        html += `<div class="mp-no-goal" style="padding:40px;">
            <div class="mp-no-goal-icon">🍽️</div>
            <h3>No recipes in database</h3>
            <p>Ask your admin to add recipes — they'll appear here automatically.</p>
        </div>`;
    } else {
        const breakdown = buildMealBreakdown(recipes, direction, target_calories);
        html += `<div class="meals-grid">`;

        breakdown.forEach(({ slot, slotCal, recipe: r }) => {
            const ingredients = r && Array.isArray(r.ingredients) ? r.ingredients : [];
            const displayName = r ? r.name : `${slot.label} Meal`;
            const cal         = r?.calories_per_serving || slotCal;
            const time        = r?.cook_time_minutes    ? `⏱ ${r.cook_time_minutes} min` : '';
            const diff        = r?.difficulty           ? capitalise(r.difficulty)        : '';
            const servings    = r?.servings             ? `${r.servings} serving${r.servings > 1 ? 's' : ''}` : '';

            html += `
            <div class="meal-card">
                <div>
                    <h4>${slot.emoji} ${esc(slot.label)}</h4>
                    <div style="font-size:13px;font-weight:700;color:var(--text);margin-bottom:8px;">${esc(displayName)}</div>
                    ${ingredients.length ? `<ul>${ingredients.slice(0,6).map(ing => `<li>${esc(ing)}</li>`).join('')}</ul>` : ''}
                    ${!ingredients.length && r?.description ? `<p style="font-size:12px;color:var(--muted);margin:0 0 8px;">${esc(r.description)}</p>` : ''}
                </div>
                <div class="meal-card-footer">
                    <p class="meal-total">
                        🔥 ${cal} kcal
                        ${time    ? ` &nbsp;·&nbsp; ${time}` : ''}
                        ${diff    ? ` &nbsp;·&nbsp; ${diff}` : ''}
                        ${servings ? ` &nbsp;·&nbsp; ${servings}` : ''}
                    </p>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
                        ${r ? `<a class="view-ingredients-btn" href="quick.html" style="font-size:11px;padding:6px 12px;">🔍 View Recipe</a>` : ''}
                        <span style="font-size:11px;color:var(--muted);align-self:center;">~${slotCal} kcal target</span>
                    </div>
                </div>
            </div>`;
        });

        html += `</div>`;
    }

    html += `
    <div class="mp-tips-box">
        <h3>💡 Tips</h3>
        <ul>
            <li>Drink 3–4 litres of water daily.</li>
            <li>Adjust portions based on hunger and weekly progress.</li>
            <li>Try <a href="quick.html">Quick Recipes</a> for easy meal prep ideas.</li>
            <li>Track your food spend in the <a href="budget.html">Budget</a> section.</li>
            <li>Head back to <a href="fitness.html">Fitness</a> to regenerate your plan anytime.</li>
        </ul>
    </div>`;

    document.getElementById('planArea').innerHTML = html;
}

/* ════════════════════════════════════════════════════════
   EMPTY STATES
════════════════════════════════════════════════════════ */
function renderNoPlan() {
    document.getElementById('planArea').innerHTML = `
    <div class="mp-no-goal">
        <div class="mp-no-goal-icon">🎯</div>
        <h3>No fitness goal set yet</h3>
        <p>Fill in the Fitness planner to get a personalised meal plan — it saves automatically to your account.</p>
        <a href="fitness.html" class="mp-goto-btn">Go to Fitness Planner →</a>
    </div>`;
}

function renderGuestWall() {
    document.getElementById('planArea').innerHTML = `
    <div class="mp-no-goal">
        <div class="mp-no-goal-icon">🔒</div>
        <h3>Login required</h3>
        <p>Your meal plan is saved to your account. Please log in to view it.</p>
        <a href="login.html" class="mp-goto-btn">Log In →</a>
        <p class="mp-login-nudge">Don't have an account? <a href="signup.html">Sign up free</a>.</p>
    </div>`;
}

/* ════════════════════════════════════════════════════════
   INIT — load everything in parallel
════════════════════════════════════════════════════════ */
(async function init() {
    const planArea = document.getElementById('planArea');
    planArea.innerHTML = '<p class="mp-empty">Loading your meal plan…</p>';

    if (!USER_ID) { renderGuestWall(); return; }

    // Fetch all three in parallel
    const [serverData, profileData, recipes] = await Promise.all([
        loadPlanFromServer(),
        loadFitnessProfile(),
        fetchRecipes(),
    ]);

    if (!serverData) { renderNoPlan(); return; }

    renderPlan(serverData, profileData, recipes);
})();