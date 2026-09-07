import { auth, db } from "./firebase-config.js";
import { signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
let currentUser = null;
let chartInstance = null;
const incomeHistoryContainer = document.getElementById("incomeList");
const expenseHistoryContainer = document.getElementById("expenseList");
// Dashboard Loader
const dashboardLoader = document.getElementById("dashboardLoader");

function hideDashboardLoader() {
  if (dashboardLoader) {
    dashboardLoader.style.display = "none";
  }
}

// Download Loader
const downloadPopup = document.getElementById("downloadPopup");
const downloadMessage = document.getElementById("downloadMessage");

function showDownloadPopup(message){
  if(downloadPopup){
    downloadMessage.innerText = message;
    downloadPopup.style.display = "flex";
  }
}

function hideDownloadPopup(){
  if(downloadPopup){
    downloadPopup.style.display = "none";
  }
}
// Protect Page

onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user;

    await loadData();
    await loadIncomeHistory();
    await loadExpenseHistory();
    await calculateDailyInsights();
    await calculateMonthlyAndWeeklyInsights();
    await loadUserProfile();

    hideDashboardLoader(); // hide animation after dashboard ready
    
    
  } else {
    window.location.href = "login.html";
  }
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "login.html";
});

// Add Income
document.getElementById("incomeForm").addEventListener("submit", async (e) => {
  e.preventDefault();


  const btn = document.getElementById("addIncomeBtn");
  btn.disabled = true;
  btn.innerText = "Adding...";
  const amount = Number(document.getElementById("incomeAmount").value);
  const date = document.getElementById("incomeDate").value;

  await addDoc(collection(db, "users", currentUser.uid, "income"), {
    amount,
    date,
    createdAt: new Date()
  });
 btn.disabled = false;
  btn.innerText = "Add Cash";



// Clear form
document.getElementById("incomeForm").reset();

await loadData();
await loadIncomeHistory(document.getElementById("incomeFilterDate").value);
await calculateDailyInsights();
await calculateMonthlyAndWeeklyInsights();
});



// Add Expense
document.getElementById("expenseForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = document.getElementById("addExpenseBtn");

btn.disabled = true;
btn.innerText = "Adding...";

  const amount = Number(document.getElementById("expenseAmount").value);
  const category = document.getElementById("expenseCategory").value;
  const date = document.getElementById("expenseDate").value;
  if (!category) {
  alert("Please select a category");
  return;
}
  await addDoc(collection(db, "users", currentUser.uid, "expenses"), {
    amount,
    category,
    date,
    createdAt: new Date()
  });

btn.disabled = false;
btn.innerText = "Add Expense";


// Clear form
document.getElementById("expenseForm").reset();

await loadData();
await loadExpenseHistory(document.getElementById("expenseFilterDate").value);
await calculateDailyInsights();
await calculateMonthlyAndWeeklyInsights();
});




//load data
async function loadData() {

  let totalCash = 0;
  let totalSpent = 0;
  let categoryData = {};

  // 🔵 INCOME Fetching
  const incomeSnapshot = await getDocs(
    collection(db, "users", currentUser.uid, "income")
  );

  incomeSnapshot.forEach(item => {
    const data = item.data();
    totalCash += data.amount;
  });

  // 🔴 EXPENSE Fetching
  const expenseSnapshot = await getDocs(
    collection(db, "users", currentUser.uid, "expenses")
  );

  expenseSnapshot.forEach(item => {
    const data = item.data();
    totalSpent += data.amount;

    if (categoryData[data.category]) {
      categoryData[data.category] += data.amount;
    } else {
      categoryData[data.category] = data.amount;
    }
  });

  // 💰 Update Totals
  document.getElementById("totalCash").innerText = "₹" + totalCash;
  document.getElementById("totalSpent").innerText = "₹" + totalSpent;
  document.getElementById("remaining").innerText =
    "₹" + (totalCash - totalSpent);

  renderChart(categoryData);
}



