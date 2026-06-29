// Profile Page — TASTLY
// Reads 'loggedInUser' set by auth.js after login
(function () {
    'use strict';

    const API_BASE = 'http://localhost:8000';
    const $  = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

    /* ── Toast ────────────────────────────────────────── */
    function showToast(msg, type = 'success') {
        const t = $('#toast');
        if (!t) return;
        t.textContent = msg;
        t.className   = `toast ${type}`;
        t.classList.remove('hidden');
        requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('show')));
        clearTimeout(t._timer);
        t._timer = setTimeout(() => {
            t.classList.remove('show');
            setTimeout(() => t.classList.add('hidden'), 320);
        }, 3000);
    }

    /* ── Get logged-in user — handles ALL key formats ─── */
    function getUser() {
        // Try every key your app has ever used
        const keys = ['loggedInUser', 'tastly_user', 'currentUser'];
        for (const key of keys) {
            try {
                const u = JSON.parse(localStorage.getItem(key) || 'null');
                if (u && u.email) {
                    // Migrate to canonical key so every page agrees
                    if (key !== 'loggedInUser') {
                        localStorage.setItem('loggedInUser', JSON.stringify(u));
                    }
                    return u;
                }
            } catch { /* try next */ }
        }

        // Last resort: bare email key
        try {
            const email = localStorage.getItem('loggedInEmail');
            if (email) {
                const stub = { id: null, fullName: email.split('@')[0], email, diet: 'non-vegetarian' };
                localStorage.setItem('loggedInUser', JSON.stringify(stub));
                return stub;
            }
        } catch { /* give up */ }

        return null;
    }

    function saveUserLocally(user) {
        localStorage.setItem('loggedInUser', JSON.stringify(user));
        localStorage.setItem('isLoggedIn', 'true');
        if (user.email) localStorage.setItem('loggedInEmail', user.email);
    }

    /* ── Helpers ──────────────────────────────────────── */
    function initials(name) {
        if (!name) return '?';
        return name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
    }

    function capitalize(s) {
        return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
    }

    /* ── Load profile into UI ─────────────────────────── */
    function loadProfile() {
        const user = getUser();
        if (!user) { showGuestView(); return; }

        // Hero
        const avatarEl = $('#avatarInitials');
        const nameEl   = $('#profileName');
        const emailEl  = $('#profileEmail');
        const badgeEl  = $('#profileDietBadge');

        if (avatarEl) avatarEl.textContent = initials(user.fullName);
        if (nameEl)   nameEl.textContent   = user.fullName || 'User';
        if (emailEl)  emailEl.textContent  = user.email    || '';
        if (badgeEl) {
            const diet  = (user.diet || '').toLowerCase();
            const isVeg = diet.includes('veg') && !diet.includes('non');
            badgeEl.textContent = `${isVeg ? '🥦' : '🍗'} ${capitalize(user.diet || 'Not Set')}`;
        }

        // Form
        const fnEl   = $('#fullName');
        const emEl   = $('#email');
        const dietEl = $('#dietPreference');
        const bioEl  = $('#bio');

        if (fnEl)   fnEl.value  = user.fullName || '';
        if (emEl)   emEl.value  = user.email    || '';
        if (dietEl) {
            const dv = (user.diet || '').toLowerCase();
            dietEl.value = (dv.includes('veg') && !dv.includes('non')) ? 'vegetarian' : 'non-vegetarian';
        }
        if (bioEl) bioEl.value = localStorage.getItem('bio_' + (user.id || user.email)) || '';
    }

    /* ── Load stats ───────────────────────────────────── */
    async function loadStats() {
        const user = getUser();
        if (!user) return;

        if (user.id) {
            try {
                const res = await fetch(`${API_BASE}/favourites/${user.id}`);
                if (res.ok) {
                    const favs = await res.json();
                    const count = Array.isArray(favs) ? favs.length : 0;
                    // Hero stat card
                    const el = $('#favCount');
                    if (el) el.textContent = count;
                    // Header ❤️ Favorites badge
                    const badge = $('#favBadge');
                    if (badge) badge.textContent = count;
                }
            } catch { /* offline */ }
        } else {
            // Guest — always 0
            const el = $('#favCount'); if (el) el.textContent = 0;
            const badge = $('#favBadge'); if (badge) badge.textContent = 0;
        }

        // Fetch actual meal plan count from DB
        if (user.id) {
            try {
                const mpRes = await fetch(`${API_BASE}/my-plan/${user.id}`);
                if (mpRes.ok) {
                    const mpData = await mpRes.json();
                    const mpCount = Array.isArray(mpData.plans) ? mpData.plans.length : 0;
                    const mpEl = $('#mealCount');
                    if (mpEl) mpEl.textContent = mpCount;
                }
            } catch {
                const mpEl = $('#mealCount');
                if (mpEl) mpEl.textContent = 0;
            }
        } else {
            const mpEl = $('#mealCount');
            if (mpEl) mpEl.textContent = 0;
        }

        const daEl = $('#daysActive');
        if (daEl) {
            const key = 'joinedAt_' + (user.id || user.email);
            let joined = localStorage.getItem(key);
            if (!joined) { joined = new Date().toISOString(); localStorage.setItem(key, joined); }
            daEl.textContent = Math.floor((Date.now() - new Date(joined)) / 86400000) + 1;
        }
    }

    /* ── Save profile ─────────────────────────────────── */
    async function saveProfile() {
        const user = getUser();
        if (!user) { showToast('Not logged in', 'error'); return; }

        const fullName = $('#fullName')?.value?.trim() || user.fullName;
        const diet     = $('#dietPreference')?.value   || user.diet;
        const bio      = $('#bio')?.value || '';

        localStorage.setItem('bio_' + (user.id || user.email), bio);

        if (user.id) {
            try {
                const res = await fetch(`${API_BASE}/users/${user.id}`, {
                    method:  'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body:    JSON.stringify({ fullName, diet }),
                });
                if (res.ok) {
                    const data    = await res.json();
                    const updated = { ...user, fullName: data.user?.fullName || fullName, diet: data.user?.diet || diet };
                    saveUserLocally(updated);
                    showToast('Profile saved!', 'success');
                    loadProfile();
                    return;
                }
            } catch { /* fall through */ }
        }

        saveUserLocally({ ...user, fullName, diet });
        showToast('Saved!', 'success');
        loadProfile();
    }

    /* ── Guest view ───────────────────────────────────── */
    function showGuestView() {
        if ($('#profileName'))     $('#profileName').textContent  = 'Guest User';
        if ($('#profileEmail'))    $('#profileEmail').textContent = 'Not logged in';
        if ($('#profileDietBadge'))$('#profileDietBadge').textContent = 'No Diet Set';
        if ($('#avatarInitials'))  $('#avatarInitials').textContent = '?';
        $$('.hstat-num').forEach(el => { el.textContent = '—'; });

        const form = $('#profileForm');
        if (form) {
            form.innerHTML = `
                <div style="padding:16px 0;">
                    <p style="color:var(--text-mid);font-size:.95rem;line-height:1.6;">
                        Please <a href="login.html" style="color:var(--brown);font-weight:600;text-decoration:underline;">log in</a>
                        to view and edit your profile.
                    </p>
                </div>`;
        }
    }

    /* ── Tabs ─────────────────────────────────────────── */
    $$('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            $$('.tab-btn').forEach(b => b.classList.remove('active'));
            $$('.tab-panel').forEach(p => p.classList.remove('active'));
            this.classList.add('active');
            $(`#${this.dataset.tab}-tab`)?.classList.add('active');
        });
    });

    /* ── Profile form ─────────────────────────────────── */
    $('#profileForm')?.addEventListener('submit', e => { e.preventDefault(); saveProfile(); });

    /* ── Logout ───────────────────────────────────────── */
    $('#logoutBtn')?.addEventListener('click', () => {
        if (!confirm('Are you sure you want to logout?')) return;
        ['loggedInUser', 'tastly_user', 'isLoggedIn', 'loggedInEmail'].forEach(k => localStorage.removeItem(k));
        showToast('Logged out', 'success');
        setTimeout(() => { window.location.href = 'login.html'; }, 600);
    });

    /* ── Password modal ───────────────────────────────── */
    const passwordModal = $('#passwordModal');
    const openModal     = () => passwordModal?.classList.remove('hidden');
    const closeModal    = () => passwordModal?.classList.add('hidden');

    $('#openPasswordModal') ?.addEventListener('click', openModal);
    $('#closePasswordModal')?.addEventListener('click', closeModal);
    $('#cancelPasswordBtn') ?.addEventListener('click', closeModal);
    passwordModal?.addEventListener('click', e => { if (e.target === passwordModal) closeModal(); });

    $('#passwordForm')?.addEventListener('submit', async e => {
        e.preventDefault();
        const curr    = $('#currentPassword')?.value || '';
        const newPwd  = $('#newPassword')?.value     || '';
        const confirm = $('#confirmPassword')?.value || '';

        if (newPwd.length < 6) { showToast('Min. 6 characters required', 'error'); return; }
        if (newPwd !== confirm) { showToast('Passwords do not match', 'error'); return; }

        const user = getUser();
        if (!user?.id) { showToast('Cannot update password — no user ID', 'error'); return; }

        try {
            const res = await fetch(`${API_BASE}/users/${user.id}/password`, {
                method:  'PUT',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify({ current_password: curr, new_password: newPwd }),
            });
            if (res.ok) {
                showToast('Password updated!', 'success');
                closeModal();
                $('#passwordForm')?.reset();
            } else {
                const err = await res.json().catch(() => ({}));
                showToast(err.detail || 'Could not update password', 'error');
            }
        } catch { showToast('Server unreachable', 'error'); }
    });

    /* ── Delete account ───────────────────────────────── */
    $('#deleteAccountBtn')?.addEventListener('click', async () => {
    if (!confirm('Permanently delete your account? This cannot be undone.')) return;
    const user = getUser();
    if (!user?.id) { showToast('No user ID found', 'error'); return; }
    try {
        const res = await fetch(`${API_BASE}/users/${user.id}`, { method: 'DELETE' });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            showToast(err.detail || 'Could not delete account', 'error');
            return;
        }
        ['loggedInUser', 'tastly_user', 'isLoggedIn', 'loggedInEmail'].forEach(k => localStorage.removeItem(k));
        showToast('Account deleted', 'success');
        setTimeout(() => { window.location.href = 'login.html'; }, 600);
    } catch {
        showToast('Server unreachable', 'error');
    }
});

    /* ── Preferences ──────────────────────────────────── */
    function loadPreferences() {
        const user = getUser();
        if (!user) return;
        try {
            const prefs = JSON.parse(localStorage.getItem('prefs_' + (user.id || user.email)) || '{}');
            if ($('#prefNotif')    && prefs.notifications !== undefined) $('#prefNotif').checked    = prefs.notifications;
            if ($('#prefCalories') && prefs.showCalories  !== undefined) $('#prefCalories').checked = prefs.showCalories;
            if ($('#prefFilter')   && prefs.filterDiet    !== undefined) $('#prefFilter').checked   = prefs.filterDiet;
        } catch { /* ignore */ }
    }

    $('#savePrefsBtn')?.addEventListener('click', () => {
        const user = getUser();
        if (!user) return;
        const prefs = {
            notifications: $('#prefNotif')?.checked    ?? true,
            showCalories:  $('#prefCalories')?.checked ?? true,
            filterDiet:    $('#prefFilter')?.checked   ?? false,
        };
        localStorage.setItem('prefs_' + (user.id || user.email), JSON.stringify(prefs));
        showToast('Preferences saved!', 'success');
    });

    /* ── Init ─────────────────────────────────────────── */
    const user = getUser();
    if (user) {
        loadProfile();
        loadStats();
        loadPreferences();
    } else {
        showGuestView();
    }

})();