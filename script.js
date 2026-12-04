// ==========================================
// TAHAP 1: Mengambil Elemen HTML (DOM)
// ==========================================

// 1. Elemen tampilan saldo & ringkasan
const balanceEl = document.getElementById("balance");
const totalIncomeEl = document.getElementById("total-income");
const totalExpenseEl = document.getElementById("total-expense");

// 2. Elemen form & input dari pengguna
const formEl = document.getElementById("transaction-form");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeSelect = document.getElementById("type");
const categorySelect = document.getElementById("category");

// 3. Elemen daftar riwayat transaksi & filter
const transactionListEl = document.getElementById("transaction-list");
const emptyStateEl = document.getElementById("empty-state");
const clearAllBtn = document.getElementById("clear-all-btn");
const filterButtons = document.querySelectorAll(".filter-btn");

const transactionCountEl = document.getElementById("transaction-count");
const searchInput = document.getElementById("search-input");
const themeToggleBtn = document.getElementById("theme-toggle");
const sortSelect = document.getElementById("sort-select");

const setBudgetBtn = document.getElementById("set-budget-btn");
const budgetStatusEl = document.getElementById("budget-status");
const budgetProgressEl = document.getElementById("budget-progress");

const formTitleEl = document.getElementById("form-title");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const exportCsvBtn = document.getElementById("export-csv-btn");

// ==========================================
// TAHAP 3: Menyimpan Data (Array & Object)
// ==========================================

// Wadah daftar semua transaksi (awalnya masih kosong)
let transactions = [];
// Menyimpan filter yang sedang aktif ("all", "income", atau "expense")
let currentFilter = "all";
let searchKeyword = "";
let currentSort = "newest";
let budgetLimit = 0;
let editingId = null;

// ==========================================
// TAHAP 2: Menangkap Submit Form (Event Listener)
// ==========================================

formEl.addEventListener("submit", function (event) {
  // Mencegah halaman reload otomatis saat form disubmit
  event.preventDefault();

  // Mengambil nilai yang diketik/dipilih pengguna
  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const type = typeSelect.value;
  const category = categorySelect.value;

  // Validasi sederhana: pastikan data tidak kosong / tidak valid
  if (description === "" || isNaN(amount) || amount <= 0) {
    alert("Mohon isi keterangan dan jumlah uang yang valid (lebih dari 0).");
    return; // Hentikan proses kalau tidak valid
  }

  if (editingId !== null) {
    transactions = transactions.map(function (transaction) {
      if (transaction.id === editingId) {
        return {
          ...transaction,
          description: description,
          amount: amount,
          type: type,
          category: category,
        };
      }
      return transaction;
    });

    cancelEdit();
  }
  else {
    const newTransaction = {
      id: Date.now(),
      description: description,
      amount: amount,
      type: type,
      category: category,
      date: new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    };

    transactions.push(newTransaction);
    formEl.reset();
  }

  saveTransactions();
  renderTransactions();
  updateSummary();
});


// ==========================================
// TAHAP 4: Menampilkan Daftar ke Layar (DOM)
// ==========================================

// Fungsi bantu untuk mengubah angka (25000) menjadi format Rupiah ("Rp 25.000")
function formatRupiah(angka) {
  if (angka < 0) {
    return "-Rp " + Math.abs(angka).toLocaleString("id-ID");
  }
  return "Rp " + angka.toLocaleString("id-ID");
}