function attachDeleteEvents() {

  // Delete Income
  document.querySelectorAll(".delete-income").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-id");

      const confirmDelete = confirm("Are you sure you want to delete this income entry?");

      if (confirmDelete) {
        await deleteDoc(doc(db, "users", currentUser.uid, "income", id)); //deletes income data in db
        loadData();
        loadIncomeHistory(document.getElementById("incomeFilterDate").value);
      }
    });
  });


  
  // Delete Expense
  document.querySelectorAll(".delete-expense").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-id");

      const confirmDelete = confirm("Are you sure you want to delete this expense entry?");

      if (confirmDelete) {
        await deleteDoc(doc(db, "users", currentUser.uid, "expenses", id));
       
        loadData();
         loadExpenseHistory(document.getElementById("expenseFilterDate").value);

      }
    });
  });
}


// Tabs Switching
const tabButtons = document.querySelectorAll(".tab-btn");
const tabContents = document.querySelectorAll(".tab-content");

tabButtons.forEach(button => {
  button.addEventListener("click", () => {

    tabButtons.forEach(btn => btn.classList.remove("active"));
    tabContents.forEach(content => content.classList.remove("active"));

    button.classList.add("active");
    document.getElementById(button.dataset.tab).classList.add("active");

    // If Overview tab clicked → reload chart
    if (button.dataset.tab === "overview") {
      loadData();
    }

  });
});


//chart representation
function renderChart(categoryData) {

  const canvas = document.getElementById("expenseChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  if (chartInstance) {
    chartInstance.destroy();
  }

  if (Object.keys(categoryData).length === 0) {
    categoryData = { "No Expenses": 1 };
  }

  const labels = Object.keys(categoryData);
  const values = Object.values(categoryData);



  // 🎨 Generate different vibrant colors automatically
  const colors = labels.map((_, index) => {
    const hue = (index * 60) % 360;   // change color every 60 degrees
    return `hsl(${hue}, 70%, 55%)`;
  });

  chartInstance = new Chart(ctx, {
    type: "pie",
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: "#ffffff"
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            padding: 15,
            font: {
              size: 13
            }
          }
        }
      }
    }
  });
}


//exporting logo into pdf (converts logo to Base64)
function loadImageAsBase64(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = function () {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = reject;
    img.src = url;
  });
}


//Date Format
function formatDateToDDMMYYYY(dateString) {
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}


