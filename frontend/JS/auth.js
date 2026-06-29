/* ════════════════════════════════════════════════════════
   TASTLY  ·  Frontend Auth JS
   Handles login, signup, logout, and session helpers.
════════════════════════════════════════════════════════ */

const API_BASE = 'http://localhost:8000';

/* ── Session helpers ─────────────────────────────────── */

/** Save logged-in user object. Uses 'loggedInUser' as the canonical key. */
function saveUser(user) {
    localStorage.setItem('loggedInUser', JSON.stringify(user));
    // Legacy keys kept so other pages (home, fitness, budget etc.) don't break
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('loggedInEmail', user.email || '');
}

/** Get logged-in user object. Falls back to old key names for safety. */
function getUser() {
    try {
        // Primary key
        const u = JSON.parse(localStorage.getItem('loggedInUser') || 'null');
        if (u && u.email) return u;

        // Legacy fallback: tastly_user (old key)
        const old = JSON.parse(localStorage.getItem('tastly_user') || 'null');
        if (old && old.email) {
            saveUser(old);                          // migrate to new key
            localStorage.removeItem('tastly_user');
            return old;
        }
    } catch { /* ignore parse errors */ }
    return null;
}

function isLoggedIn() { return !!getUser(); }

function logoutUser() {
    localStorage.removeItem('loggedInUser');
    localStorage.removeItem('tastly_user');   // legacy
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('loggedInEmail');
    window.location.href = 'login.html';
}

/* ── Error / message helpers ─────────────────────────── */
function showAuthError(msg) {
    let box = document.getElementById('authError');
    if (!box) {
        box = document.createElement('div');
        box.id = 'authError';
        box.style.cssText =
            'background:#ffeaea;border:1px solid #f5c6cb;color:#a00;' +
            'padding:10px 14px;border-radius:8px;font-size:13px;margin-top:10px;';
        const form = document.querySelector('form');
        if (form) form.appendChild(box);
    }
    box.textContent = msg;
    box.style.display = 'block';
}

function clearAuthError() {
    const box = document.getElementById('authError');
    if (box) box.style.display = 'none';
}

function setButtonLoading(btn, loading, originalText) {
    btn.disabled    = loading;
    btn.textContent = loading ? 'Please wait…' : originalText;
}

/* ══════════════════════════════════════════════════════
   LOGIN
══════════════════════════════════════════════════════ */
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAuthError();

        const btn      = loginForm.querySelector('button[type="submit"]');
        const origText = btn.textContent;
        setButtonLoading(btn, true, origText);

        const payload = {
            email:    document.getElementById('email').value.trim(),
            password: document.getElementById('password').value,
        };

        try {
            const res  = await fetch(`${API_BASE}/login`, {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify(payload),
            });

            const data = await res.json();

            if (!res.ok) {
                showAuthError(data.detail || 'Invalid email or password.');
                return;
            }

            // ✅ Save user with canonical key so profile.js can read it
            saveUser(data.user);
            window.location.href = 'home.html';

        } catch (err) {
            showAuthError('Cannot reach the server. Make sure the backend is running.');
        } finally {
            setButtonLoading(btn, false, origText);
        }
    });
}

/* ══════════════════════════════════════════════════════
   SIGNUP  (handled here only — signup.js is not needed)
══════════════════════════════════════════════════════ */
const signupForm = document.getElementById('signupForm');
if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAuthError();

        const password = document.getElementById('password').value;
        if (password.length < 6) {
            showAuthError('Password must be at least 6 characters.');
            return;
        }

        const btn      = signupForm.querySelector('button[type="submit"]');
        const origText = btn.textContent;
        setButtonLoading(btn, true, origText);

        const payload = {
            fullName: document.getElementById('fullName').value.trim(),
            email:    document.getElementById('email').value.trim(),
            password,
            diet:     document.getElementById('dietPreference').value,
        };

        try {
            const res  = await fetch(`${API_BASE}/signup`, {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify(payload),
            });

            const data = await res.json();

            if (!res.ok) {
                showAuthError(data.detail || 'Signup failed. Please try again.');
                return;
            }

            alert('Account created! Please log in.');
            window.location.href = 'login.html';

        } catch (err) {
            showAuthError('Cannot reach the server. Make sure the backend is running.');
        } finally {
            setButtonLoading(btn, false, origText);
        }
    });
}

/* ══════════════════════════════════════════════════════
   LOGOUT button (attached on any page that has #logoutBtn)
══════════════════════════════════════════════════════ */
const logoutBtnGlobal = document.getElementById('logoutBtn');
if (logoutBtnGlobal) {
    logoutBtnGlobal.addEventListener('click', () => {
        if (confirm('Are you sure you want to log out?')) logoutUser();
    });
}