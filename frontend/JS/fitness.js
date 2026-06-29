/* ════════════════════════════════════════════════════════
   fitness.js  —  TASTLY
   Zero localStorage for plan data.
   Meal Suggestions + Meal Plan Breakdown use REAL recipes
   from GET /recipes (the live database).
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
const USER_DIET = USER?.diet || 'both';

/* ── Dates ── */
const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const todayStr  = () => new Date().toISOString().slice(0, 10);
const todayName = () => DAY_NAMES[new Date().getDay()];
const fmtDate   = d => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

document.getElementById('calDateBadge').textContent = fmtDate(todayStr());
document.getElementById('wkDayBadge').textContent   = todayName();

function esc(s)         { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function capitalise(s)  { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
function shuffle(arr)   { const a=[...arr]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }

const CATEGORY_EMOJI = { breakfast:'🌅', lunch:'🥗', dinner:'🍽️', snack:'🍎', quick:'⚡', drink:'🥤', dessert:'🍮', default:'🍴' };

/* ════════════════════════════════════════════════════════
   API HEALTH
════════════════════════════════════════════════════════ */
(async () => {
    try {
        const r = await fetch(API_BASE + '/health', { signal: AbortSignal.timeout(3000) });
        if (r.ok) {
            document.getElementById('apiDot').className        = 'fit-api-dot online';
            document.getElementById('apiPillText').textContent = 'API Online';
            document.getElementById('apiPill').classList.add('online');
        } else throw 0;
    } catch {
        document.getElementById('apiDot').className        = 'fit-api-dot offline';
        document.getElementById('apiPillText').textContent = 'API Offline';
    }
})();

/* ════════════════════════════════════════════════════════
   FETCH RECIPES FROM DB  (cached for the page session)
════════════════════════════════════════════════════════ */
let _recipesCache = null;

async function fetchRecipes() {
    if (_recipesCache) return _recipesCache;
    try {
        const res = await fetch(`${API_BASE}/recipes`, { signal: AbortSignal.timeout(6000) });
        if (!res.ok) return [];
        _recipesCache = await res.json();
        return _recipesCache;
    } catch { return []; }
}

/* ── Filter by user's diet preference ── */
function filterByDiet(recipes) {
    if (!USER_DIET || USER_DIET === 'both') return recipes;
    return recipes.filter(r => r.diet === 'both' || r.diet === USER_DIET);
}

/* ── Filter/sort by fitness goal calorie preference ── */
function filterByGoal(recipes, goal) {
    const withCal = recipes.filter(r => r.calories_per_serving > 0);
    const pool    = withCal.length ? withCal : recipes;
    if (goal === 'lose') {
        const low = pool.filter(r => r.calories_per_serving <= 450);
        return low.length >= 3 ? low : [...pool].sort((a,b) => a.calories_per_serving - b.calories_per_serving);
    } else if (goal === 'gain') {
        const high = pool.filter(r => r.calories_per_serving >= 400);
        return high.length >= 3 ? high : [...pool].sort((a,b) => b.calories_per_serving - a.calories_per_serving);
    } else {
        const mid = pool.filter(r => r.calories_per_serving >= 250 && r.calories_per_serving <= 550);
        return mid.length >= 3 ? mid : pool;
    }
}

/* ════════════════════════════════════════════════════════
   FITNESS MATH  (Mifflin-St Jeor)
════════════════════════════════════════════════════════ */
function calcBMR(sex, w, h, age) {
    return sex === 'male'
        ? 10*w + 6.25*h - 5*age + 5
        : 10*w + 6.25*h - 5*age - 161;
}
function calcPlan(sex, age, w, h, dw, act, prefW, goal) {
    const bmr   = calcBMR(sex, w, h, age);
    const tdee  = Math.round(bmr * act);
    const bmi   = (w / Math.pow(h/100, 2)).toFixed(1);
    const diff  = dw - w;
    const weeks = prefW || Math.ceil(Math.abs(diff) / (diff < 0 ? 0.5 : 0.25));
    const delta = goal === 'maintain' ? 0 : Math.round((diff / weeks) * 7700 / 7);
    const daily = Math.max(1200, Math.round(tdee + delta));
    return { bmr: Math.round(bmr), tdee, daily, weeks, bmi, diff: Math.abs(diff).toFixed(1), dir: diff<0?'lose':diff>0?'gain':'maintain' };
}

/* ════════════════════════════════════════════════════════
   WORKOUT PLANS
════════════════════════════════════════════════════════ */
const WK_PLANS = {
    lose: {
        Monday:    { type:'Cardio + Core',     ex:['20 min jog or brisk walk','3×15 Crunches','3×15 Leg Raises','3×30s Plank','3×12 Bicycle Crunches'] },
        Tuesday:   { type:'Upper Body',        ex:['3×12 Push-ups','3×10 Dumbbell Rows','3×12 Shoulder Press','3×15 Tricep Dips','3×12 Bicep Curls'] },
        Wednesday: { type:'Active Recovery',   ex:['30 min easy walk','10 min full-body stretch','5 min deep breathing'] },
        Thursday:  { type:'Lower Body',        ex:['3×15 Bodyweight Squats','3×12 Lunges (each leg)','3×15 Glute Bridges','3×12 Calf Raises','3×30s Wall Sit'] },
        Friday:    { type:'HIIT',              ex:['5 min warm-up','20 min HIIT — 30s on / 30s off','Burpees · Jump Squats · High Knees · Mountain Climbers','5 min cool-down'] },
        Saturday:  { type:'Full Body',         ex:['3×10 Deadlift (light)','3×12 Push-ups','3×15 Squats','3×12 Bent-over Rows','3×30s Plank'] },
        Sunday:    { type:'Rest & Stretch',    ex:['Full-body stretch 20 min','Foam rolling','Hydrate well 💧'] },
    },
    gain: {
        Monday:    { type:'Chest & Triceps',   ex:['4×8 Bench Press','3×10 Incline DB Press','3×12 Chest Flies','3×10 Tricep Pushdown','3×8 Close-grip Bench'] },
        Tuesday:   { type:'Back & Biceps',     ex:['4×8 Pull-ups / Lat Pulldown','3×10 Barbell Rows','3×12 DB Curls','3×10 Hammer Curls','3×12 Face Pulls'] },
        Wednesday: { type:'Rest / Light Cardio',ex:['20 min easy jog','Stretching 10 min'] },
        Thursday:  { type:'Legs',              ex:['4×8 Barbell Squats','3×10 Romanian Deadlift','3×12 Leg Press','3×15 Leg Curl','4×12 Calf Raises'] },
        Friday:    { type:'Shoulders & Core',  ex:['4×10 Overhead Press','3×12 Lateral Raises','3×10 Front Raises','3×20 Crunches','3×30s Plank'] },
        Saturday:  { type:'Full Body Power',   ex:['3×5 Deadlift (heavy)','3×6 Bench Press','3×6 Squat','3×10 Pull-ups'] },
        Sunday:    { type:'Rest',              ex:['Complete rest','Eat at calorie surplus 🍽️','Sleep 8 hours 😴'] },
    },
    maintain: {
        Monday:    { type:'Full Body',         ex:['3×12 Squats','3×12 Push-ups','3×10 Rows','3×12 Lunges','3×30s Plank'] },
        Tuesday:   { type:'Cardio',            ex:['30 min jog or cycling','10 min core work'] },
        Wednesday: { type:'Yoga / Stretch',    ex:['20 min yoga flow','Hip flexor stretch','Shoulder mobility'] },
        Thursday:  { type:'Strength',          ex:['3×10 Deadlift','3×12 Press','3×10 Pull-ups','3×15 Dips'] },
        Friday:    { type:'Cardio + Core',     ex:['25 min run','3×20 Crunches','3×15 Leg Raises','3×30s Plank'] },
        Saturday:  { type:'Sport / Activity',  ex:['Badminton / Swimming / Cycling','30–60 min moderate intensity'] },
        Sunday:    { type:'Rest',              ex:['Rest and recover','Stay hydrated 💧'] },
    },
};

/* ════════════════════════════════════════════════════════
   STATE
════════════════════════════════════════════════════════ */
let currentPlan = null;
let calTarget   = 0;
let foodEntries = [];
let workoutDone = false;

/* ════════════════════════════════════════════════════════
   FORM SUBMIT
════════════════════════════════════════════════════════ */
document.getElementById('fitnessForm').addEventListener('submit', async e => {
    e.preventDefault();
    const sex  = document.getElementById('sex').value;
    const age  = parseInt(document.getElementById('age').value);
    const w    = parseFloat(document.getElementById('currentWeight').value);
    const h    = parseFloat(document.getElementById('height').value);
    const dw   = parseFloat(document.getElementById('desiredWeight').value);
    const act  = parseFloat(document.getElementById('activity').value);
    const pW   = parseInt(document.getElementById('weeks').value) || null;
    const goal = document.querySelector('input[name="goal"]:checked')?.value || 'lose';

    const btn = document.getElementById('submitBtn');
    btn.disabled = true; btn.textContent = 'Calculating…';

    const p = calcPlan(sex, age, w, h, dw, act, pW, goal);
    currentPlan = { sex, age, w, h, dw, act, goal, ...p };
    calTarget   = p.daily;

    showStatsStrip(p);
    showResultBox(p, goal, dw);
    showWorkout(goal);
    showMealPlanNudge();
    renderCalTracker();

    // Fetch real recipes, then show suggestions + save plan
    const recipes = await fetchRecipes();
    showMeals(goal, recipes);
    await Promise.all([
        saveFitnessProfileToDB(currentPlan),
        saveMealPlanToDB(currentPlan, recipes),
    ]);

    btn.disabled = false; btn.textContent = 'Regenerate Plan →';
});

/* ════════════════════════════════════════════════════════
   🍽️ MEAL SUGGESTIONS — from live DB recipes
════════════════════════════════════════════════════════ */
async function showMeals(goal, recipes) {
    const mealList = document.getElementById('mealList');
    mealList.innerHTML = '<p class="fit-hint">Loading recipes…</p>';

    if (!recipes) recipes = await fetchRecipes();

    if (!recipes.length) {
        mealList.innerHTML = '<p class="fit-hint">No recipes in database yet. Ask admin to add some.</p>';
        return;
    }

    const dietFiltered = filterByDiet(recipes);
    const pool         = dietFiltered.length ? dietFiltered : recipes;
    const goalFiltered = filterByGoal(pool, goal);
    const picked       = shuffle(goalFiltered).slice(0, 5);

    mealList.innerHTML = picked.map(r => {
        const emoji = CATEGORY_EMOJI[r.category] || CATEGORY_EMOJI.default;
        const cal   = r.calories_per_serving ? `🔥 ${r.calories_per_serving} kcal` : '🔥 — kcal';
        const time  = r.cook_time_minutes    ? ` &nbsp;·&nbsp; ⏱ ${r.cook_time_minutes} min` : '';
        const tag   = capitalise(r.difficulty || r.category || 'Recipe');
        return `
        <div class="fit-meal-row" onclick="window.location='quick.html'" style="cursor:pointer;" title="View recipe">
            <span class="fit-meal-icon">${emoji}</span>
            <div class="fit-meal-info">
                <div class="fit-meal-name">${esc(r.name)}</div>
                <div class="fit-meal-meta">${cal}${time}</div>
            </div>
            <span class="fit-meal-tag">${esc(tag)}</span>
        </div>`;
    }).join('');
}

/* ════════════════════════════════════════════════════════
   BUILD MEALS ARRAY for meal_plans table — real DB recipes
   Maps recipes to breakfast / lunch / dinner / snack slots
════════════════════════════════════════════════════════ */
function buildMealsFromRecipes(recipes, direction, targetCalories) {
    const dietFiltered = filterByDiet(recipes);
    const pool         = dietFiltered.length ? dietFiltered : recipes;

    const SLOTS = [
        { id:'breakfast',   label:'🌅 Breakfast',    pct:0.25, cats:['breakfast'] },
        { id:'lunch',       label:'🥗 Lunch',         pct:0.35, cats:['lunch','quick'] },
        { id:'dinner',      label:'🍽️ Dinner',        pct:0.30, cats:['dinner'] },
        { id:'snacks',      label:'🍎 Snacks',         pct:0.10, cats:['snack','drink','dessert'] },
    ];

    const used = new Set();

    return SLOTS.map(slot => {
        const slotCal   = Math.round(targetCalories * slot.pct);

        // 1) Match by category + unused
        let candidates  = pool.filter(r => slot.cats.includes(r.category) && !used.has(r.id));
        // 2) Fallback: any unused
        if (!candidates.length) candidates = pool.filter(r => !used.has(r.id));
        // 3) Last resort: all
        if (!candidates.length) candidates = pool;

        // Pick recipe closest to slot calorie target
        const withCal   = candidates.filter(r => r.calories_per_serving > 0);
        let picked      = null;
        if (withCal.length) {
            picked = withCal.reduce((best, r) =>
                Math.abs(r.calories_per_serving - slotCal) < Math.abs(best.calories_per_serving - slotCal) ? r : best
            );
        } else {
            picked = candidates[0] || null;
        }

        if (picked) used.add(picked.id);

        const ingredients = picked && Array.isArray(picked.ingredients)
            ? picked.ingredients.slice(0, 6)
            : [];
        const displayItems = ingredients.length ? ingredients : [`${slot.label} meal`];
        const cal = picked?.calories_per_serving || slotCal;
        const servings = picked?.servings;

        return {
            id:          slot.id,
            title:       `${slot.label} (~${slotCal} kcal)`,
            recipe_id:   picked?.id    || null,
            recipe_name: picked?.name  || null,
            items:       displayItems,
            total:       `~${cal} kcal${servings ? ` · ${servings} serving${servings > 1 ? 's' : ''}` : ''}`,
            ingredients: displayItems,
        };
    });
}

/* ── Fallback: hardcoded if DB has no recipes ── */
function buildMealsHardcoded(direction, targetCalories) {
    const t = targetCalories;
    if (direction === 'lose') return [
        { id:'breakfast', title:`🌅 Breakfast (~${Math.round(t*0.25)} kcal)`, items:['Greek yogurt (200g)','Oats (40g)','Berries (100g)','Honey (1 tsp)'],         total:`~${Math.round(t*0.25)} kcal`, ingredients:['Greek yogurt','Oats','Berries','Honey'] },
        { id:'lunch',     title:`🥗 Lunch (~${Math.round(t*0.35)} kcal)`,     items:['Grilled chicken (150g)','Brown rice (100g)','Mixed vegetables','Olive oil'],   total:`~${Math.round(t*0.35)} kcal`, ingredients:['Chicken','Brown rice','Vegetables','Olive oil'] },
        { id:'dinner',    title:`🍽️ Dinner (~${Math.round(t*0.30)} kcal)`,    items:['Baked salmon (120g)','Sweet potato (150g)','Steamed broccoli (200g)'],         total:`~${Math.round(t*0.30)} kcal`, ingredients:['Salmon','Sweet potato','Broccoli'] },
        { id:'snacks',    title:`🍎 Snacks (~${Math.round(t*0.10)} kcal)`,    items:['Protein shake (200ml)','Apple with almond butter (1 tbsp)'],                   total:`~${Math.round(t*0.10)} kcal`, ingredients:['Protein shake','Apple','Almond butter'] },
    ];
    if (direction === 'gain') return [
        { id:'breakfast',   title:`🌅 Breakfast (~${Math.round(t*0.25)} kcal)`,   items:['3-egg omelette with cheese','Whole wheat toast (2 slices)','Avocado (½)','Banana'], total:`~${Math.round(t*0.25)} kcal`, ingredients:['Eggs','Cheese','Whole wheat bread','Avocado','Banana'] },
        { id:'mid-morning', title:`💪 Mid-Morning (~${Math.round(t*0.15)} kcal)`, items:['Protein shake with oats','Peanut butter (2 tbsp)'],                               total:`~${Math.round(t*0.15)} kcal`, ingredients:['Protein powder','Oats','Peanut butter'] },
        { id:'lunch',       title:`🥗 Lunch (~${Math.round(t*0.25)} kcal)`,       items:['Chicken/tofu (200g)','Rice (150g)','Beans (100g)','Olive oil'],                   total:`~${Math.round(t*0.25)} kcal`, ingredients:['Chicken','Rice','Beans','Olive oil'] },
        { id:'dinner',      title:`🍽️ Dinner (~${Math.round(t*0.25)} kcal)`,      items:['Pasta (150g)','Ground meat/tofu (150g)','Cheese sauce','Vegetables'],             total:`~${Math.round(t*0.25)} kcal`, ingredients:['Pasta','Ground meat','Cheese','Vegetables'] },
        { id:'evening',     title:`🍌 Evening (~${Math.round(t*0.10)} kcal)`,     items:['Cottage cheese (200g)','Granola (40g)'],                                          total:`~${Math.round(t*0.10)} kcal`, ingredients:['Cottage cheese','Granola'] },
    ];
    return [
        { id:'breakfast', title:`🌅 Breakfast (~${Math.round(t*0.25)} kcal)`, items:['Oats (50g)','Banana','Almond milk (200ml)','Honey (1 tsp)'],            total:`~${Math.round(t*0.25)} kcal`, ingredients:['Oats','Banana','Almond milk','Honey'] },
        { id:'lunch',     title:`🥗 Lunch (~${Math.round(t*0.35)} kcal)`,     items:['Grilled chicken (150g)','Quinoa (80g)','Mixed vegetables','Dressing'],  total:`~${Math.round(t*0.35)} kcal`, ingredients:['Chicken','Quinoa','Vegetables'] },
        { id:'dinner',    title:`🍽️ Dinner (~${Math.round(t*0.30)} kcal)`,    items:['Baked fish (150g)','Sweet potato (150g)','Olive oil','Green salad'],    total:`~${Math.round(t*0.30)} kcal`, ingredients:['Fish','Sweet potato','Salad leaves'] },
        { id:'snacks',    title:`🍎 Snacks (~${Math.round(t*0.10)} kcal)`,    items:['Greek yogurt (100g)','Berries','Nuts (handful)'],                        total:`~${Math.round(t*0.10)} kcal`, ingredients:['Greek yogurt','Berries','Nuts'] },
    ];
}

/* ════════════════════════════════════════════════════════
   SAVE FITNESS PROFILE → DB
════════════════════════════════════════════════════════ */
async function saveFitnessProfileToDB(p) {
    if (!USER_ID) return;
    try {
        const res = await fetch(API_BASE + '/fitness/profile', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: USER_ID, sex: p.sex, age: p.age,
                current_weight: p.w, height: p.h, desired_weight: p.dw,
                activity_factor: p.act, goal_type: p.goal,
                bmr: p.bmr, tdee: p.tdee,
                daily_calorie_target: p.daily, estimated_weeks: p.weeks,
                bmi: parseFloat(p.bmi),
            }),
        });
        if (res.ok) {
            const b = document.getElementById('savedBadge');
            if (b) { b.classList.remove('hidden'); setTimeout(() => b.classList.add('hidden'), 3000); }
        }
    } catch (err) { console.warn('Save fitness profile failed:', err.message); }
}

