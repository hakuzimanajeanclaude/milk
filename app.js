"use strict";

const STORAGE_KEY = "milk";
const form = document.getElementById("milkForm");
const litresInput = document.getElementById("litres");
const formMessage = document.getElementById("formMessage");
const appMessage = document.getElementById("appMessage");
const list = document.getElementById("list");
const installButton = document.getElementById("installButton");
let installPrompt = null;
let data = loadEntries();

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromEntry(entry) {
  if (typeof entry.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entry.day)) {
    const [year, month, day] = entry.day.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (localDateKey(date) === entry.day) return date;
  }
  if (typeof entry.date === "string") {
    const legacyDate = new Date(entry.date);
    if (!Number.isNaN(legacyDate.getTime())) return legacyDate;
  }
  if (typeof entry.full === "string") {
    const timestamp = new Date(entry.full);
    if (!Number.isNaN(timestamp.getTime())) return timestamp;
  }
  return null;
}

function loadEntries() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) throw new Error("Saved milk data is not a list.");
    return saved.filter((entry) =>
      entry && typeof entry.cow === "string" &&
      Number.isFinite(Number(entry.litres)) && Number(entry.litres) > 0
    ).map((entry) => {
      const date = dateFromEntry(entry);
      return {
        id: typeof entry.id === "string" ? entry.id : createId(),
        cow: entry.cow,
        litres: Number(entry.litres),
        time: typeof entry.time === "string" ? entry.time : "Time not recorded",
        day: date ? localDateKey(date) : localDateKey(new Date()),
        createdAt: typeof entry.createdAt === "string" ? entry.createdAt :
          (typeof entry.full === "string" ? entry.full : new Date().toISOString())
      };
    });
  } catch (error) {
    console.error("Could not read milk entries from this device.", error);
    window.addEventListener("DOMContentLoaded", () => {
      appMessage.textContent = "Saved data could not be read. Your existing records were left unchanged.";
    }, { once: true });
    return [];
  }
}

function createId() {
  return globalThis.crypto?.randomUUID ? crypto.randomUUID() :
    `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function saveEntries() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error("Could not save milk entries on this device.", error);
    formMessage.textContent = "Could not save this entry. Check available device storage and try again.";
    return false;
  }
}

function startOfWeek(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);
  return start;
}

function formatShortDate(date) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

function render() {
  const todayKey = localDateKey(new Date());
  const weekStart = startOfWeek(new Date());
  const nextWeekStart = new Date(weekStart);
  nextWeekStart.setDate(nextWeekStart.getDate() + 7);
  const todaysEntries = data.filter((entry) => entry.day === todayKey);
  const weeklyTotal = data.reduce((sum, entry) => {
    const entryDate = dateFromEntry(entry);
    return entryDate && entryDate >= weekStart && entryDate < nextWeekStart ?
      sum + Number(entry.litres) : sum;
  }, 0);

  document.getElementById("totalToday").innerHTML =
    `${todaysEntries.reduce((sum, entry) => sum + Number(entry.litres), 0).toFixed(1)} <span>L</span>`;
  document.getElementById("weekTotal").innerHTML = `${weeklyTotal.toFixed(1)} <span>L</span>`;
  document.getElementById("weekRange").textContent =
    `${formatShortDate(weekStart)} – ${formatShortDate(new Date(nextWeekStart.getTime() - 86400000))}`;
  document.getElementById("entryCount").textContent =
    `${todaysEntries.length} ${todaysEntries.length === 1 ? "entry" : "entries"}`;

  list.replaceChildren();
  if (todaysEntries.length === 0) {
    const row = document.createElement("tr");
    row.className = "empty-row";
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = "Nta mata uyu munsi · No milk recorded today";
    row.append(cell);
    list.append(row);
    return;
  }

  todaysEntries.slice().reverse().forEach((entry) => {
    const row = document.createElement("tr");
    const cowCell = document.createElement("td");
    cowCell.textContent = entry.cow;
    const litresCell = document.createElement("td");
    litresCell.textContent = `${Number(entry.litres).toFixed(1)} L`;
    const timeCell = document.createElement("td");
    timeCell.textContent = entry.time;
    const actionCell = document.createElement("td");
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.setAttribute("aria-label", `Delete ${entry.cow} entry, ${Number(entry.litres).toFixed(1)} litres`);
    deleteButton.textContent = "×";
    deleteButton.addEventListener("click", () => deleteEntry(entry.id));
    actionCell.append(deleteButton);
    row.append(cowCell, litresCell, timeCell, actionCell);
    list.append(row);
  });
}

function deleteEntry(id) {
  const previous = data;
  data = data.filter((entry) => entry.id !== id);
  if (!saveEntries()) {
    data = previous;
    render();
    return;
  }
  appMessage.textContent = "Milk entry deleted.";
  render();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formMessage.textContent = "";
  const litres = Number(litresInput.value);
  if (!Number.isFinite(litres) || litres <= 0) {
    formMessage.textContent = "Shyiramo umubare urenze zero. Enter a quantity greater than zero.";
    litresInput.focus();
    return;
  }

  data.push({
    id: createId(),
    cow: document.getElementById("cow").value,
    litres,
    time: document.getElementById("time").value,
    day: localDateKey(new Date()),
    createdAt: new Date().toISOString()
  });
  if (!saveEntries()) {
    data.pop();
    return;
  }
  litresInput.value = "";
  appMessage.textContent = `Saved ${litres.toFixed(1)} litres for ${document.getElementById("cow").value}.`;
  render();
  litresInput.focus();
});

function updateConnectionStatus() {
  const online = navigator.onLine;
  document.getElementById("connectionStatus").textContent =
    online ? "Ready to track · Data stays on this device" : "Offline · App and saved data are available";
  document.getElementById("connectionDot").classList.toggle("offline", !online);
}

window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  installButton.hidden = true;
  appMessage.textContent = "Milk Tracker was installed.";
});
installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButton.hidden = true;
});

render();
updateConnectionStatus();

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  navigator.serviceWorker.register("./sw.js").then((registration) => {
    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          appMessage.textContent = "An app update is ready. Reload to use the latest version.";
        }
      });
    });
  }).catch((error) => {
    console.error("Service worker registration failed.", error);
    document.getElementById("connectionStatus").textContent = "Offline support could not start in this browser.";
  });
}
