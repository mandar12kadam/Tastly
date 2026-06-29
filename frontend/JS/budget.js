/* ════════════════════════════════════════════
   CONFIG
════════════════════════════════════════════ */
const API_BASE = 'http://localhost:8000';

/* ════════════════════════════════════════════
   SESSION — read user object set by login page
   No budget data stored in localStorage at all.
════════════════════════════════════════════ */
function getUser() {
    const keys = ['tastly_user', 'user', 'currentUser', 'loggedInUser', 'tastly_session'];
    for (const key of keys) {
        try {
            const parsed = JSON.parse(localStorage.getItem(key));
            if (parsed && (parsed.id || parsed.user_id)) return parsed;
        } catch { }
    }
    return null;
}

const USER      = getUser();
const USER_ID   = USER?.id || USER?.user_id || null;
const USER_NAME = USER?.fullName || USER?.full_name || USER?.name || 'Guest';

/* ════════════════════════════════════════════
   CATEGORY META
════════════════════════════════════════════ */
const CATEGORIES = {
    groceries:   { icon: '🛒',  label: 'Groceries'   },
    dining:      { icon: '🍽️', label: 'Dining'       },
    ingredients: { icon: '🍎',  label: 'Ingredients' },
    snacks:      { icon: '🥞',  label: 'Snacks'      },
    meal_prep:   { icon: '⏱️',  label: 'Meal Prep'   },
};

/* ════════════════════════════════════════════
   IN-MEMORY STATE — nothing in localStorage
════════════════════════════════════════════ */
let monthlyBudget = 0;
let expenses      = [];

/* ════════════════════════════════════════════
   SESSION BANNER
════════════════════════════════════════════ */
function renderSessionBanner() {
    const toprow = document.querySelector('.budget-page-toprow');
    if (!toprow) return;
    const existing = document.getElementById('session-status-bar');
    if (existing) existing.remove();

    const wrap = document.createElement('div');
    wrap.id = 'session-status-bar';
    wrap.style.cssText = 'display:flex;align-items:center;';

    const bar = document.createElement('div');
    if (USER_ID) {
        bar.style.cssText =
            'display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:600;' +
            'padding:6px 14px;border-radius:100px;' +
            'background:rgba(76,175,125,.12);border:1px solid rgba(76,175,125,.3);color:#2e7d5a;';
        bar.innerHTML =
            `<span style="width:8px;height:8px;border-radius:50%;background:#4caf7d;flex-shrink:0;display:inline-block;"></span>
             Logged in as <strong style="margin-left:3px;">${esc(USER_NAME)}</strong>`;
    } else {
        bar.style.cssText =
            'display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:600;' +
            'padding:6px 14px;border-radius:100px;' +
            'background:rgba(217,83,79,.1);border:1px solid rgba(217,83,79,.3);color:#a9312e;';
        bar.innerHTML =
            `<span style="width:8px;height:8px;border-radius:50%;background:#d9534f;flex-shrink:0;display:inline-block;"></span>
             Not logged in —
             <a href="login.html" style="color:#8b6f47;font-weight:700;text-decoration:underline;margin-left:3px;">Log in</a>
             to use Budget Planner`;
    }
    wrap.appendChild(bar);
    toprow.appendChild(wrap);
}

/* ════════════════════════════════════════════
   GUARD — block all actions if not logged in
════════════════════════════════════════════ */
function requireLogin() {
    if (!USER_ID) {
        toast('Please log in to use the Budget Planner.', true);
        return false;
    }
    return true;
}

/* ════════════════════════════════════════════
   SET BUDGET  →  POST /budget/set
════════════════════════════════════════════ */
async function setBudget() {
    if (!requireLogin()) return;

    const val = parseFloat(document.getElementById('userBudget').value);
    if (!val || val <= 0) { toast('Enter a valid budget amount.', true); return; }

    const btn = document.getElementById('setBudgetBtn');
    btn.disabled = true; btn.textContent = 'Saving…';

    try {
        const res = await fetch(API_BASE + '/budget/set', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ user_id: USER_ID, monthly_budget: val }),
        });
        if (res.ok) {
            monthlyBudget = val;
            showBadge('budgetSavedBadge');
            toast('✓ Budget saved!');
            refreshUI();
        } else {
            const err = await res.json().catch(() => ({}));
            toast('Error: ' + (err.detail || 'Could not save budget'), true);
        }
    } catch {
        toast('Cannot reach server. Is the API running?', true);
    }

    btn.disabled = false; btn.textContent = 'Set Budget';
}