/* ════════════════════════════════════════════════════════
   SAVE MEAL PLAN → DB  (using real recipes)
════════════════════════════════════════════════════════ */
async function saveMealPlanToDB(p, recipes) {
    if (!USER_ID) return false;
    try {
        const meals      = (recipes && recipes.length)
            ? buildMealsFromRecipes(recipes, p.dir, p.daily)
            : buildMealsHardcoded(p.dir, p.daily);
        const proteinG   = Math.round(p.w * (p.dir === 'lose' ? 1.8 : p.dir === 'gain' ? 2.0 : 1.6));
        const remaining  = p.daily - proteinG * 4;
        const res = await fetch(API_BASE + '/meal-plan/save', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: USER_ID, direction: p.dir,
                target_calories: p.daily, protein_g: proteinG,
                carbs_g: Math.round(remaining * 0.5 / 4),
                fats_g:  Math.round(remaining * 0.3 / 9),
                tdee: p.tdee, bmi: parseFloat(p.bmi),
                weeks: p.weeks, weight_delta: parseFloat(p.diff),
                meals_json: JSON.stringify(meals),
            }),
        });
        return res.ok;
    } catch { return false; }
}

/* ════════════════════════════════════════════════════════
   LOAD SAVED PROFILE FROM DB (page load)
════════════════════════════════════════════════════════ */
async function loadSavedPlan() {
    if (!USER_ID) return;
    try {
        const res = await fetch(`${API_BASE}/fitness/profile/${USER_ID}`, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) return;
        const p = await res.json();
        if (!p) return;

        document.getElementById('sex').value           = p.sex             || 'male';
        document.getElementById('age').value           = p.age             || '';
        document.getElementById('currentWeight').value = p.current_weight  || '';
        document.getElementById('height').value        = p.height          || '';
        document.getElementById('desiredWeight').value = p.desired_weight  || '';
        document.getElementById('activity').value      = p.activity_factor || '1.55';
        const gr = document.querySelector(`input[name="goal"][value="${p.goal_type}"]`);
        if (gr) gr.checked = true;

        const plan = {
            sex: p.sex, age: p.age, w: p.current_weight, h: p.height,
            dw: p.desired_weight, act: p.activity_factor, goal: p.goal_type,
            bmr: p.bmr, tdee: p.tdee, daily: p.daily_calorie_target,
            weeks: p.estimated_weeks, bmi: String(p.bmi),
            diff: Math.abs(p.desired_weight - p.current_weight).toFixed(1),
            dir:  p.desired_weight < p.current_weight ? 'lose' : p.desired_weight > p.current_weight ? 'gain' : 'maintain',
        };
        currentPlan = plan;
        calTarget   = plan.daily;

        showStatsStrip(plan);
        showResultBox(plan, p.goal_type, p.desired_weight);
        showWorkout(p.goal_type);
        document.getElementById('submitBtn').textContent = 'Regenerate Plan →';

        // Load real recipes for suggestions
        const recipes = await fetchRecipes();
        showMeals(p.goal_type, recipes);

    } catch { /* silently fail */ }
}