//Generate pdf Function
async function generatePDF(fromDate = null, toDate = null) {

  console.log("🚀 generatePDF started");

  let totalCash = 0;
  let totalSpent = 0;
  let categoryTotals = {};

  console.log("📦 Fetching Firestore data...");

  const incomeSnapshot = await getDocs(collection(db, "users", currentUser.uid, "income"));
  const expenseSnapshot = await getDocs(collection(db, "users", currentUser.uid, "expenses"));

  console.log("✅ Firestore data fetched");

const incomeTable = [
  [
    { text: "Date", bold: true, fillColor: "#dcfce7" },
    { text: "Amount", bold: true, fillColor: "#dcfce7" }
  ]
];

 const expenseTable = [
  [
    { text: "Date", bold: true, fillColor: "#fee2e2" },
    { text: "Category", bold: true, fillColor: "#fee2e2" },
    { text: "Amount", bold: true, fillColor: "#fee2e2" }
  ]
];

  const startDate = fromDate ? new Date(fromDate) : null;
const endDate = toDate ? new Date(toDate) : null;

if (endDate) {
  endDate.setHours(23, 59, 59, 999);
}

  console.log("📅 Date Filter:", startDate, endDate);

  // -------- Income --------
  incomeSnapshot.forEach(item => {
    const data = item.data();
    const entryDate = new Date(data.date);

    if (startDate && endDate) {
      if (entryDate < startDate || entryDate > endDate) return;
    }

    totalCash += data.amount;

    incomeTable.push([
      formatDateToDDMMYYYY(data.date),
      { text: "Rs. " + data.amount, alignment: "right" }
    ]);
  });

  console.log("💰 Total Income:", totalCash);

  // -------- Expense --------
  expenseSnapshot.forEach(item => {
    const data = item.data();
    const entryDate = new Date(data.date);
    console.log("Entry Date:", entryDate);
console.log("Start:", startDate);
console.log("End:", endDate);

    // TEMP: no filter for debugging
    if (startDate && endDate) {
      if (entryDate < startDate || entryDate > endDate) return;
    }

    totalSpent += data.amount;

    if (data.category) {
      if (!categoryTotals[data.category]) {
        categoryTotals[data.category] = 0;
      }
      categoryTotals[data.category] += data.amount;
    }

    expenseTable.push([
      formatDateToDDMMYYYY(data.date),
      data.category || "Unknown",
      { text: "Rs. " + data.amount, alignment: "right" }
    ]);
  });

  console.log("💸 Total Expense:", totalSpent);
  console.log("📊 Category Totals:", categoryTotals);

  const remaining = totalCash - totalSpent;

  let highestCategory = null;
  let highestAmount = 0;

  for (let category in categoryTotals) {
    if (categoryTotals[category] > highestAmount) {
      highestAmount = categoryTotals[category];
      highestCategory = category;
    }
  }

  console.log("🏆 Highest Category:", highestCategory);
  console.log("🏆 Highest Amount:", highestAmount);

  const today = formatDateToDDMMYYYY(new Date().toLocaleDateString("en-CA"));
  // Replace / with - for file naming
const formattedToday = today.replaceAll("/", "-");

  let logoBase64 = null;

  try {
    logoBase64 = await loadImageAsBase64("assets/logofinish.jpeg");
    console.log("🖼 Logo loaded successfully");
  } catch (err) {
    console.log("⚠ Logo failed to load");
  }

  let analysisBlock;

  if (highestCategory) {
    analysisBlock = {
      stack: [
        {
          text: "Highest Spending Category: " + highestCategory,
          bold: true
        },
        {
          text: "Total Spent: Rs. " + highestAmount,
          margin: [0, 5, 0, 10]
        }
      ]
    };
  } else {
    analysisBlock = {
      text: "No expense data available.",
      margin: [0, 5, 0, 10]
    };
  }

  console.log("📄 Building PDF document...");

  const docDefinition = {
    pageMargins: [40, 60, 40, 60],

    header: {
      margin: [40, 20, 40, 10],
      columns: [
        logoBase64 ? { image: logoBase64, width: 30 } : {},
        {
          text: "SpendWise Financial Report",
          alignment: "center",
          fontSize: 18,
          bold: true,
          color: "#16a34a",
          // margin: [-50, 15, 0, 0]
        }
      ]
    },

    footer: function(currentPage, pageCount) {
      return {
        text: "Page " + currentPage + " of " + pageCount,
        alignment: "center",
        fontSize: 9
      };
    },

    content: [
      { text: "Generated on: " + today, margin: [0, 0, 0, 10] },
      startDate && endDate
  ? {
      text:
        "Report Period: " +
        formatDateToDDMMYYYY(fromDate) +
        " - " +
        formatDateToDDMMYYYY(toDate),
      bold: true,
      margin: [0, 0, 0, 15],
      color: "#374151"
    }
  : {
      text: "Full Financial Report",
      bold: true,
      margin: [0, 0, 0, 15],
      color: "#374151"
    },

      { text: "Income Details", style: "incomeHeader" },

      {
        table: {
          widths: ["*", "auto"],
          body: incomeTable
        },
        layout: "lightHorizontalLines",
        margin: [0, 5, 0, 20]
      },

{ text: "Expense Details", style: "expenseHeader" },
      {
        table: {
          widths: ["*", "*", "auto"],
          body: expenseTable
        },
        layout: "lightHorizontalLines",
        margin: [0, 5, 0, 20]
      },

      {
        table: {
          widths: ["*", "auto"],
          body: [
            [{ text: "Total Income", bold: true }, { text: "Rs. " + totalCash, alignment: "right" }],
            [{ text: "Total Expense", bold: true }, { text: "Rs. " + totalSpent, alignment: "right" }],
            [{ text: "Remaining Balance", bold: true, color: "#16a34a" }, { text: "Rs. " + remaining, alignment: "right", color: "#16a34a" }]
          ]
        },
        layout: "noBorders"
      },

      { text: "Overall Spending Analysis", style: "sectionHeader", margin: [0, 20, 0, 5] },

    analysisBlock = {
  stack: [
    {
      text: "⚠ Highest Spending Category: " + highestCategory,
      bold: true,
      fontSize: 13,
      color: "#dc2626"
    },
    {
      text: "Total Spent: Rs. " + highestAmount,
      margin: [0, 5, 0, 10],
      fontSize: 12
    }
  ],
  margin: [0, 10, 0, 10]
}
    ],

    styles: {
      sectionHeader: {
        fontSize: 14,
        bold: true,
        margin: [0, 10, 0, 5],
        color: "#111827"
      },
      incomeHeader: {
    fontSize: 15,
    bold: true,
    margin: [0, 15, 0, 5],
    color: "#16a34a"
  },

  expenseHeader: {
    fontSize: 15,
    bold: true,
    margin: [0, 15, 0, 5],
    color: "#dc2626"
  }
    }
  };

  console.log("📥 Generating PDF now...");
  let fileName;

if (startDate && endDate) {
  const formattedFrom = formatDateToDDMMYYYY(fromDate).replaceAll("/", "-");
  const formattedTo = formatDateToDDMMYYYY(toDate).replaceAll("/", "-");

  fileName = `SpendWise_Report_${formattedFrom}_to_${formattedTo}.pdf`;
} else {
  fileName = `SpendWise_Report_${formattedToday}.pdf`;
}

pdfMake.createPdf(docDefinition).download(fileName);
  console.log("✅ PDF download triggered");
}