/* ════════════════════════════════════════════
   CLEAR BUDGET  →  DELETE /budget/clear/:id
════════════════════════════════════════════ */
async function clearBudget() {
    if (!requireLogin()) return;
    if (!confirm('Clear your budget? This will also delete all saved expenses.')) return;

    try {
        const res = await fetch(`${API_BASE}/budget/clear/${USER_ID}`, { method: 'DELETE' });
        if (res.ok) {
            monthlyBudget = 0;
            expenses      = [];
            document.getElementById('userBudget').value = '';
            refreshUI();
            renderExpenses();
            toast('Budget cleared.');
        } else {
            toast('Could not clear budget.', true);
        }
    } catch {
        toast('Cannot reach server.', true);
    }
}

/* ════════════════════════════════════════════
   ADD EXPENSE  →  POST /budget/expense
════════════════════════════════════════════ */
async function addExpense() {
    if (!requireLogin()) return;

    const category    = document.getElementById('expenseCategory').value;
    const description = document.getElementById('expenseDesc').value.trim();
    const amount      = parseFloat(document.getElementById('expenseAmount').value);

    if (!description)           { toast('Enter a description.', true);  return; }
    if (!amount || amount <= 0) { toast('Enter a valid amount.', true); return; }

    const addBtn = document.querySelector('.budget-btn-primary.full-w');
    if (addBtn) { addBtn.disabled = true; addBtn.textContent = 'Adding…'; }

    const today = new Date().toISOString().slice(0, 10);

    try {
        const res = await fetch(API_BASE + '/budget/expense', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ user_id: USER_ID, category, description, amount, expense_date: today }),
        });
        if (res.ok) {
            const data = await res.json();
            // Prepend to in-memory list so UI updates instantly without re-fetching
            expenses.unshift({ id: data.id, user_id: USER_ID, category, description, amount, expense_date: today });
            document.getElementById('expenseDesc').value   = '';
            document.getElementById('expenseAmount').value = '';
            refreshUI();
            renderExpenses();
            toast(`₹${fmt(amount)} added to ${CATEGORIES[category]?.label || category}`);
        } else {
            const err = await res.json().catch(() => ({}));
            toast('Error: ' + (err.detail || 'Could not add expense'), true);
        }
    } catch {
        toast('Cannot reach server.', true);
    }

    if (addBtn) { addBtn.disabled = false; addBtn.textContent = '+ Add Expense'; }
}

/* ════════════════════════════════════════════
   DELETE EXPENSE  →  DELETE /budget/expense/:id
════════════════════════════════════════════ */
async function deleteExpense(id) {
    if (!requireLogin()) return;

    try {
        const res = await fetch(`${API_BASE}/budget/expense/${id}`, { method: 'DELETE' });
        if (res.ok) {
            expenses = expenses.filter(e => e.id !== id);
            refreshUI();
            renderExpenses();
        } else {
            toast('Could not delete expense.', true);
        }
    } catch {
        toast('Cannot reach server.', true);
    }
}

/* ════════════════════════════════════════════
   LOAD FROM SERVER  — called on init and refresh
   Server is the ONLY source of truth.
════════════════════════════════════════════ */
async function loadBudgetFromServer() {
    if (!USER_ID) {
        refreshUI();
        renderExpenses();
        return;
    }

    document.getElementById('expensesList').innerHTML =
        '<p class="budget-hint">Loading…</p>';

    // 1. Fetch monthly budget
    try {
        const res = await fetch(`${API_BASE}/budget/get/${USER_ID}`, {
            signal: AbortSignal.timeout(6000)
        });
        if (res.ok) {
            const data  = await res.json();
            monthlyBudget = parseFloat(data.monthly_budget || 0);
            if (monthlyBudget > 0) {
                document.getElementById('userBudget').value = monthlyBudget;
            }
        }
    } catch {
        toast('Could not load budget from server.', true);
    }

    // 2. Fetch expenses
    try {
        const res = await fetch(`${API_BASE}/budget/expenses/${USER_ID}`, {
            signal: AbortSignal.timeout(6000)
        });
        if (res.ok) {
            expenses = await res.json();
        } else {
            expenses = [];
        }
    } catch {
        toast('Could not load expenses from server.', true);
        expenses = [];
    }

    refreshUI();
    renderExpenses();
}

/* ── Refresh button ── */
async function loadExpenses() {
    if (!requireLogin()) return;
    await loadBudgetFromServer();
    toast('Refreshed!');
}

/* ════════════════════════════════════════════
   RENDER
════════════════════════════════════════════ */
function totalSpent() {
    return expenses.reduce((s, e) => s + parseFloat(e.amount || 0), 0);
}