/* ════════════════════════════════════════════════════════
   UI HELPERS
════════════════════════════════════════════════════════ */
function showStatsStrip(p) {
    document.getElementById('statBmr').textContent    = p.bmr;
    document.getElementById('statTdee').textContent   = p.tdee;
    document.getElementById('statTarget').textContent = p.daily;
    document.getElementById('statWeeks').textContent  = p.weeks + 'w';
    document.getElementById('statBmi').textContent    = p.bmi;
    document.getElementById('statsStrip').classList.remove('hidden');
}

function showResultBox(p, goal, dw) {
    const bmiCat = p.bmi < 18.5 ? 'Underweight' : p.bmi < 25 ? 'Healthy' : p.bmi < 30 ? 'Overweight' : 'Obese';
    const verb   = p.dir === 'lose' ? '🏹 Lose' : p.dir === 'gain' ? '💪 Gain' : '⚖️ Maintain';
    const tip    = p.dir === 'lose' ? 'Aim for a 300–500 kcal daily deficit. Avoid crash diets — slow and steady wins.'
                 : p.dir === 'gain' ? 'Eat 250–500 kcal above TDEE. Focus on protein-rich meals to build muscle, not fat.'
                 : 'Keep intake equal to TDEE. Balance cardio and strength for best results.';
    document.getElementById('fitnessResult').innerHTML = `
    <div class="result-rows">
        <div class="result-row"><span>Goal</span><strong>${verb} ${p.diff} kg → ${dw} kg</strong></div>
        <div class="result-row"><span>Daily Target</span><strong class="result-highlight">${p.daily} kcal/day</strong></div>
        <div class="result-row"><span>Estimated Timeline</span><strong>${p.weeks} week${p.weeks!==1?'s':''}</strong></div>
        <div class="result-row"><span>BMI (current)</span><strong>${p.bmi} — <em>${bmiCat}</em></strong></div>
    </div>
    <div class="result-tip">💡 <strong>Tip:</strong> ${tip}</div>`;
    document.getElementById('fitnessResult').classList.remove('hidden');
}