//Buttons for generating pdf
// Buttons for generating pdf
document.addEventListener("DOMContentLoaded", () => {

  const fullBtn = document.getElementById("downloadFullReport");
  const dateBtn = document.getElementById("downloadDateReport");
const today = new Date().toLocaleDateString("en-CA");
  const profileToggle = document.getElementById("profileToggle");
  const profileDropdown = document.getElementById("profileDropdown");

 document.getElementById("incomeDate").value = new Date().toLocaleDateString("en-CA");
document.getElementById("expenseDate").value = new Date().toLocaleDateString("en-CA");

  document.getElementById("incomeFilterDate").value = today;
  document.getElementById("expenseFilterDate").value = today;

  if (profileToggle) {
    profileToggle.addEventListener("click", () => {
      profileDropdown.style.display =
        profileDropdown.style.display === "block" ? "none" : "block";
    });
  }

  // FULL REPORT DOWNLOAD
  if (fullBtn) {

    fullBtn.addEventListener("click", async () => {

      showDownloadPopup("Preparing your report...");

      await generatePDF();

      downloadMessage.innerText = "Thanks for downloading!";

      setTimeout(() => {
        hideDownloadPopup();
      }, 2000);

    });

  }

  // DATE REPORT DOWNLOAD
  if (dateBtn) {

    dateBtn.addEventListener("click", async () => {

      const fromDate = document.getElementById("fromDate").value;
      const toDate = document.getElementById("toDate").value;

      if (!fromDate || !toDate) {
        alert("Please select both dates");
        return;
      }

      showDownloadPopup("Generating date report...");

      await generatePDF(fromDate, toDate);

      downloadMessage.innerText = "Thanks for downloading!";

      setTimeout(() => {
        hideDownloadPopup();
      }, 2000);

    });

  }

});