function refreshUI() {
    const spent     = totalSpent();
    const remaining = Math.max(0, monthlyBudget - spent);
    const pct       = monthlyBudget > 0 ? Math.min(100, Math.round(spent / monthlyBudget * 100)) : 0;
    const over      = spent > monthlyBudget && monthlyBudget > 0;

    document.getElementById('stripBudget').textContent    = '₹' + fmt(monthlyBudget);
    document.getElementById('stripSpent').textContent     = '₹' + fmt(spent);
    document.getElementById('stripRemaining').textContent = over
        ? '−₹' + fmt(spent - monthlyBudget)
        : '₹' + fmt(remaining);
    document.getElementById('stripPct').textContent       = pct + '%';

    const remEl = document.getElementById('stripRemaining');
    remEl.classList.toggle('red',   over);
    remEl.classList.toggle('green', !over);

    const pw = document.getElementById('progressWrap');
    if (monthlyBudget > 0) {
        pw.style.display = 'block';
        document.getElementById('progressLabelLeft').textContent  = '₹' + fmt(spent) + ' spent';
        document.getElementById('progressLabelRight').textContent = over
            ? '⚠ ₹' + fmt(spent - monthlyBudget) + ' over budget!'
            : '₹' + fmt(remaining) + ' remaining';
        const fill = document.getElementById('progressFill');
        fill.style.width      = pct + '%';
        fill.style.background = over ? '#d9534f' : pct > 80 ? '#e8a838' : '#4caf7d';
        document.getElementById('progressPct').textContent = pct + '% used';
    } else {
        pw.style.display = 'none';
    }

    renderCategories(spent);
}

function renderCategories(totalSpentAmt) {
    const totals = {};
    Object.keys(CATEGORIES).forEach(k => totals[k] = 0);
    expenses.forEach(e => {
        if (totals[e.category] !== undefined)
            totals[e.category] += parseFloat(e.amount || 0);
    });

    document.getElementById('categoryGrid').innerHTML =
        Object.entries(CATEGORIES).map(([key, meta]) => {
            const amt   = totals[key];
            const share = totalSpentAmt > 0 ? Math.round(amt / totalSpentAmt * 100) : 0;
            return `
            <div class="category-item">
                <div class="category-icon">${meta.icon}</div>
                <div class="category-info">
                    <p>${meta.label}</p>
                    <p class="category-amount">₹${fmt(amt)}</p>
                    ${totalSpentAmt > 0 ? `<div class="cat-bar-track"><div class="cat-bar-fill" style="width:${share}%"></div></div>` : ''}
                </div>
            </div>`;
        }).join('');
}

function renderExpenses() {
    const wrap = document.getElementById('expensesList');
    if (!USER_ID) {
        wrap.innerHTML =
            '<p class="budget-hint">Please <a href="login.html" style="color:var(--accent-2);font-weight:700;">log in</a> to track expenses.</p>';
        return;
    }
    if (!expenses.length) {
        wrap.innerHTML = '<p class="budget-hint">No expenses logged yet. Add one above!</p>';
        return;
    }
    wrap.innerHTML = expenses.slice(0, 30).map(e => {
        const meta = CATEGORIES[e.category] || { icon: '💸', label: e.category };
        return `
        <div class="expense-item">
            <span class="expense-icon">${meta.icon}</span>
            <div class="expense-info">
                <span class="expense-name">${esc(e.description || 'Expense')}</span>
                <span class="expense-cat">${meta.label}</span>
            </div>
            <span class="expense-amount">₹${fmt(e.amount)}</span>
            <span class="expense-date">${fmtDate(e.expense_date || e.created_at)}</span>
            <button class="expense-del" onclick="deleteExpense(${e.id})" title="Delete">×</button>
        </div>`;
    }).join('');
}

/* ════════════════════════════════════════════
   UTILS
════════════════════════════════════════════ */
function fmt(n) {
    return (parseFloat(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function fmtDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
function showBadge(id) {
    const b = document.getElementById(id);
    if (!b) return;
    b.classList.remove('hidden');
    setTimeout(() => b.classList.add('hidden'), 3000);
}
function toast(msg, err = false) {
    let t = document.getElementById('bdg-toast');
    if (!t) {
        t = document.createElement('div'); t.id = 'bdg-toast';
        t.style.cssText =
            'position:fixed;bottom:24px;right:24px;padding:11px 22px;border-radius:10px;' +
            'font-size:13px;font-weight:600;color:#fff;z-index:9999;display:none;' +
            'box-shadow:0 6px 20px rgba(0,0,0,.15);';
        document.body.appendChild(t);
    }
    t.style.background = err ? '#d9534f' : '#4caf7d';
    t.textContent      = msg;
    t.style.display    = 'block';
    clearTimeout(t._t);
    t._t = setTimeout(() => t.style.display = 'none', 3500);
}

/* ════════════════════════════════════════════
   INIT — fetch everything from server, nothing from localStorage
════════════════════════════════════════════ */
renderSessionBanner();
refreshUI();
loadBudgetFromServer();