function showMealPlanNudge() {
    if (document.getElementById('mealPlanNudge')) return;
    const nudge = document.createElement('div');
    nudge.id = 'mealPlanNudge';
    nudge.style.cssText = `margin-top:14px;padding:12px 18px;background:rgba(139,111,71,0.08);
        border:1px solid rgba(139,111,71,0.2);border-radius:10px;display:flex;align-items:center;
        justify-content:space-between;gap:12px;font-size:13px;color:#6b5744;animation:fit-result-in 0.35s ease both;`;
    nudge.innerHTML = `<span>✅ Plan generated and saved! Your meal plan has been updated.</span>
        <a href="meal-plans.html" style="background:#8b6f47;color:#fff;padding:8px 16px;border-radius:8px;
           font-size:12px;font-weight:700;text-decoration:none;white-space:nowrap;">View Meal Plan →</a>`;
    const result = document.getElementById('fitnessResult');
    result.parentNode.insertBefore(nudge, result.nextSibling);
}

function showWorkout(goal) {
    const day  = todayName();
    const plan = WK_PLANS[goal]?.[day] || WK_PLANS.maintain[day];
    document.getElementById('workoutContent').innerHTML = `
    <div class="workout-type-tag">${plan.type}</div>
    <ul class="exercise-list">${plan.ex.map(e => `<li><span class="ex-dot"></span>${esc(e)}</li>`).join('')}</ul>`;
    const bar = document.getElementById('logBar');
    const btn = document.getElementById('logBtn');
    const msg = document.getElementById('logMsg');
    bar.classList.remove('hidden');
    if (workoutDone) {
        btn.textContent = '✓ Completed Today!'; btn.classList.add('done'); btn.disabled = true; msg.textContent = '🎉 Great work!';
    } else {
        btn.textContent = '✓ Mark as Done'; btn.classList.remove('done'); btn.disabled = false; msg.textContent = '';
    }
}