//For Daily Comparision 
async function calculateDailyInsights() {

  const expenseSnapshot = await getDocs(collection(db, "users", currentUser.uid, "expenses"));
  const incomeSnapshot = await getDocs(collection(db, "users", currentUser.uid, "income"));

  let todayExpense = 0;
  let yesterdayExpense = 0;
  let todayIncome = 0;

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  expenseSnapshot.forEach(doc => {
    const data = doc.data();
    const entryDate = new Date(data.date);

    if (entryDate.toDateString() === today.toDateString()) {
      todayExpense += data.amount;
    }

    if (entryDate.toDateString() === yesterday.toDateString()) {
      yesterdayExpense += data.amount;
    }
  });

  incomeSnapshot.forEach(doc => {
    const data = doc.data();
    const entryDate = new Date(data.date);

    if (entryDate.toDateString() === today.toDateString()) {
      todayIncome += data.amount;
    }
  });

const difference = todayExpense - yesterdayExpense;
  const savingsToday = todayIncome - todayExpense;

  let savingsRate = 0;
  if (todayIncome > 0) {
    savingsRate = ((savingsToday / todayIncome) * 100).toFixed(1);
  }


  // Update UI
  document.getElementById("todayExpense").innerText =
    "Today Expense: Rs " + todayExpense;

  document.getElementById("yesterdayExpense").innerText =
    "Yesterday Expense: Rs " + yesterdayExpense;

  if (difference > 0) {
    document.getElementById("differenceText").innerText =
      "You spent Rs " + difference + " more today ↑";
  } else if (difference < 0) {
    document.getElementById("differenceText").innerText =
      "You reduced spending by Rs " + Math.abs(difference) + " ↓";
  } else {
    document.getElementById("differenceText").innerText =
      "Spending same as yesterday";
  }

  document.getElementById("savingsToday").innerText =
    "Savings Today: Rs " + savingsToday;

  document.getElementById("savingsRate").innerText =
    "Savings Rate: " + savingsRate + "%";
}


