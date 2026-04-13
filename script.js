let role = "viewer";
let lineChart;
let pieChart;

const defaultTransactions = [
  { id: 1, date: "2026-03-01", desc: "Salary", amount: 50000, category: "Salary", type: "income" },
  { id: 2, date: "2026-03-02", desc: "Groceries", amount: 2000, category: "Food", type: "expense" },
  { id: 3, date: "2026-03-05", desc: "Travel Ticket", amount: 1500, category: "Travel", type: "expense" },
  { id: 4, date: "2026-03-08", desc: "Freelance Project", amount: 10000, category: "Freelance", type: "income" },
  { id: 5, date: "2026-03-10", desc: "Electricity Bill", amount: 2500, category: "Bills", type: "expense" },
  { id: 6, date: "2026-03-11", desc: "Movie Night", amount: 800, category: "Entertainment", type: "expense" },
  { id: 7, date: "2026-03-12", desc: "Restaurant", amount: 1200, category: "Food", type: "expense" }
];

let transactions = JSON.parse(localStorage.getItem("transactions")) || defaultTransactions;

const table = document.getElementById("transactionTable");
const searchInput = document.getElementById("search");
const typeFilter = document.getElementById("typeFilter");
const categoryFilter = document.getElementById("categoryFilter");
const sortBy = document.getElementById("sortBy");
const emptyMessage = document.getElementById("emptyMessage");
const actionHeader = document.getElementById("actionHeader");
const adminSection = document.getElementById("adminSection");
const roleSwitcher = document.getElementById("roleSwitcher");

const transactionForm = document.getElementById("transactionForm");
const dateInput = document.getElementById("dateInput");
const descInput = document.getElementById("descInput");
const amountInput = document.getElementById("amountInput");
const categoryInput = document.getElementById("categoryInput");
const typeInput = document.getElementById("typeInput");

function saveToLocalStorage() {
  localStorage.setItem("transactions", JSON.stringify(transactions));
}

function updateSummary() {
  let income = 0;
  let expense = 0;

  transactions.forEach((t) => {
    if (t.type === "income") {
      income += t.amount;
    } else {
      expense += t.amount;
    }
  });

  document.getElementById("income").innerText = "₹" + income;
  document.getElementById("expenses").innerText = "₹" + expense;
  document.getElementById("balance").innerText = "₹" + (income - expense);
}

function updateInsights() {
  const expenseTransactions = transactions.filter((t) => t.type === "expense");
  const categoryTotals = {};

  expenseTransactions.forEach((t) => {
    if (categoryTotals[t.category]) {
      categoryTotals[t.category] += t.amount;
    } else {
      categoryTotals[t.category] = t.amount;
    }
  });

  let topCategory = "-";
  let highestAmount = 0;

  for (let category in categoryTotals) {
    if (categoryTotals[category] > highestAmount) {
      highestAmount = categoryTotals[category];
      topCategory = category + " (₹" + highestAmount + ")";
    }
  }

  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const expense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  let observation = "-";

  if (transactions.length === 0) {
    observation = "No transaction data available.";
  } else if (expense > income) {
    observation = "Expenses are higher than income.";
  } else if (income > expense) {
    observation = "You are saving money this period.";
  } else {
    observation = "Income and expenses are balanced.";
  }

  document.getElementById("topCategory").innerText = topCategory;
  document.getElementById("totalTransactions").innerText = transactions.length;
  document.getElementById("observation").innerText = observation;
}

function loadCategories() {
  categoryFilter.innerHTML = `<option value="all">All Categories</option>`;

  const categories = [...new Set(transactions.map((t) => t.category))];

  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.appendChild(option);
  });
}