// Fungsi untuk menggambar semua transaksi dari Array ke HTML
function renderTransactions() {
  // 1. Kosongkan daftar lama di HTML supaya tidak dobel saat digambar ulang
  transactionListEl.innerHTML = "";

  transactionCountEl.textContent = `(${transactions.length})`;

  // 2. Atur visibilitas tombol Hapus Semua berdasarkan total data
  if (transactions.length === 0) {
    emptyStateEl.textContent = "Belum ada transaksi. Yuk tambahkan transaksi pertamamu!";
    emptyStateEl.classList.remove("hidden");
    clearAllBtn.classList.add("hidden");
    exportCsvBtn.classList.add("hidden");
    return;
  }

  clearAllBtn.classList.remove("hidden");
  exportCsvBtn.classList.remove("hidden");

  // 3. Saring transaksi sesuai filter aktif (tanpa mengubah array transactions asli)
  const filteredTransactions = transactions.filter(function (transaction) {
    const matchesFilter = currentFilter === "all" || transaction.type === currentFilter;
    const matchesSearch = transaction.description.toLowerCase().includes(searchKeyword);

    return matchesFilter && matchesSearch;
  });

  filteredTransactions.sort(function (a, b) {
    if (currentSort === "newest") {
      return b.id - a.id;
    }
    else if (currentSort === "oldest") {
      return a.id - b.id;
    }
    else if (currentSort === "highest") {
      return b.amount - a.amount;
    }
    else {
      return a.amount - b.amount;
    }
  });

  // Jika hasil filter kosong (misal: belum ada pemasukan)
  if (filteredTransactions.length === 0) {
    emptyStateEl.textContent = "Tidak ada transaksi yang cocok";
    emptyStateEl.classList.remove("hidden");
    return;
  }

  // Jika ada data yang ditampilkan, sembunyikan pesan kosong
  emptyStateEl.classList.add("hidden");

  // 4. Loop (ulangi) setiap transaksi hasil filter
  filteredTransactions.forEach(function (transaction) {
    // Buat elemen <li> baru
    const li = document.createElement("li");
    li.classList.add("transaction-item", transaction.type);

    // Tentukan tanda "+" untuk pemasukan, "-" untuk pengeluaran
    const sign = transaction.type === "income" ? "+" : "-";

    // Isi struktur HTML di dalam <li>
    li.innerHTML = `
      <div class="transaction-info">
        <span class="transaction-desc"></span>
        <span class="transaction-category"></span>
      </div>
      <div class="transaction-right">
        <span class="transaction-amount">${sign} ${formatRupiah(transaction.amount)}</span>
        <button class="btn-edit" title="Edit transaksi">&#9998;</button>
        <button class="btn-delete" title="Hapus transaksi">&times;</button>
      </div>
    `;

    // Masukkan teks keterangan & kategori (+ tanggal jika ada) dengan textContent
    const dateText = transaction.date ? ` • ${transaction.date}` : "";
    li.querySelector(".transaction-desc").textContent = transaction.description;
    li.querySelector(".transaction-category").textContent = transaction.category + dateText;

    // Pasang event klik pada tombol hapus (×) di baris ini
    const deleteBtn = li.querySelector(".btn-delete");
    deleteBtn.addEventListener("click", function () {
      deleteTransaction(transaction.id);
    });

    const editBtn = li.querySelector(".btn-edit");
    editBtn.addEventListener("click", function () {
      startEdit(transaction.id);
    });

    // Tempelkan <li> ke dalam <ul id="transaction-list"> di halaman
    transactionListEl.appendChild(li);
  });
}

// ==========================================
// TAHAP 5: Menghitung Saldo, Pemasukan & Pengeluaran
// ==========================================

function updateSummary() {
  let totalIncome = 0;
  let totalExpense = 0;

  // Cek setiap transaksi, lalu tambahkan ke total masing-masing
  transactions.forEach(function (transaction) {
    if (transaction.type === "income") {
      totalIncome += transaction.amount;
    } else {
      totalExpense += transaction.amount;
    }
  });

  // Hitung saldo akhir
  const balance = totalIncome - totalExpense;

  // Perbarui teks angka di kartu saldo HTML
  balanceEl.textContent = formatRupiah(balance);
  totalIncomeEl.textContent = formatRupiah(totalIncome);
  totalExpenseEl.textContent = formatRupiah(totalExpense);

  updateBudget(totalExpense);
}

// ==========================================
// TAHAP 6: Menghapus Transaksi
// ==========================================

function deleteTransaction(id) {
  // Saring array: pertahankan semua transaksi yang id-nya BUKAN id yang dihapus
  if (editingId === id) {
    cancelEdit();
  }
  transactions = transactions.filter(function (transaction) {
    return transaction.id !== id;
  });

  // Simpan perubahan ke localStorage, lalu perbarui tampilan & saldo
  saveTransactions();
  renderTransactions();
  updateSummary();
}

// ==========================================
// TAHAP 7: Menyimpan Data Permanen (localStorage)
// ==========================================

const STORAGE_KEY = "expense_tracker_transactions";

// Menyimpan Array transactions ke memori browser
function saveTransactions() {
  const dataString = JSON.stringify(transactions);
  localStorage.setItem(STORAGE_KEY, dataString);
}

// Mengambil kembali data dari memori browser saat halaman dibuka
function loadTransactions() {
  const savedData = localStorage.getItem(STORAGE_KEY);
  if (savedData) {
    transactions = JSON.parse(savedData);
  }
}

// ==========================================
// TAHAP 9: Tombol "Hapus Semua"
// ==========================================

clearAllBtn.addEventListener("click", function () {
  // Minta konfirmasi dulu supaya tidak terhapus karena salah klik
  const isConfirmed = confirm("Yakin ingin menghapus SEMUA transaksi?");
  if (!isConfirmed) {
    return; // Jika klik Cancel, hentikan proses
  }

  // Kosongkan array transaksi, simpan, lalu perbarui layar & saldo
  transactions = [];
  saveTransactions();
  renderTransactions();
  updateSummary();
});