//Monthy and Weekly Comparision
async function calculateMonthlyAndWeeklyInsights() {

  const expenseSnapshot = await getDocs(collection(db, "users", currentUser.uid, "expenses"));
  const incomeSnapshot = await getDocs(collection(db, "users", currentUser.uid, "income"));

  let monthIncome = 0;
  let monthExpense = 0;
  let weeklyExpense = 0;

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(today.getDate() - 7);

  // 🔵 Income Loop
  incomeSnapshot.forEach(doc => {
    const data = doc.data();
    const entryDate = new Date(data.date);

    if (
      entryDate.getMonth() === currentMonth &&
      entryDate.getFullYear() === currentYear
    ) {
      monthIncome += data.amount;
    }
  });

  // 🔴 Expense Loop
  expenseSnapshot.forEach(doc => {
    const data = doc.data();
    const entryDate = new Date(data.date);

    if (
      entryDate.getMonth() === currentMonth &&
      entryDate.getFullYear() === currentYear
    ) {
      monthExpense += data.amount;
    }

    if (entryDate >= sevenDaysAgo && entryDate <= today) {
      weeklyExpense += data.amount;
    }
  });



  const monthSavings = monthIncome - monthExpense;

  let savingsRate = 0;
  if (monthIncome > 0) {
    savingsRate = ((monthSavings / monthIncome) * 100).toFixed(1);
  }

  // 🚦 Financial Status Logic
  let statusText = "";
  let statusColor = "";

  if (savingsRate >= 40) {
    statusText = "Excellent Control ✅";
    statusColor = "#16a34a";
  } else if (savingsRate >= 20) {
    statusText = "Good Control 👍";
    statusColor = "#22c55e";
  } else if (savingsRate >= 0) {
    statusText = "Needs Attention ⚠";
    statusColor = "#f59e0b";
  } else {
    statusText = "Overspending 🔴";
    statusColor = "#dc2626";
  }

  // 🖥 Update UI
  document.getElementById("monthIncome").innerText =
    "This Month Income: Rs " + monthIncome;

  document.getElementById("monthExpense").innerText =
    "This Month Expense: Rs " + monthExpense;

  document.getElementById("monthSavings").innerText =
    "This Month Savings: Rs " + monthSavings;

  document.getElementById("monthSavingsRate").innerText =
    "Savings Rate: " + savingsRate + "%";

  const statusElement = document.getElementById("financialStatus");
  statusElement.innerText = "Status: " + statusText;
  statusElement.style.color = statusColor;

  document.getElementById("weeklyExpense").innerText =
    "Last 7 Days Expense: Rs " + weeklyExpense;
}
async function loadIncomeHistory(selectedDate = null) {

  const incomeList = document.getElementById("incomeList");
  incomeList.innerHTML = "";

  const snapshot = await getDocs(
    collection(db, "users", currentUser.uid, "income")
  );

const filterDate = selectedDate || new Date().toLocaleDateString("en-CA");
  let hasData = false;

  snapshot.forEach(item => {
    const data = item.data();

    if (data.date !== filterDate) return;

    hasData = true;

    const li = document.createElement("li");
    li.innerHTML = `
      <span>₹${data.amount} - ${data.date}</span>
      <button data-id="${item.id}" class="delete-income">❌</button>
    `;

    incomeList.appendChild(li);
  });

  if (!hasData) {
    incomeList.innerHTML =
      `<li style="color:#6b7280;font-style:italic;">No income found for this date.</li>`;
  }

attachDeleteEvents();
}
async function loadExpenseHistory(selectedDate = null) {

  const expenseList = document.getElementById("expenseList");
  expenseList.innerHTML = "";

  const snapshot = await getDocs(
    collection(db, "users", currentUser.uid, "expenses")
  );

const filterDate = selectedDate || new Date().toLocaleDateString("en-CA");
  let hasData = false;

  snapshot.forEach(item => {
    const data = item.data();

    if (data.date !== filterDate) return;

    hasData = true;

    const li = document.createElement("li");
    li.innerHTML = `
      <span>${data.category} - ₹${data.amount} - ${data.date}</span>
      <button data-id="${item.id}" class="delete-expense">❌</button>
    `;

    expenseList.appendChild(li);
  });

  if (!hasData) {
    expenseList.innerHTML =
      `<li style="color:#6b7280;font-style:italic;">No expenses found for this date.</li>`;
  }

attachDeleteEvents();
}

document.getElementById("incomeFilterDate")
  .addEventListener("change", function() {
    loadIncomeHistory(this.value);
  });

document.getElementById("expenseFilterDate")
  .addEventListener("change", function() {
    loadExpenseHistory(this.value);
  });
 
 
 async function loadUserProfile() {

  const user = auth.currentUser;
  if (!user) return;

  // Email
  document.getElementById("profileEmail").innerText = user.email;

  // Account creation date
  const createdDate = new Date(user.metadata.creationTime);
  document.getElementById("profileCreated").innerText =
    createdDate.toLocaleDateString();

  // Profile initial
  const initial = user.email.charAt(0).toUpperCase();
  document.getElementById("profileInitial").innerText = initial;

  // Fetch income and expense counts
  const incomeSnapshot = await getDocs(
    collection(db, "users", user.uid, "income")
  );

  const expenseSnapshot = await getDocs(
    collection(db, "users", user.uid, "expenses")
  );

  const incomeCount = incomeSnapshot.size;
  const expenseCount = expenseSnapshot.size;
  const totalTransactions = incomeCount + expenseCount;

  document.getElementById("profileIncomeCount").innerText = incomeCount;
  document.getElementById("profileExpenseCount").innerText = expenseCount;
  document.getElementById("profileTotalTransactions").innerText = totalTransactions;

}
