const STORAGE_KEY = "kakeiboRecords";

const form = document.getElementById("entry-form");
const dateInput = document.getElementById("entry-date");
const itemInput = document.getElementById("entry-item");
const typeInput = document.getElementById("entry-type");
const amountInput = document.getElementById("entry-amount");
const recordsBody = document.getElementById("records-body");
const incomeTotal = document.getElementById("income-total");
const expenseTotal = document.getElementById("expense-total");
const balanceTotal = document.getElementById("balance-total");
const appMessage = document.getElementById("app-message");

const yenFormatter = new Intl.NumberFormat("ja-JP");
let records = [];
let storageAvailable = true;

function isRecord(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.date === "string" &&
    value.date !== "" &&
    typeof value.item === "string" &&
    value.item.trim() !== "" &&
    (value.type === "income" || value.type === "expense") &&
    Number.isSafeInteger(value.amount) &&
    value.amount >= 0
  );
}

function formatYen(amount) {
  return `${yenFormatter.format(amount)}円`;
}

function showUnavailableState(message) {
  recordsBody.replaceChildren();
  const row = document.createElement("tr");
  const cell = document.createElement("td");
  cell.colSpan = 4;
  cell.textContent = "保存データを読み込めませんでした。";
  row.append(cell);
  recordsBody.append(row);

  incomeTotal.textContent = "—";
  expenseTotal.textContent = "—";
  balanceTotal.textContent = "—";
  appMessage.textContent = message;
}

function renderRecords() {
  recordsBody.replaceChildren();

  if (records.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = "登録されたデータはありません。";
    row.append(cell);
    recordsBody.append(row);
  } else {
    for (const record of records) {
      const row = document.createElement("tr");
      const dateCell = document.createElement("td");
      const itemCell = document.createElement("td");
      const typeCell = document.createElement("td");
      const amountCell = document.createElement("td");

      dateCell.textContent = record.date;
      itemCell.textContent = record.item;
      typeCell.textContent = record.type === "income" ? "収入" : "支出";
      amountCell.textContent = formatYen(record.amount);

      row.append(dateCell, itemCell, typeCell, amountCell);
      recordsBody.append(row);
    }
  }

  const income = records
    .filter((record) => record.type === "income")
    .reduce((total, record) => total + record.amount, 0);
  const expense = records
    .filter((record) => record.type === "expense")
    .reduce((total, record) => total + record.amount, 0);

  incomeTotal.textContent = formatYen(income);
  expenseTotal.textContent = formatYen(expense);
  balanceTotal.textContent = formatYen(income - expense);
}

function loadRecords() {
  try {
    const savedRecords = localStorage.getItem(STORAGE_KEY);

    if (savedRecords === null) {
      records = [];
    } else {
      const parsedRecords = JSON.parse(savedRecords);
      if (!Array.isArray(parsedRecords) || !parsedRecords.every(isRecord)) {
        throw new Error("保存データの形式が正しくありません。");
      }
      records = parsedRecords;
    }

    renderRecords();
  } catch (error) {
    storageAvailable = false;
    showUnavailableState(
      error instanceof SyntaxError
        ? "保存データを読み取れませんでした。"
        : error instanceof Error && error.message === "保存データの形式が正しくありません。"
          ? error.message
          : "保存データを読み込めませんでした。ブラウザーの保存領域を確認してください。",
    );
    console.error("家計簿データの読み込みに失敗しました。", error);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!storageAvailable) {
    appMessage.textContent = "保存データを利用できないため、記録を追加できません。";
    return;
  }

  const item = itemInput.value.trim();
  const amount = Number(amountInput.value);

  if (
    dateInput.value === "" ||
    item === "" ||
    (typeInput.value !== "income" && typeInput.value !== "expense") ||
    !Number.isSafeInteger(amount) ||
    amount < 0
  ) {
    appMessage.textContent = "日付・品目・区分・金額を正しく入力してください。";
    return;
  }

  const newRecord = {
    date: dateInput.value,
    item,
    type: typeInput.value,
    amount,
  };
  const updatedRecords = [...records, newRecord];

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRecords));
  } catch (error) {
    appMessage.textContent = "データを保存できませんでした。ブラウザーの保存領域を確認してください。";
    console.error("家計簿データの保存に失敗しました。", error);
    return;
  }

  records = updatedRecords;
  renderRecords();
  form.reset();
  appMessage.textContent = "";
});

loadRecords();
