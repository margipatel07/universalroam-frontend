/* ==========================================================================
   UNIVERSALROAM.COM — BUDGET, EXPENSE TRACKER & ROOM SPLIT (js/money-suite.js)
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'universalroam_expenses_v1';

  const els = {
    tabs: document.querySelectorAll('[data-tool-tab]'),
    panels: document.querySelectorAll('[data-tool-panel]'),
    days: document.getElementById('calc-days'),
    dailyCost: document.getElementById('calc-daily-cost'),
    transit: document.getElementById('calc-transit'),
    travelers: document.getElementById('calc-travelers'),
    totalOut: document.getElementById('calc-total-out'),
    perPersonOut: document.getElementById('calc-per-person-out'),
    expenseLabel: document.getElementById('expense-label'),
    expenseAmount: document.getElementById('expense-amount'),
    addExpenseBtn: document.getElementById('add-expense-btn'),
    expenseList: document.getElementById('expense-list'),
    splitBill: document.getElementById('split-bill'),
    splitPeople: document.getElementById('split-people'),
    splitShareOut: document.getElementById('split-share-out')
  };

  let expenses = [];

  function formatInr(amount) {
    const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
    return `₹${safe.toLocaleString('en-IN')}`;
  }

  function switchTab(tabName) {
    els.tabs.forEach((tab) => {
      tab.classList.toggle('is-active', tab.getAttribute('data-tool-tab') === tabName);
    });
    els.panels.forEach((panel) => {
      panel.hidden = panel.getAttribute('data-tool-panel') !== tabName;
    });
  }

  function updateBudgetCalc() {
    const days = Math.max(1, Number(els.days?.value) || 1);
    const daily = Math.max(0, Number(els.dailyCost?.value) || 0);
    const transit = Math.max(0, Number(els.transit?.value) || 0);
    const travelers = Math.max(1, Number(els.travelers?.value) || 1);

    const total = days * daily + transit;
    const perPerson = total / travelers;

    if (els.totalOut) els.totalOut.textContent = formatInr(total);
    if (els.perPersonOut) els.perPersonOut.textContent = formatInr(perPerson);
  }

  function loadExpenses() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      expenses = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(expenses)) expenses = [];
    } catch (_) {
      expenses = [];
    }
  }

  function saveExpenses() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    } catch (_) {
      // Ignore storage quota or privacy mode errors
    }
  }

  function renderExpenses() {
    if (!els.expenseList) return;
    els.expenseList.innerHTML = '';

    if (expenses.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'item-row meta-text';
      empty.textContent = 'No expenses logged yet. Add a note and amount above.';
      els.expenseList.appendChild(empty);
      return;
    }

    let runningTotal = 0;

    expenses.forEach((item, index) => {
      runningTotal += Number(item.amount) || 0;
      const li = document.createElement('li');
      li.className = 'item-row';

      const info = document.createElement('span');
      info.textContent = `${item.label} — `;
      const amt = document.createElement('strong');
      amt.className = 'mono-num';
      amt.textContent = formatInr(item.amount);
      info.appendChild(amt);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-ghost btn-sm';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        expenses.splice(index, 1);
        saveExpenses();
        renderExpenses();
      });

      li.appendChild(info);
      li.appendChild(delBtn);
      els.expenseList.appendChild(li);
    });

    const summary = document.createElement('li');
    summary.className = 'item-row';
    summary.innerHTML = `<span>Total Logged Expenses</span><strong class="mono-num">${formatInr(runningTotal)}</strong>`;
    els.expenseList.appendChild(summary);
  }

  function handleAddExpense() {
    const label = (els.expenseLabel?.value || '').trim();
    const amount = Number(els.expenseAmount?.value);

    if (!label || !Number.isFinite(amount) || amount <= 0) return;

    expenses.unshift({ label, amount });
    saveExpenses();
    renderExpenses();

    if (els.expenseLabel) els.expenseLabel.value = '';
    if (els.expenseAmount) els.expenseAmount.value = '';
  }

  function updateRoomSplit() {
    const bill = Math.max(0, Number(els.splitBill?.value) || 0);
    const people = Math.max(1, Number(els.splitPeople?.value) || 1);
    if (els.splitShareOut) {
      els.splitShareOut.textContent = formatInr(bill / people);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    els.tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        switchTab(tab.getAttribute('data-tool-tab'));
      });
    });

    [els.days, els.dailyCost, els.transit, els.travelers].forEach((input) => {
      if (input) input.addEventListener('input', updateBudgetCalc);
    });

    if (els.addExpenseBtn) {
      els.addExpenseBtn.addEventListener('click', handleAddExpense);
    }

    [els.splitBill, els.splitPeople].forEach((input) => {
      if (input) input.addEventListener('input', updateRoomSplit);
    });

    loadExpenses();
    updateBudgetCalc();
    renderExpenses();
    updateRoomSplit();
  });
})();