/* ════════════════════════════════════════════════════════
   WORKOUT DONE CHECK + LOG
════════════════════════════════════════════════════════ */
async function checkWorkoutDone() {
    if (!USER_ID) return;
    try {
        const res  = await fetch(`${API_BASE}/fitness/workout-log/${USER_ID}?limit=5`, { signal: AbortSignal.timeout(4000) });
        if (!res.ok) return;
        const logs = await res.json();
        workoutDone = logs.some(l => l.workout_date === todayStr());
    } catch { }
}

async function logWorkout() {
    if (!currentPlan) return;
    if (!USER_ID) { toast('Please log in to log workouts.', true); return; }
    const btn = document.getElementById('logBtn');
    const msg = document.getElementById('logMsg');
    btn.disabled = true; btn.textContent = 'Saving…';
    try {
        const res = await fetch(API_BASE + '/fitness/workout-log', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: USER_ID, workout_date: todayStr(),
                workout_type: WK_PLANS[currentPlan.goal]?.[todayName()]?.type || 'Workout',
                duration_minutes: 45, notes: `${todayName()} ${currentPlan.goal} workout`,
            }),
        });
        if (res.ok) {
            workoutDone = true;
            btn.textContent = '✓ Completed Today!'; btn.classList.add('done');
            msg.textContent = '🎉 Logged!';
            toast('Workout logged successfully!'); loadHistory();
        } else { btn.disabled = false; btn.textContent = '✓ Mark as Done'; toast('Could not log workout.', true); }
    } catch { btn.disabled = false; btn.textContent = '✓ Mark as Done'; toast('Cannot reach server.', true); }
}

