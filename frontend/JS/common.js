// common.js — TASTLY (FIXED)
// Loaded on every page. Uses var to avoid const re-declaration conflicts
// with page-specific JS files that also declare API_BASE.

/* ── Redirect logged-in users away from login page ── */
try {
    if (window.location.pathname.split('/').pop() === 'login.html') {
        if (localStorage.getItem('isLoggedIn')) window.location.href = 'home.html';
    }
} catch (e) {}

/* ── Get logged-in user ────────────────────────────── */
function getLoggedInUser() {
    const keys = ['loggedInUser', 'tastly_user', 'currentUser', 'user'];
    for (const key of keys) {
        try {
            const u = JSON.parse(localStorage.getItem(key) || 'null');
            if (u && u.id) return u;
        } catch {}
    }
    return null;
}
window.getLoggedInUser = getLoggedInUser;

/* ── Header ❤️ badge — always from DB ─────────────── */
async function updateFavBadge() {
    const badge = document.getElementById('favBadge');
    if (!badge) return;
    const user = getLoggedInUser();
    if (!user) { badge.textContent = 0; return; }
    try {
        const res = await fetch('http://localhost:8000/favourites/' + user.id, {
            signal: AbortSignal.timeout(5000)
        });
        if (!res.ok) throw new Error();
        const favs = await res.json();
        badge.textContent = Array.isArray(favs) ? favs.length : 0;
    } catch {
        badge.textContent = 0;
    }
}

/* ── Mark current page nav item active ────────────── */
function setActiveNav() {
    const current = window.location.pathname.split('/').pop();
    document.querySelectorAll('.nav-item').forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === current);
    });
}

/* ── Logout links — clear session ─────────────────── */
function bindLogoutLinks() {
    document.querySelectorAll('a[href="login.html"]').forEach(a => {
        a.addEventListener('click', () => {
            ['loggedInUser', 'tastly_user', 'isLoggedIn', 'loggedInEmail']
                .forEach(k => localStorage.removeItem(k));
        });
    });
}

/* ══════════════════════════════════════════════════════
   GLOBAL SEARCH
   ─ The listener is attached immediately on DOM ready.
   ─ The HANDLER is resolved lazily at call-time, so it
     doesn't matter if common.js loads before or after
     the page-specific JS (quick.js, home.js, etc.).
   ─ If no page JS defines a filter function, a DOM
     fallback hides non-matching cards automatically.
══════════════════════════════════════════════════════ */
function bindGlobalSearch() {
    const input = document.getElementById('searchInput');
    if (!input) return;

    let debounceTimer;

    function runSearch() {
        const query = input.value.trim();

        // Always write to window so page JS can read it
        window.activeSearch = query;

        // Resolve handler lazily — checks at call time, not bind time
        if (typeof window.applyFilters === 'function') {
            window.applyFilters();
        } else if (typeof window.applySearch === 'function') {
            window.applySearch(query);
        } else if (typeof window.filterRecipes === 'function') {
            window.filterRecipes(query);
        } else if (typeof window.filterItems === 'function') {
            window.filterItems(query);
        } else {
            // Fallback: directly hide/show cards via DOM — works on any page
            // even with zero page-specific JS
            domFallbackFilter(query);
        }
    }

    input.addEventListener('input', function () {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(runSearch, 200);
    });

    input.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            this.value = '';
            window.activeSearch = '';
            clearTimeout(debounceTimer);
            runSearch();
        }
        if (e.key === 'Enter') {
            clearTimeout(debounceTimer);
            runSearch();
        }
    });
}

/* ── DOM fallback: hide cards that don't match query ──
   Works on any TASTLY page with no extra JS needed.   */
function domFallbackFilter(query) {
    const CARD_SELECTORS = [
        '.recipe-card',
        '.recipe-preview-card',
        '.fav-card',
        'li[data-name]'
    ];
    const q = query.toLowerCase();

    CARD_SELECTORS.forEach(sel => {
        document.querySelectorAll(sel).forEach(el => {
            const matches = !q || el.textContent.toLowerCase().includes(q);
            el.style.display = matches ? '' : 'none';
        });
    });

    // Update results info label if present
    const info = document.getElementById('resultsInfo');
    if (!info) return;
    if (!q) { info.textContent = ''; return; }
    const count = CARD_SELECTORS
        .flatMap(sel => [...document.querySelectorAll(sel)])
        .filter(el => el.style.display !== 'none').length;
    info.textContent = `Showing ${count} result${count !== 1 ? 's' : ''}`;
}

/* ── Init ──────────────────────────────────────────── */
function commonInit() {
    updateFavBadge();
    setActiveNav();
    bindLogoutLinks();
    bindGlobalSearch();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', commonInit);
} else {
    commonInit();
}

window.updateFavBadgeFromDB = updateFavBadge;