function getFilteredTransactions() {
  let filtered = [...transactions];

  const searchValue = searchInput.value.toLowerCase().trim();
  const selectedType = typeFilter.value;
  const selectedCategory = categoryFilter.value;
  const selectedSort = sortBy.value;

  if (searchValue) {
    filtered = filtered.filter((t) =>
      t.desc.toLowerCase().includes(searchValue)
    );
  }

  if (selectedType !== "all") {
    filtered = filtered.filter((t) => t.type === selectedType);
  }

  if (selectedCategory !== "all") {
    filtered = filtered.filter((t) => t.category === selectedCategory);
  }

  if (selectedSort === "amountLowToHigh") {
    filtered.sort((a, b) => a.amount - b.amount);
  } else if (selectedSort === "amountHighToLow") {
    filtered.sort((a, b) => b.amount - a.amount);
  } else if (selectedSort === "dateNewest") {
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
  } else if (selectedSort === "dateOldest") {
    filtered.sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  return filtered;
}

function renderTable(data) {
  table.innerHTML = "";

  actionHeader.style.display = role === "admin" ? "table-cell" : "none";

  if (data.length === 0) {
    emptyMessage.style.display = "block";
    return;
  } else {
    emptyMessage.style.display = "none";
  }

  data.forEach((item) => {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>${item.date}</td>
      <td>${item.desc}</td>
      <td>₹${item.amount}</td>
      <td>${item.category}</td>
      <td class="${item.type === "income" ? "income-text" : "expense-text"}">${item.type}</td>
      ${
        role === "admin"
          ? `<td>
              <button class="action-btn" onclick="editTransaction(${item.id})">Edit</button>
              <button class="delete-btn" onclick="deleteTransaction(${item.id})">Delete</button>
            </td>`
          : ``
      }
    `;

    table.appendChild(row);
  });
}

function renderCharts() {
  const lineCanvas = document.getElementById("lineChart");
  const pieCanvas = document.getElementById("pieChart");

  if (!lineCanvas || !pieCanvas) return;

  const ctx1 = lineCanvas.getContext("2d");
  const ctx2 = pieCanvas.getContext("2d");

  if (lineChart) lineChart.destroy();
  if (pieChart) pieChart.destroy();

  const sortedTransactions = [...transactions].sort(
    (a, b) => new Date(a.date) - new Date(b.date)
  );

  const dates = sortedTransactions.map((t) => t.date);
  let balance = 0;

  const balanceData = sortedTransactions.map((t) => {
    if (t.type === "income") {
      balance += t.amount;
    } else {
      balance -= t.amount;
    }
    return balance;
  });

  lineChart = new Chart(ctx1, {
    type: "line",
    data: {
      labels: dates,
      datasets: [
        {
          label: "Balance Trend",
          data: balanceData,
          borderWidth: 2,
          tension: 0.3
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true
    }
  });

  const expenseTransactions = transactions.filter((t) => t.type === "expense");
  const categoryTotals = {};

  expenseTransactions.forEach((t) => {
    categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
  });

  const categories = Object.keys(categoryTotals);
  const values = Object.values(categoryTotals);

  pieChart = new Chart(ctx2, {
    type: "pie",
    data: {
      labels: categories.length ? categories : ["No Expense Data"],
      datasets: [
        {
          data: values.length ? values : [1]
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true
    }
  });
}

function refreshUI() {
  updateSummary();
  updateInsights();
  loadCategories();
  renderTable(getFilteredTransactions());
  renderCharts();
  adminSection.style.display = role === "admin" ? "block" : "none";
}

function deleteTransaction(id) {
  transactions = transactions.filter((item) => item.id !== id);
  saveToLocalStorage();
  refreshUI();
}

function editTransaction(id) {
  const transaction = transactions.find((item) => item.id === id);
  if (!transaction) return;

  dateInput.value = transaction.date;
  descInput.value = transaction.desc;
  amountInput.value = transaction.amount;
  categoryInput.value = transaction.category;
  typeInput.value = transaction.type;

  deleteTransaction(id);
}

transactionForm.addEventListener("submit", function (e) {
  e.preventDefault();

  const newTransaction = {
    id: Date.now(),
    date: dateInput.value,
    desc: descInput.value.trim(),
    amount: Number(amountInput.value),
    category: categoryInput.value,
    type: typeInput.value
  };

  if (
    !newTransaction.date ||
    !newTransaction.desc ||
    !newTransaction.amount ||
    !newTransaction.category ||
    !newTransaction.type
  ) {
    alert("Please fill all fields.");
    return;
  }

  transactions.push(newTransaction);
  saveToLocalStorage();
  transactionForm.reset();
  refreshUI();
});

roleSwitcher.addEventListener("change", (e) => {
  role = e.target.value;
  refreshUI();
});

searchInput.addEventListener("input", refreshUI);
typeFilter.addEventListener("change", refreshUI);
categoryFilter.addEventListener("change", refreshUI);
sortBy.addEventListener("change", refreshUI);

refreshUI();





const darkToggle = document.getElementById("darkToggle");

// load saved mode
if (localStorage.getItem("darkMode") === "true") {
  document.body.classList.add("dark");
  darkToggle.checked = true;
}

darkToggle.addEventListener("change", () => {
  document.body.classList.toggle("dark");

  localStorage.setItem(
    "darkMode",
    document.body.classList.contains("dark")
  );
});





function exportJSON() {
  const dataStr = JSON.stringify(transactions, null, 2);
  const blob = new Blob([dataStr], { type: "application/json" });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = "transactions.json";
  a.click();
}

function exportCSV() {
  let csv = "Date,Description,Amount,Category,Type\n";

  transactions.forEach((t) => {
    csv += `${t.date},${t.desc},${t.amount},${t.category},${t.type}\n`;
  });

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "transactions.csv";
  a.click();
}