/* ════════════════════════════════════════════════════════
   CALORIE TRACKER
════════════════════════════════════════════════════════ */
async function loadCalorieLog() {
    if (!USER_ID) { renderCalTracker(); return; }
    try {
        const res = await fetch(`${API_BASE}/fitness/calorie-log/${USER_ID}?date=${todayStr()}`, { signal: AbortSignal.timeout(5000) });
        if (res.ok) { const rows = await res.json(); foodEntries = rows.map(r => ({ id: r.id, name: r.food_name, cal: r.calories })); }
    } catch { }
    renderCalTracker();
}

function renderCalTracker() {
    const consumed = foodEntries.reduce((s,e) => s+e.cal, 0);
    const target   = calTarget || 0;
    const pct      = target ? Math.min(100, Math.round(consumed/target*100)) : 0;
    document.getElementById('calTarget').textContent    = target ? target+' kcal' : 'Set goal ↑';
    document.getElementById('calConsumed').textContent  = consumed+' kcal';
    document.getElementById('calRemaining').textContent = target ? Math.max(0,target-consumed)+' kcal' : '—';
    document.getElementById('calFillMax').textContent   = target ? target+' kcal' : '';
    const fill = document.getElementById('calFill');
    fill.style.width      = pct+'%';
    fill.style.background = pct>100 ? '#d9534f' : pct>80 ? '#e8a838' : '#4caf7d';
    const log = document.getElementById('foodLog');
    if (!foodEntries.length) { log.innerHTML = '<p class="fit-hint" style="padding:10px 0;">No food logged yet today.</p>'; return; }
    log.innerHTML = foodEntries.map((e,i) => `
    <div class="fit-food-row">
        <span class="fit-food-name">${esc(e.name)}</span>
        <span class="fit-food-cal">${e.cal} kcal</span>
        <button class="fit-food-del" onclick="deleteFood(${i})" title="Remove">×</button>
    </div>`).join('');
}

