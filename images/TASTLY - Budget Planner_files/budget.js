// Budget page specific JS: currency conversion, budget input, and expense logging
(function(){
    // Currency conversion: replace $ amounts with INR display (keeps USD removed)
    (function convertUsdToInr() {
        const USD_TO_INR = 83.0;
        function formatINR(amount) {
            return '₹' + amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }
        const selectors = ['.budget-amount', '.category-amount', '.expense-name', '.tips-grid p', '.tip-card p', '.progress-text', '.recent-expenses .expense-name'];
        selectors.forEach(sel => {
            document.querySelectorAll(sel).forEach(node => {
                const original = node.innerHTML;
                const replaced = original.replace(/\$\s*([0-9,]+(?:\.[0-9]+)?)/g, (m, num) => {
                    const value = parseFloat(num.replace(/,/g, '')) || 0;
                    const inr = value * USD_TO_INR;
                    return formatINR(inr);
                });
                node.innerHTML = replaced;
            });
        });
    })();

    // Budget input handling
    (function setupBudgetInput() {
        const setBtn = document.getElementById('setBudgetBtn');
        const budgetInput = document.getElementById('userBudget');

        function formatINR(amount) { return '₹' + Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

        function parseAmount(text) {
            if (!text) return 0;
            const cleaned = text.replace(/[₹,\s]/g, '').replace(/[^0-9.\-]/g, '');
            return parseFloat(cleaned) || 0;
        }

        function updateUI(totalINR) {
            const nodes = document.querySelectorAll('.budget-card .budget-amount');
            if (!nodes || nodes.length < 3) return;
            const spent = parseAmount(nodes[1].textContent);
            const remaining = Math.max(0, totalINR - spent);
            nodes[0].textContent = formatINR(totalINR);
            nodes[2].textContent = formatINR(remaining);
            const pct = totalINR > 0 ? Math.min(100, Math.round((spent / totalINR) * 100)) : 0;
            const fill = document.querySelector('.progress-fill');
            const text = document.querySelector('.progress-text');
            if (fill) fill.style.width = pct + '%';
            if (text) text.textContent = pct + '%';
        }

        try {
            const saved = localStorage.getItem('userBudgetINR');
            if (saved && budgetInput) {
                budgetInput.value = Number(saved);
                updateUI(Number(saved));
            }
        } catch (e) {}

        if (setBtn && budgetInput) {
            setBtn.addEventListener('click', function () {
                const val = parseFloat(budgetInput.value);
                if (isNaN(val) || val < 0) { showMessage('Please enter a valid budget amount', 'error'); return; }
                updateUI(val);
                try { localStorage.setItem('userBudgetINR', String(val)); } catch (e) {}
                showMessage('Budget updated', 'success');
            });
        }

        // Clear budget and expenses button
        const clearBtn = document.getElementById('clearBudgetBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', function () {
                if (!confirm('Clear budget and all expenses? This cannot be undone.')) return;
                try {
                    localStorage.removeItem('userBudgetINR');
                    localStorage.removeItem('expenses');
                } catch (e) {}
                // Reset input and UI
                if (budgetInput) budgetInput.value = '';
                try { updateUI(0); } catch (e) {}
                // Reset budget amount displays
                const amtNodes = document.querySelectorAll('.budget-card .budget-amount');
                if (amtNodes && amtNodes.length >= 3) {
                    amtNodes[0].textContent = formatINR(0);
                    amtNodes[1].textContent = formatINR(0);
                    amtNodes[2].textContent = formatINR(0);
                }
                // Reset category amounts
                document.querySelectorAll('.category-amount').forEach(n => n.textContent = formatINR(0));
                // Clear expenses list
                document.querySelectorAll('.expenses-list').forEach(n => n.innerHTML = '');
                // Reset progress
                const fill = document.querySelector('.progress-fill'); if (fill) fill.style.width = '0%';
                const text = document.querySelector('.progress-text'); if (text) text.textContent = '0%';
                showMessage('Budget and expenses cleared', 'success');
            });
        }
    })();

    // Expense logging
    (function setupExpenseLogging() {
        const addBtn = document.getElementById('addExpenseBtn');
        const catSelect = document.getElementById('expenseCategory');
        const descInput = document.getElementById('expenseDesc');
        const amountInput = document.getElementById('expenseAmount');
        const expensesList = document.querySelector('.expenses-list');

        function parseINRText(text) { if (!text) return 0; return parseFloat(text.replace(/[₹,\s]/g, '').replace(/[^0-9.\-]/g, '')) || 0; }
        function formatINR(amount) { return '₹' + Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

        function loadExpenses() { try { const raw = localStorage.getItem('expenses'); return raw ? JSON.parse(raw) : []; } catch (e) { return []; } }
        function saveExpenses(arr) { try { localStorage.setItem('expenses', JSON.stringify(arr)); } catch (e) {} }

        function renderExpenses() {
            const arr = loadExpenses();
            if (!expensesList) return;
            expensesList.innerHTML = '';
            arr.slice().reverse().forEach(exp => {
                const div = document.createElement('div');
                div.className = 'expense-item';
                div.innerHTML = `<span class="expense-icon">${exp.icon || '💸'}</span>
                                 <span class="expense-name">${exp.desc} - ${formatINR(exp.amount)}</span>
                                 <span class="expense-date">${exp.date}</span>`;
                expensesList.appendChild(div);
            });
        }

        function recalcTotals() {
            const arr = loadExpenses();
            const totals = {};
            let spent = 0;
            arr.forEach(exp => { spent += Number(exp.amount) || 0; totals[exp.category] = (totals[exp.category] || 0) + Number(exp.amount || 0); });
            document.querySelectorAll('.category-item').forEach(node => {
                const key = node.getAttribute('data-category');
                const amt = totals[key] || 0;
                const amtNode = node.querySelector('.category-amount');
                if (amtNode) amtNode.textContent = formatINR(amt);
            });
            const budgetNode = document.querySelectorAll('.budget-card .budget-amount')[0];
            const spentNode = document.querySelectorAll('.budget-card .budget-amount')[1];
            const remainingNode = document.querySelectorAll('.budget-card .budget-amount')[2];
            const totalBudget = budgetNode ? parseINRText(budgetNode.textContent) : 0;
            if (spentNode) spentNode.textContent = formatINR(spent);
            if (remainingNode) remainingNode.textContent = formatINR(Math.max(0, totalBudget - spent));
            const pct = totalBudget > 0 ? Math.min(100, Math.round((spent / totalBudget) * 100)) : 0;
            const fill = document.querySelector('.progress-fill');
            const text = document.querySelector('.progress-text');
            if (fill) fill.style.width = pct + '%';
            if (text) text.textContent = pct + '%';
        }

        try { renderExpenses(); recalcTotals(); } catch (e) {}

        if (addBtn) {
            addBtn.addEventListener('click', function () {
                const category = catSelect.value;
                const desc = (descInput.value || '').trim() || 'Expense';
                const amount = parseFloat(amountInput.value);
                if (isNaN(amount) || amount <= 0) { showMessage('Enter a valid expense amount', 'error'); return; }
                const date = new Date().toLocaleDateString();
                const arr = loadExpenses();
                arr.push({ category, desc, amount: Number(amount), date, icon: '🧾' });
                saveExpenses(arr);
                renderExpenses();
                recalcTotals();
                amountInput.value = '';
                descInput.value = '';
                showMessage('Expense added', 'success');
            });
        }
    })();

})();