// ==========================================
// TAHAP 10: Filter Transaksi (Semua / Pemasukan / Pengeluaran)
// ==========================================

filterButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    // 1. Pindahkan tanda "active" ke tombol yang baru diklik
    filterButtons.forEach(function (btn) {
      btn.classList.remove("active");
    });
    button.classList.add("active");

    // 2. Ambil nilai filter dari atribut data-filter di HTML
    currentFilter = button.dataset.filter;

    // 3. Gambar ulang daftar transaksi sesuai filter baru
    renderTransactions();
  });
});

searchInput.addEventListener("input", function () {
  searchKeyword = searchInput.value.trim().toLowerCase();
  renderTransactions();
});

sortSelect.addEventListener("change", function () {
  currentSort = sortSelect.value;
  renderTransactions();
});

const THEME_KEY = "expense_tracker_theme";
const BUDGET_KEY = "expense_tracker_budget"

function updateBudget(totalExpense) {
  budgetProgressEl.classList.remove("warning", "danger");

  if (budgetLimit <= 0) {
    budgetStatusEl.textContent = "Belum ada batas budget.";
    budgetProgressEl.style.width = "0%";
    return;
  }

  const percent = Math.round((totalExpense / budgetLimit) * 100);
  const barWidth = Math.min(percent, 100);

  budgetProgressEl.style.width = barWidth + "%";
  budgetStatusEl.textContent = `Terpakai ${formatRupiah(totalExpense)} dari
  ${formatRupiah(budgetLimit)} (${percent}%)`;

  if (percent >= 100) {
    budgetProgressEl.classList.add("danger");
  }
  else if (percent >= 75) {
    budgetProgressEl.classList.add("warning")
  }
}

setBudgetBtn.addEventListener("click", function () {
  const input = prompt("Masukkan batas pengeluaran (Rp):", budgetLimit || "");

  if (input === null) return;

  const amount = Number(input);

  if (isNaN(amount) || amount < 0) {
    alert("Mohon masukkan angka yang valid.");
    return;
  }

  budgetLimit = amount;
  localStorage.setItem(BUDGET_KEY, String(budgetLimit));
  updateSummary();
});

function loadBudget() {
  const savedBudget = localStorage.getItem(BUDGET_KEY);
  if (savedBudget) {
    budgetLimit = Number(savedBudget);
  }
}

themeToggleBtn.addEventListener("click", function () {
  const isDark = document.body.classList.toggle("dark");
  themeToggleBtn.textContent = isDark ? "☀️ Mode Terang" : "🌙 Mode Gelap";
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
});

function loadTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "dark") {
    document.body.classList.add("dark");
    themeToggleBtn.textContent = "☀️ Mode Terang";
  }
}

function startEdit(id) {
  const target = transactions.find(function (transaction) {
    return transaction.id === id;
  });
  if (!target) return;

  descriptionInput.value = target.description;
  amountInput.value = target.amount;
  typeSelect.value = target.type;
  categorySelect.value = target.category;

  editingId = id;
  formTitleEl.textContent = "Edit Transaksi";
  submitBtn.textContent = "Simpan Perubahan";

  cancelEditBtn.classList.remove("hidden");
  descriptionInput.focus();
}

function cancelEdit() {
  editingId = null;
  formEl.reset();
  formTitleEl.textContent = "Tambah Transaksi Baru";
  submitBtn.textContent = "Tambah Transaksi";

  cancelEditBtn.classList.add("hidden");
}

cancelEditBtn.addEventListener("click", cancelEdit);

exportCsvBtn.addEventListener("click", function () {
  const headers = ["Tanggal,Keterangan,Kategori,Tipe,Jumlah"];

  const rows = transactions.map(function (transaction) {
    const tanggal = transaction.date || "-";
    const keterangan = `"${transaction.description.replace(/"/g, '""')}"`;
    const kategori = transaction.category;
    const tipe = transaction.type === "income" ? "Pemasukan" : "Pengeluaran";
    const jumlah = transaction.amount;

    return `${tanggal},${keterangan},${kategori},${tipe},${jumlah}`;
  });

  const csvContent = headers.concat(rows).join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "riwayat-transaksi.csv";
  link.click();

  URL.revokeObjectURL(url);
});

// Jalankan pertama kali saat halaman dibuka
loadTheme();
loadTransactions();
renderTransactions();
loadBudget();
updateSummary();