async function addFood() {
    if (!USER_ID) { toast('Please log in to track calories.', true); return; }
    const name = document.getElementById('foodName').value.trim();
    const cal  = parseInt(document.getElementById('foodCal').value);
    if (!name || !cal || cal < 1) { toast('Enter food name and calories.', true); return; }
    try {
        const res = await fetch(API_BASE + '/fitness/calorie-log', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: USER_ID, log_date: todayStr(), food_name: name, calories: cal }),
        });
        if (res.ok) {
            const data = await res.json();
            foodEntries.push({ id: data.id, name, cal });
            document.getElementById('foodName').value = '';
            document.getElementById('foodCal').value  = '';
            renderCalTracker();
        } else { toast('Could not log food.', true); }
    } catch { toast('Cannot reach server.', true); }
}

async function deleteFood(i) {
    const entry = foodEntries[i];
    if (!entry || !USER_ID) return;
    try { await fetch(`${API_BASE}/fitness/calorie-log/${entry.id}`, { method: 'DELETE' }); } catch { }
    foodEntries.splice(i, 1); renderCalTracker();
}

/* ════════════════════════════════════════════════════════
   WORKOUT HISTORY
════════════════════════════════════════════════════════ */
async function loadHistory() {
    const wrap = document.getElementById('historyList');
    if (!USER_ID) { wrap.innerHTML = '<p class="fit-hint">Log in to see history.</p>'; return; }
    wrap.innerHTML = '<p class="fit-hint">Loading…</p>';
    try {
        const res = await fetch(`${API_BASE}/fitness/workout-log/${USER_ID}`, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) throw 0;
        const logs = await res.json();
        if (!logs.length) { wrap.innerHTML = '<p class="fit-hint">No workouts logged yet. Mark one as done to start!</p>'; return; }
        wrap.innerHTML = logs.slice(0,10).map(l => `
        <div class="history-item">
            <div>
                <div style="font-size:11px;color:#9d8560;">${fmtDate(l.workout_date)}</div>
                <div style="font-size:13px;font-weight:600;">${esc(l.workout_type || 'Workout')}</div>
            </div>
            ${l.duration_minutes ? `<span class="fit-hist-pill">⏱ ${l.duration_minutes} min</span>` : ''}
        </div>`).join('');
    } catch { wrap.innerHTML = '<p class="fit-hint" style="color:#d9534f;">Could not load history — check API.</p>'; }
}

/* ════════════════════════════════════════════════════════
   TOAST
════════════════════════════════════════════════════════ */
function toast(msg, err = false) {
    let t = document.getElementById('fit-toast');
    if (!t) {
        t = document.createElement('div'); t.id = 'fit-toast';
        t.style.cssText = 'position:fixed;bottom:24px;right:24px;padding:11px 20px;border-radius:10px;font-size:13px;font-weight:600;color:#fff;z-index:9999;box-shadow:0 6px 20px rgba(0,0,0,.15);';
        document.body.appendChild(t);
    }
    t.style.background = err ? '#d9534f' : '#4caf7d';
    t.textContent = msg; t.style.display = 'block';
    clearTimeout(t._t); t._t = setTimeout(() => t.style.display = 'none', 3000);
}

/* ════════════════════════════════════════════════════════
   INIT
════════════════════════════════════════════════════════ */
(async () => {
    await Promise.all([ loadSavedPlan(), loadCalorieLog(), checkWorkoutDone(), loadHistory() ]);
    renderCalTracker();
})();