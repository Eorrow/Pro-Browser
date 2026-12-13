
"use strict";

/* PRO-BROWSER HYBRID V3.0 */

const $ = (selector) => document.querySelector(selector);

const STORAGE = {
  bookmarks: "pb_v3_bookmarks",
  history: "pb_v3_history"
};

const state = {
  tabs: [],
  activeId: null,
  page: "home",
  bookmarks: load(STORAGE.bookmarks, []),
  history: load(STORAGE.history, []),
  nextId: 1,
  installPrompt: null
};

function load(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    toast("ไม่สามารถบันทึกข้อมูลในอุปกรณ์ได้");
  }
}

function activeTab() {
  return state.tabs.find(tab => tab.id === state.activeId);
}

function makeTab() {
  const id = state.nextId++;
  return {
    id,
    title: "แท็บใหม่",
    url: "",
    entries: [],
    position: -1
  };
}

function newTab() {
  const tab = makeTab();
  state.tabs.push(tab);
  state.activeId = tab.id;
  renderTabs();
  showPage("home");
  $("#addressInput").value = "";
  $("#frameEmpty").classList.remove("hidden");
  $("#webFrame").src = "about:blank";
  toast("เปิดแท็บใหม่แล้ว");
}

function closeTab(id) {
  const index = state.tabs.findIndex(tab => tab.id === id);
  if (index < 0) return;

  const wasActive = state.activeId === id;
  state.tabs.splice(index, 1);

  if (state.tabs.length === 0) {
    const tab = makeTab();
    state.tabs.push(tab);
    state.activeId = tab.id;
    showPage("home");
  } else if (wasActive) {
    const next = state.tabs[Math.max(0, index - 1)];
    state.activeId = next.id;
    displayActiveTab();
  }

  renderTabs();
}

function switchTab(id) {
  if (!state.tabs.some(tab => tab.id === id)) return;
  state.activeId = id;
  displayActiveTab();
  renderTabs();
}

function renderTabs() {
  const list = $("#tabList");
  list.innerHTML = "";

  state.tabs.forEach(tab => {
    const button = document.createElement("button");
    button.className = "tab" + (tab.id === state.activeId ? " active" : "");
    button.type = "button";
    button.title = tab.url || "แท็บใหม่";

    const title = document.createElement("span");
    title.className = "tab-title";
    title.textContent = tab.title || "แท็บใหม่";

    const close = document.createElement("span");
    close.className = "tab-close";
    close.textContent = "×";
    close.title = "ปิดแท็บ";

    close.addEventListener("click", event => {
      event.stopPropagation();
      closeTab(tab.id);
    });

    button.append(title, close);
    button.addEventListener("click", () => switchTab(tab.id));
    list.appendChild(button);
  });

  const active = activeTab();
  $("#addressInput").value = active?.url || "";
}

function displayActiveTab() {
  const tab = activeTab();
  if (!tab) return;

  if (tab.url) {
    showPage("browser");
    $("#addressInput").value = tab.url;
    $("#browserTitle").textContent = tab.title || tab.url;
    $("#frameEmpty").classList.add("hidden");
    $("#webFrame").src = tab.url;
  } else {
    showPage("home");
    $("#addressInput").value = "";
    $("#frameEmpty").classList.remove("hidden");
    $("#webFrame").src = "about:blank";
  }
}

function showPage(name) {
  state.page = name;

  document.querySelectorAll(".page-view").forEach(page => {
    page.classList.toggle("active", page.id === name + "Page");
  });

  document.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });

  if (name === "bookmarks") renderBookmarks();
  if (name === "history") renderHistory();
}

function normalizeInput(value) {
  const text = value.trim();
  if (!text) return "";

  if (/^https?:\/\//i.test(text)) return text;

  if (/^localhost(:\d+)?(\/.*)?$/i.test(text)) {
    return "http://" + text;
  }

  if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/i.test(text) &&
      !/\s/.test(text)) {
    return "https://" + text;
  }

  return "https://www.google.com/search?q=" +
    encodeURIComponent(text);
}

function navigate(value) {
  const url = normalizeInput(value);
  if (!url) {
    toast("กรุณาใส่เว็บไซต์หรือคำค้นหา");
    return;
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    toast("ที่อยู่เว็บไซต์ไม่ถูกต้อง");
    return;
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    toast("รองรับเฉพาะเว็บไซต์ HTTP และ HTTPS");
    return;
  }

  let tab = activeTab();
  if (!tab) {
    newTab();
    tab = activeTab();
  }

  tab.entries = tab.entries.slice(0, tab.position + 1);
  tab.entries.push(url);
  tab.position = tab.entries.length - 1;
  tab.url = url;
  tab.title = getTitle(url);

  $("#addressInput").value = url;
  $("#browserTitle").textContent = tab.title;
  $("#frameEmpty").classList.add("hidden");
  $("#webFrame").src = url;

  addHistory(url);
  renderTabs();
  showPage("browser");
}

