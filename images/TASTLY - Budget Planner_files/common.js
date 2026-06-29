// Common site JavaScript (migrated from script.js)
// If already logged in, redirect away from the login page to home
try {
    if (window.location && window.location.pathname && window.location.pathname.split('/').pop() === 'login.html') {
        if (localStorage && localStorage.getItem('isLoggedIn')) {
            window.location.href = 'home.html';
        }
    }
} catch (e) {
    // ignore (non-browser env)
}

// When user clicks a logout link (points to login.html), clear login flag first
try {
    document.querySelectorAll('a[href="login.html"]').forEach(a => {
        a.addEventListener('click', function() {
            try { localStorage.removeItem('isLoggedIn'); localStorage.removeItem('loggedInEmail'); } catch (e) {}
        });
    });
} catch (e) {}

// Email validation helper
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Show temporary message feedback
function showMessage(message, type) {
    // Remove existing messages
    const existingMessage = document.querySelector('.message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    // Create message element
    const messageEl = document.createElement('div');
    messageEl.className = `message message-${type}`;
    messageEl.textContent = message;
    messageEl.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        font-size: 14px;
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    
    // Apply type-specific styles
    switch(type) {
        case 'success':
            messageEl.style.backgroundColor = '#4caf50';
            messageEl.style.color = 'white';
            break;
        case 'error':
            messageEl.style.backgroundColor = '#f44336';
            messageEl.style.color = 'white';
            break;
        case 'info':
            messageEl.style.backgroundColor = '#2196f3';
            messageEl.style.color = 'white';
            break;
    }
    
    document.body.appendChild(messageEl);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        messageEl.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => messageEl.remove(), 300);
    }, 3000);
}

// Add CSS animations
const _style = document.createElement('style');
_style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(_style);

// Mark the current page's nav item active on load
try {
    const currentPath = window.location.pathname.split('/').pop();
    document.querySelectorAll('.nav-item').forEach(link => {
        const href = link.getAttribute('href');
        if (href === currentPath) link.classList.add('active');
    });
} catch (e) {
    // ignore in non-browser environments
}

// Handle navigation links (anchor behavior)
document.querySelectorAll('.nav-item').forEach(link => {
    link.addEventListener('click', function(e) {
        const href = this.getAttribute('href');
        if (href && href.startsWith('#')) {
            e.preventDefault();
            document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
            this.classList.add('active');
        }
    });
});

// Global search: scan pages (nav links, recipe cards, featured titles) and show results
function setupSiteSearch() {
    const input = document.querySelector('.search-bar input');
    if (!input) return;

    // create results container
    let container = document.createElement('div');
    container.className = 'search-results hidden';
    document.body.appendChild(container);

    function buildIndex() {
        const idx = [];

        // nav links
        document.querySelectorAll('.nav-item').forEach(a => {
            const text = (a.textContent || '').trim();
            const href = a.getAttribute('href') || '#';
            if (text) idx.push({ type: 'page', title: text, href });
        });

        // featured recipe
        const featuredTitle = document.querySelector('.featured-recipe h2');
        if (featuredTitle) idx.push({ type: 'recipe', title: featuredTitle.textContent.trim(), el: featuredTitle.closest('.featured-recipe') });

        // recipe cards
        document.querySelectorAll('.recipe-card').forEach(card => {
            const titleEl = card.querySelector('h5');
            if (titleEl) idx.push({ type: 'recipe', title: titleEl.textContent.trim(), el: card });
        });

        // youtube/healthy recipe cards
        document.querySelectorAll('.video-title, .youtube-recipe-card .video-title').forEach(el => {
            const t = el.textContent.trim();
            if (t) idx.push({ type: 'recipe', title: t, el });
        });

        return idx;
    }

    let index = buildIndex();

    function renderResults(term) {
        const q = (term || '').trim().toLowerCase();
        container.innerHTML = '';
        if (!q) { container.classList.add('hidden'); return; }

        const matches = index.filter(item => item.title.toLowerCase().includes(q));
        if (!matches.length) {
            container.innerHTML = `<div class="search-noresults">No results for “${term}”</div>`;
            container.classList.remove('hidden');
            return;
        }

        matches.slice(0, 8).forEach(m => {
            const div = document.createElement('div');
            div.className = 'search-result-item';
            div.innerHTML = `<div class="search-result-title">${m.title}</div><div class="search-result-type">${m.type}</div>`;
            div.addEventListener('click', (e) => {
                // action: page -> navigate, recipe -> open modal or click view button
                if (m.type === 'page' && m.href) {
                    window.location.href = m.href;
                } else if (m.type === 'recipe') {
                    try {
                        // try to find a view button inside the element
                        if (m.el) {
                            const viewBtn = m.el.querySelector('.view-suggestion, .view-btn, .view-recipe-btn');
                            if (viewBtn) { viewBtn.click(); container.classList.add('hidden'); return; }
                        }
                        // fallback: try to call global modal with title
                        if (window.__showRecipeModal) {
                            window.__showRecipeModal({ title: m.title });
                        }
                    } catch (err) { console.error(err); }
                }
            });
            container.appendChild(div);
        });
        container.classList.remove('hidden');
    }

    // position container under input
    function positionContainer() {
        const rect = input.getBoundingClientRect();
        container.style.position = 'absolute';
        container.style.left = rect.left + 'px';
        container.style.top = (rect.bottom + window.scrollY + 6) + 'px';
        container.style.width = rect.width + 'px';
        container.style.zIndex = 1200;
    }

    input.addEventListener('input', function() { renderResults(this.value); positionContainer(); });
    input.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') { container.classList.add('hidden'); }
        if (e.key === 'Enter') { e.preventDefault(); renderResults(this.value); }
    });

    // rebuild index when DOM changes (simple): on load and after short delay
    window.addEventListener('load', () => { index = buildIndex(); });
    setTimeout(() => { index = buildIndex(); }, 600);

    // hide when clicking outside
    document.addEventListener('click', (e) => { if (!container.contains(e.target) && e.target !== input) container.classList.add('hidden'); });
}

// initialize site search on DOM ready
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupSiteSearch); else setupSiteSearch();

// Handle filter tabs
document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', function() {
        document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
        this.classList.add('active');
    });
});

// Handle swap filters
document.querySelectorAll('.swap-filter').forEach(filter => {
    filter.addEventListener('click', function() {
        document.querySelectorAll('.swap-filter').forEach(f => f.classList.remove('active'));
        this.classList.add('active');
    });
});

// Handle recipe cards click
document.querySelectorAll('.recipe-card').forEach(card => {
    card.addEventListener('click', function() {
        showMessage('Recipe details would open here', 'info');
    });
});

// Handle ingredient availability toggle
document.querySelectorAll('.checkmark').forEach(checkmark => {
    checkmark.addEventListener('click', function(e) {
        e.stopPropagation();
        const statusBadge = this.parentElement.querySelector('.status-badge');
        if (statusBadge.classList.contains('available')) {
            statusBadge.classList.remove('available');
            statusBadge.classList.add('not-available');
            statusBadge.textContent = '✗ Not available';
            this.textContent = '+';
            this.className = 'add-btn';
        } else {
            statusBadge.classList.add('available');
            statusBadge.classList.remove('not-available');
            statusBadge.textContent = '✓ Available';
            this.textContent = '✓';
            this.className = 'checkmark';
        }
    });
});
// The rest of page-specific code should live in per-page files (js/*.js)