function getTitle(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host || "เว็บไซต์";
  } catch {
    return "เว็บไซต์";
  }
}

function goBack() {
  const tab = activeTab();
  if (!tab || tab.position <= 0) {
    toast("ไม่มีหน้าก่อนหน้าในประวัติของแท็บนี้");
    return;
  }

  tab.position--;
  loadTabEntry(tab);
}

function goForward() {
  const tab = activeTab();
  if (!tab || tab.position >= tab.entries.length - 1) {
    toast("ไม่มีหน้าถัดไปในประวัติของแท็บนี้");
    return;
  }

  tab.position++;
  loadTabEntry(tab);
}

function loadTabEntry(tab) {
  tab.url = tab.entries[tab.position];
  tab.title = getTitle(tab.url);
  $("#addressInput").value = tab.url;
  $("#browserTitle").textContent = tab.title;
  $("#frameEmpty").classList.add("hidden");
  $("#webFrame").src = tab.url;
  renderTabs();
}

function reloadPage() {
  const tab = activeTab();
  if (!tab?.url) {
    toast("ไม่มีเว็บไซต์ให้รีเฟรช");
    return;
  }

  const frame = $("#webFrame");
  try {
    frame.contentWindow.location.reload();
  } catch {
    frame.src = tab.url;
  }
}

function openExternal() {
  const tab = activeTab();
  if (!tab?.url) {
    toast("ยังไม่มีเว็บไซต์ให้เปิด");
    return;
  }

  const opened = window.open(tab.url, "_blank", "noopener,noreferrer");
  if (!opened) {
    toast("เบราว์เซอร์บล็อกหน้าต่างใหม่ กรุณาอนุญาต Pop-up");
  }
}

function addBookmark(url = activeTab()?.url) {
  if (!url) {
    toast("กรุณาเปิดเว็บไซต์ก่อนบันทึก");
    return;
  }

  if (state.bookmarks.some(item => item.url === url)) {
    toast("เว็บไซต์นี้อยู่ในเว็บโปรดแล้ว");
    return;
  }

  state.bookmarks.unshift({
    url,
    title: getTitle(url),
    date: new Date().toISOString()
  });

  save(STORAGE.bookmarks, state.bookmarks);
  renderBookmarks();
  toast("บันทึกเว็บโปรดแล้ว");
}

function removeBookmark(url) {
  state.bookmarks = state.bookmarks.filter(item => item.url !== url);
  save(STORAGE.bookmarks, state.bookmarks);
  renderBookmarks();
  toast("ลบเว็บโปรดแล้ว");
}

function addHistory(url) {
  state.history.unshift({
    url,
    title: getTitle(url),
    date: new Date().toISOString()
  });

  state.history = state.history.slice(0, 200);
  save(STORAGE.history, state.history);
}

function renderBookmarks() {
  const list = $("#bookmarkList");
  list.innerHTML = "";

  if (!state.bookmarks.length) {
    list.innerHTML = '<div class="empty-list">ยังไม่มีเว็บไซต์ที่บันทึกไว้</div>';
    return;
  }

  state.bookmarks.forEach(item => {
    const row = createListItem(
      item.title,
      item.url,
      "เปิด",
      () => navigate(item.url)
    );

    const remove = document.createElement("button");
    remove.className = "list-action";
    remove.textContent = "ลบ";
    remove.addEventListener("click", () => removeBookmark(item.url));
    row.appendChild(remove);
    list.appendChild(row);
  });
}

function renderHistory() {
  const list = $("#historyList");
  list.innerHTML = "";

  if (!state.history.length) {
    list.innerHTML = '<div class="empty-list">ยังไม่มีประวัติการเข้าชม</div>';
    return;
  }

  state.history.forEach(item => {
    const date = new Date(item.date);
    const label = Number.isNaN(date.getTime())
      ? item.url
      : date.toLocaleString("th-TH");

    list.appendChild(
      createListItem(item.title, label, "เปิด", () => navigate(item.url))
    );
  });
}

function createListItem(title, subtitle, actionText, action) {
  const row = document.createElement("div");
  row.className = "list-item";

  const main = document.createElement("div");
  main.className = "list-item-main";

  const strong = document.createElement("strong");
  strong.textContent = title;

  const small = document.createElement("small");
  small.textContent = subtitle;

  const button = document.createElement("button");
  button.className = "list-action";
  button.textContent = actionText;
  button.addEventListener("click", action);

  main.append(strong, small);
  row.append(main, button);
  return row;
}

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 2300);
}

function updateClock() {
  const now = new Date();

  $("#clock").textContent = now.toLocaleTimeString("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });

  $("#dateText").textContent = now.toLocaleDateString("th-TH", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

async function getWeather() {
  if (!navigator.geolocation) {
    $("#weatherText").textContent = "อุปกรณ์ไม่รองรับตำแหน่ง";
    return;
  }

  $("#weatherText").textContent = "กำลังขอตำแหน่ง...";

  navigator.geolocation.getCurrentPosition(async position => {
    try {
      const { latitude, longitude } = position.coords;
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`;

      const response = await fetch(url);
      if (!response.ok) throw new Error("weather");

      const data = await response.json();
      const current = data.current;

      $("#weatherTemp").textContent =
        Math.round(current.temperature_2m) + "°C";

      const code = current.weather_code;
      let icon = "☀️";
      let description = "ท้องฟ้าแจ่มใส";

      if ([1, 2].includes(code)) {
        icon = "🌤️";
        description = "มีเมฆบางส่วน";
      } else if (code === 3) {
        icon = "☁️";
        description = "มีเมฆมาก";
      } else if ([45, 48].includes(code)) {
        icon = "🌫️";
        description = "มีหมอก";
      } else if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
        icon = "🌧️";
        description = "มีฝน";
      } else if ([95, 96, 99].includes(code)) {
        icon = "⛈️";
        description = "ฝนฟ้าคะนอง";
      }

      $("#weatherIcon").textContent = icon;
      $("#weatherText").textContent = description;
    } catch {
      $("#weatherText").textContent = "โหลดสภาพอากาศไม่สำเร็จ";
    }
  }, () => {
    $("#weatherText").textContent = "กรุณาอนุญาตตำแหน่ง";
  }, { timeout: 10000 });
}

function clearHistory() {
  if (!confirm("ต้องการล้างประวัติทั้งหมดหรือไม่?")) return;
  state.history = [];
  save(STORAGE.history, state.history);
  renderHistory();
  toast("ล้างประวัติแล้ว");
}

function clearAppData() {
  if (!confirm("ล้างบุ๊กมาร์กและประวัติทั้งหมดใช่หรือไม่?")) return;

  state.bookmarks = [];
  state.history = [];
  save(STORAGE.bookmarks, []);
  save(STORAGE.history, []);

  renderBookmarks();
  renderHistory();
  toast("ล้างข้อมูลเรียบร้อย");
}

function setupPBSearch() {
  const form = document.getElementById("pbSearchForm");
  const input = document.getElementById("pbSearchInput");

  if (!form || !input) return;

  form.addEventListener("submit", function(event) {
    event.preventDefault();

    const value = input.value.trim();
    if (!value) return;

    const url = normalizeInput(value);
    window.location.assign(url);
  });
}

function setupEvents() {
  $("#newTabButton").addEventListener("click", newTab);
  $("#newTabTop").addEventListener("click", newTab);

  $("#addressForm").addEventListener("submit", event => {
    event.preventDefault();
    navigate($("#addressInput").value);
  });

  $("#homeSearchForm").addEventListener("submit", event => {
    event.preventDefault();
    navigate($("#homeSearchInput").value);
  });

  $("#backButton").addEventListener("click", goBack);
  $("#forwardButton").addEventListener("click", goForward);
  $("#reloadButton").addEventListener("click", reloadPage);

  $("#homeButton").addEventListener("click", () => showPage("home"));
  $("#homeNavButton").addEventListener("click", () => showPage("home"));

  $("#bookmarkCurrent").addEventListener("click", () => addBookmark());
  $("#openExternalButton").addEventListener("click", openExternal);
  $("#clearHistoryButton").addEventListener("click", clearHistory);
  $("#clearDataButton").addEventListener("click", clearAppData);
  $("#weatherButton").addEventListener("click", getWeather);

  document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.page));
  });

  document.querySelectorAll(".quick-tile[data-url]").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.url));
  });
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  state.installPrompt = event;
  $("#installButton").hidden = false;
});

$("#installButton").addEventListener("click", async () => {
  if (!state.installPrompt) {
    toast("หากใช้ iPhone ให้กดแชร์ แล้วเลือก Add to Home Screen");
    return;
  }

  state.installPrompt.prompt();
  await state.installPrompt.userChoice;
  state.installPrompt = null;
  $("#installButton").hidden = true;
});

window.addEventListener("appinstalled", () => {
  toast("ติดตั้ง Pro-Browser แล้ว");
});

function registerServiceWorker() {
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("./sw.js")
      .catch(() => toast("ระบบออฟไลน์ยังไม่พร้อมใช้งาน"));
  }
}

function startApp() {
  const tab = makeTab();
  state.tabs.push(tab);
  state.activeId = tab.id;

  setupEvents();
 setupPBSearch();
  renderTabs();
  updateClock();
  setInterval(updateClock, 1000);
  renderBookmarks();
  renderHistory();
  registerServiceWorker();
}

startApp();
