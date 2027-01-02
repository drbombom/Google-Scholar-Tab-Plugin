let isSwitchingScholar = false;
let conferencesState = [];
const expandedConfIds = new Set();

// 預設 7 大研討會與各 Program 截稿／重要時程（可透過 JSON 批次匯入，或點 ✎ 個別編輯）
const DEFAULT_CONFERENCES = [
  {
    "id": "ahs-2027",
    "name": "ACM AHs 2027",
    "url": "https://augmented-humans.org/",
    "programs": [
      {
        "id": "ahs-2027-p0",
        "label": "Full / Short Papers",
        "deadline": "2026-11-19"
      },
      {
        "id": "ahs-2027-p1",
        "label": "Posters & Demos",
        "deadline": "2027-01-15"
      },
      {
        "id": "ahs-2027-p2",
        "label": "Workshops Proposal",
        "deadline": "2027-01-18"
      },
      {
        "id": "ahs-2027-p3",
        "label": "Conference Date",
        "deadline": "2027-03-07"
      }
    ]
  },
  {
    "id": "ieee-vr-2027",
    "name": "IEEE VR 2027",
    "url": "https://ieeevr.org/2027/",
    "programs": [
      {
        "id": "ieee-vr-2027-p0",
        "label": "Abstract Submission",
        "deadline": "2026-08-24"
      },
      {
        "id": "ieee-vr-2027-p1",
        "label": "Papers Submission",
        "deadline": "2026-08-31"
      },
      {
        "id": "ieee-vr-2027-p2",
        "label": "Tutorials",
        "deadline": "2026-12-09"
      },
      {
        "id": "ieee-vr-2027-p3",
        "label": "Conference Date",
        "deadline": "2027-02-27"
      }
    ]
  },
  {
    "id": "sigchi-2027",
    "name": "ACM SIGCHI 2027",
    "url": "https://chi2027.acm.org/",
    "programs": [
      {
        "id": "sigchi-2027-p0",
        "label": "Full Papers",
        "deadline": "2026-09-10"
      },
      {
        "id": "sigchi-2027-p1",
        "label": "Workshops (Organizer)",
        "deadline": "2026-10-01"
      },
      {
        "id": "sigchi-2027-p2",
        "label": "Meet-Ups (Organizer)",
        "deadline": "2026-10-01"
      },
      {
        "id": "sigchi-2027-p3",
        "label": "Panels",
        "deadline": "2026-11-19"
      },
      {
        "id": "sigchi-2027-p4",
        "label": "Digital Experience Comp.",
        "deadline": "2026-12-04"
      },
      {
        "id": "sigchi-2027-p5",
        "label": "Journals",
        "deadline": "2027-01-14"
      },
      {
        "id": "sigchi-2027-p6",
        "label": "Posters",
        "deadline": "2027-01-21"
      },
      {
        "id": "sigchi-2027-p7",
        "label": "Interactive Demos",
        "deadline": "2027-01-21"
      },
      {
        "id": "sigchi-2027-p8",
        "label": "Student Research Comp.",
        "deadline": "2027-01-21"
      },
      {
        "id": "sigchi-2027-p9",
        "label": "Dissertation Roundtable",
        "deadline": "2027-01-21"
      },
      {
        "id": "sigchi-2027-p10",
        "label": "Conference Date",
        "deadline": "2027-05-10"
      }
    ]
  },
  {
    "id": "siggraph-2027",
    "name": "ACM SIGGRAPH 2027",
    "url": "https://s2027.siggraph.org/",
    "programs": [
      {
        "id": "siggraph-2027-p0",
        "label": "Technical Papers (Form)",
        "deadline": "2027-01-21"
      },
      {
        "id": "siggraph-2027-p1",
        "label": "Technical Papers (Full)",
        "deadline": "2027-01-28"
      },
      {
        "id": "siggraph-2027-p2",
        "label": "Art Gallery",
        "deadline": "2027-02-02"
      },
      {
        "id": "siggraph-2027-p3",
        "label": "Technical Workshops",
        "deadline": "2027-02-02"
      },
      {
        "id": "siggraph-2027-p4",
        "label": "Emerging Technologies",
        "deadline": "2027-02-23"
      },
      {
        "id": "siggraph-2027-p5",
        "label": "Immersive Pavilion",
        "deadline": "2027-02-23"
      },
      {
        "id": "siggraph-2027-p6",
        "label": "Real-Time Live!",
        "deadline": "2027-02-23"
      },
      {
        "id": "siggraph-2027-p7",
        "label": "Talks",
        "deadline": "2027-02-23"
      },
      {
        "id": "siggraph-2027-p8",
        "label": "Courses",
        "deadline": "2027-02-23"
      },
      {
        "id": "siggraph-2027-p9",
        "label": "Production Sessions",
        "deadline": "2027-02-23"
      },
      {
        "id": "siggraph-2027-p10",
        "label": "Games",
        "deadline": "2027-02-23"
      },
      {
        "id": "siggraph-2027-p11",
        "label": "Posters",
        "deadline": "TBA"
      },
      {
        "id": "siggraph-2027-p12",
        "label": "Conference Date",
        "deadline": "2027-08-08"
      }
    ]
  },
  {
    "id": "ieee-ismar-2027",
    "name": "IEEE ISMAR 2027",
    "url": "https://www.ieeeismar.net/2027/",
    "programs": [
      {
        "id": "ieee-ismar-2027-p0",
        "label": "Abstract (Tentative)",
        "deadline": "2027-03-08"
      },
      {
        "id": "ieee-ismar-2027-p1",
        "label": "Full Papers (Tentative)",
        "deadline": "2027-03-15"
      },
      {
        "id": "ieee-ismar-2027-p2",
        "label": "Workshops & Tutorials",
        "deadline": "TBA"
      },
      {
        "id": "ieee-ismar-2027-p3",
        "label": "Posters & Demos",
        "deadline": "TBA"
      },
      {
        "id": "ieee-ismar-2027-p4",
        "label": "Conference Date",
        "deadline": "2027-10-11"
      }
    ]
  },
  {
    "id": "siggraph-asia-2027",
    "name": "ACM SIGGRAPH ASIA 2027",
    "url": "https://asia.siggraph.org/2026/about-the-event/siggraph-asia-2027/",
    "programs": [
      {
        "id": "siggraph-asia-2027-p0",
        "label": "Technical Papers",
        "deadline": "TBA"
      },
      {
        "id": "siggraph-asia-2027-p1",
        "label": "Emerging Technologies",
        "deadline": "TBA"
      },
      {
        "id": "siggraph-asia-2027-p2",
        "label": "XR",
        "deadline": "TBA"
      },
      {
        "id": "siggraph-asia-2027-p3",
        "label": "Posters",
        "deadline": "TBA"
      },
      {
        "id": "siggraph-asia-2027-p4",
        "label": "Conference Date",
        "deadline": "2027-11-30"
      }
    ]
  },
  {
    "id": "acm-vrst-2027",
    "name": "ACM VRST 2027",
    "url": "https://vrst.acm.org/",
    "programs": [
      {
        "id": "acm-vrst-2027-p0",
        "label": "Abstract Submission",
        "deadline": "TBA"
      },
      {
        "id": "acm-vrst-2027-p1",
        "label": "Full Papers",
        "deadline": "TBA"
      },
      {
        "id": "acm-vrst-2027-p2",
        "label": "Posters & Demos",
        "deadline": "TBA"
      },
      {
        "id": "acm-vrst-2027-p3",
        "label": "Workshops",
        "deadline": "TBA"
      },
      {
        "id": "acm-vrst-2027-p4",
        "label": "Conference Date",
        "deadline": "TBA"
      }
    ]
  }
];

function formatNumber(val) {
  if (val === undefined || val === null || val === "-") return "-";
  const num = parseInt(val, 10);
  return Number.isNaN(num) ? "-" : num.toLocaleString("zh-TW");
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeScholarUrl(url, userId) {
  if (typeof url === "string" && /^https:\/\/scholar\.google\.com\//i.test(url)) {
    return url;
  }
  const safeId = String(userId || "").replace(/[^A-Za-z0-9_-]/g, "");
  return safeId
    ? `https://scholar.google.com/citations?user=${encodeURIComponent(safeId)}&hl=zh-TW`
    : "https://scholar.google.com/";
}

function sanitizePhotoUrl(url) {
  return typeof url === "string" && /^https:\/\//i.test(url) ? url : "";
}

function sanitizeHttpUrl(url) {
  const trimmed = String(url || "").trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : "";
}

function showError(msg) {
  const errEl = document.getElementById("error-banner");
  if (!errEl) return;
  if (msg) {
    errEl.textContent = msg;
    errEl.classList.remove("hidden");
  } else {
    errEl.classList.add("hidden");
  }
}

function sendBgMessage(payload, { onSuccess, onError, onFinally, retryMsg } = {}) {
  chrome.runtime.sendMessage(payload, (response) => {
    if (typeof onFinally === "function") onFinally();
    if (chrome.runtime.lastError) {
      showError(retryMsg || "背景連線已重置，請再試一次。");
      if (typeof onError === "function") onError();
      return;
    }
    if (typeof onSuccess === "function") onSuccess(response);
  });
}

/* =========================================================
 * 左側：研討會多 Program 倒數計時器 ＋ JSON 批次設定
 * ========================================================= */

function cloneDefaultConferences() {
  return DEFAULT_CONFERENCES.map((c) => ({
    ...c,
    programs: c.programs.map((p) => ({ ...p }))
  }));
}

function normalizeIsoDate(raw) {
  const str = String(raw || "").trim();
  const m = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!m) return "";
  const y = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10);
  const d = parseInt(m[3], 10);
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return "";
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function isTbaValue(raw) {
  const str = String(raw || "").trim();
  return !str || /^(tba|tbd)$/i.test(str);
}

function normalizeDeadlineValue(raw) {
  const str = String(raw || "").trim();
  if (/^(tba|tbd)$/i.test(str)) return "TBA";
  return normalizeIsoDate(str);
}

/**
 * 產生可一鍵複製貼給 Gemini / AI 的提示詞與 JSON 格式範本
 */
function buildAiPromptTemplate() {
  const currentNames = (conferencesState.length > 0 ? conferencesState : DEFAULT_CONFERENCES)
    .map((c) => `- ${c.name}`)
    .join("\n");

  const schemaExample = [
    {
      name: "IEEE ISMAR 2027",
      url: "https://www.ieeeismar.net/2027/",
      programs: [
        { label: "Abstract (Tentative)", deadline: "2027-03-08" },
        { label: "Full Papers (Tentative)", deadline: "2027-03-15" },
        { label: "Workshops & Tutorials", deadline: "TBA" },
        { label: "Posters & Demos", deadline: "TBA" },
        { label: "Conference Date", deadline: "2027-10-11" }
      ]
    }
  ];

  return [
    '請幫我查詢以下研討會的最新官方網址與各個 Program 的「投稿截止日期」（如 Abstract、Full Papers、Workshops、Posters & Demos、Doctoral Consortium、Immersive Pavilion、Emerging Technologies、XR 等），並在每個研討會加上一筆 label 為 "Conference Date"（研討會第一天開幕日期）。只需要投稿截止日期與 Conference Date，不要包含通知日（Notification）、修訂稿（Revised）或 Camera-Ready。若官網尚未公告請填寫 "TBA"，並嚴格只輸出符合下方格式的純 JSON 陣列（不要加上註解）：',
    "",
    "目標研討會清單（可自行增減）：",
    currentNames,
    "",
    "格式規範：",
    "1. 最外層為 JSON 陣列（Array），每個元素代表一場研討會。",
    "2. 欄位說明：",
    '   - "name": 研討會名稱（字串，必填）',
    '   - "url": 官方網站網址（https:// 開頭字串，選填）',
    '   - "programs": 陣列（必填），內含多個 { "label": "Program 名稱", "deadline": "YYYY-MM-DD" 或 "TBA" }',
    '3. deadline 可為 YYYY-MM-DD（或 YYYY/MM/DD）格式，若官網尚未公告確切日期請直接填寫 "TBA"。',
    '4. 每場研討會只列出投稿截止日期，並額外加上一筆 { "label": "Conference Date", "deadline": "YYYY-MM-DD" 或 "TBA" }。',
    "",
    "JSON 範例：",
    "```json",
    JSON.stringify(schemaExample, null, 2),
    "```"
  ].join("\n");
}

/**
 * 匯出乾淨的 JSON 字串（去除內部 id 欄位，方便閱讀與編輯）
 */
function serializeConferencesForExport(list) {
  const clean = (Array.isArray(list) ? list : []).map((c) => ({
    name: c.name || "",
    url: c.url || "",
    programs: (Array.isArray(c.programs) ? c.programs : []).map((p) => ({
      label: p.label || "",
      deadline: p.deadline || ""
    }))
  }));
  return JSON.stringify(clean, null, 2);
}

/**
 * 解析並驗證使用者／AI 提供的 JSON 設定（支援自動移除 Markdown 程式碼區塊）
 */
function parseConferencesJson(rawText) {
  let text = String(rawText || "").trim();
  if (!text) {
    return { error: "請先貼上 JSON 內容或讀取 .json 檔案。" };
  }

  // 自動去除 ```json ... ``` 或 ``` ... ``` 包裹
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    return { error: `JSON 語法錯誤：${err.message}` };
  }

  const rawList = Array.isArray(parsed)
    ? parsed
    : (parsed && Array.isArray(parsed.conferences) ? parsed.conferences : null);

  if (!rawList || rawList.length === 0) {
    return { error: "JSON 最外層必須是非空的陣列（或包含 conferences 陣列的物件）。" };
  }

  const nowTs = Date.now();
  const normalized = [];

  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    if (!item || typeof item !== "object") {
      return { error: `第 ${i + 1} 筆資料格式不正確，應為物件。` };
    }

    const name = String(item.name || "").trim();
    if (!name) {
      return { error: `第 ${i + 1} 筆資料缺少必填欄位 "name"。` };
    }

    const url = item.url ? sanitizeHttpUrl(item.url) : "";
    const programs = [];

    if (Array.isArray(item.programs) && item.programs.length > 0) {
      item.programs.forEach((p, j) => {
        if (!p || typeof p !== "object") return;
        const label = String(p.label || p.name || "截稿日期").trim();
        const rawDeadline = p.deadline !== undefined ? p.deadline : (p.date !== undefined ? p.date : "");
        const deadline = rawDeadline === "" ? "TBA" : normalizeDeadlineValue(rawDeadline);
        if (deadline) {
          programs.push({
            id: typeof p.id === "string" && p.id.trim() ? p.id.trim() : `prog-${nowTs}-${i}-${j}`,
            label,
            deadline
          });
        }
      });
    } else if (item.deadline !== undefined) {
      const deadline = item.deadline === "" ? "TBA" : normalizeDeadlineValue(item.deadline);
      if (deadline) {
        programs.push({
          id: `prog-${nowTs}-${i}-0`,
          label: String(item.note || "截稿日期").trim(),
          deadline
        });
      }
    }

    if (programs.length === 0) {
      return { error: `「${name}」沒有有效的截稿日期（請使用 YYYY-MM-DD 或 "TBA"）。` };
    }

    normalized.push({
      id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : `conf-${nowTs}-${i}`,
      name,
      url,
      programs
    });
  }

  return { data: normalized };
}

function migrateConferences(list) {
  if (!Array.isArray(list) || list.length === 0) {
    return { data: cloneDefaultConferences(), changed: true };
  }
  const defaultById = new Map(DEFAULT_CONFERENCES.map((c) => [c.id, c]));
  let changed = false;

  const migrated = list.map((item) => {
    if (Array.isArray(item.programs) && item.programs.length > 0) {
      return item;
    }
    changed = true;
    const def = defaultById.get(item.id);
    if (def) {
      return {
        id: item.id,
        name: item.name || def.name,
        url: item.url || def.url,
        programs: def.programs.map((p) => ({ ...p }))
      };
    }
    return {
      id: item.id || `conf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: item.name || "未命名研討會",
      url: item.url || "",
      programs: [
        {
          id: `prog-${Date.now()}`,
          label: item.note || "截稿日期",
          deadline: item.deadline || ""
        }
      ]
    };
  });

  return { data: migrated, changed };
}

function parseDeadlineEndMs(dateStr) {
  const m = String(dateStr || "").match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!m) return NaN;
  return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10), 23, 59, 59, 999).getTime();
}

function formatDisplayDate(dateStr, short = false) {
  const iso = normalizeIsoDate(dateStr);
  if (!iso) return String(dateStr || "").replace(/-/g, "/");
  const slashDate = iso.replace(/-/g, "/");
  return short ? slashDate.slice(5) : slashDate;
}

function getCountdownInfo(dateStr) {
  if (isTbaValue(dateStr)) {
    return { diffMs: Infinity, expired: false, isTba: true, text: "TBA", level: "tba" };
  }
  const endMs = parseDeadlineEndMs(dateStr);
  if (Number.isNaN(endMs)) {
    return { diffMs: Infinity, expired: false, isTba: true, text: "TBA", level: "tba" };
  }
  const diffMs = endMs - Date.now();
  if (diffMs < 0) {
    return { diffMs, expired: true, isTba: false, text: "已截止", level: "expired" };
  }

  const totalHours = Math.floor(diffMs / 3600000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;

  let text;
  if (days === 0) {
    const mins = Math.max(1, Math.floor((diffMs % 3600000) / 60000));
    text = hours > 0 ? `剩 ${hours}時${mins}分` : `剩 ${mins} 分`;
  } else if (days <= 7) {
    text = `剩 ${days}天${hours}時`;
  } else {
    text = `剩 ${days} 天`;
  }

  let level = "normal";
  if (days <= 14) level = "urgent";
  else if (days <= 30) level = "soon";

  return { diffMs, expired: false, isTba: false, text, level };
}

function getProgramSortRank(info) {
  if (!info.expired && !info.isTba) return 0; // 有明確日期且未截止
  if (info.isTba) return 1;                   // TBA 尚未公告
  return 2;                                   // 已截止
}

function sortProgramsWithInfo(programs) {
  return (Array.isArray(programs) ? programs : [])
    .map((prog, origIdx) => ({ prog, info: getCountdownInfo(prog.deadline), origIdx }))
    .sort((a, b) => {
      const rankDiff = getProgramSortRank(a.info) - getProgramSortRank(b.info);
      if (rankDiff !== 0) return rankDiff;
      if (a.info.isTba) return a.origIdx - b.origIdx;
      if (a.info.expired) return b.info.diffMs - a.info.diffMs;
      return a.info.diffMs - b.info.diffMs;
    });
}

function saveConferences(list) {
  conferencesState = list;
  chrome.storage.local.set({ scholarConferences: list });
  renderConferences();
}

function addProgramEditorRow(label = "", deadline = "") {
  const editor = document.getElementById("conf-programs-editor");
  if (!editor) return;

  const row = document.createElement("div");
  row.className = "prog-edit-row";

  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.className = "prog-label-input";
  nameInput.placeholder = "Program（如 Full Papers）";
  nameInput.value = label;

  const dateInput = document.createElement("input");
  dateInput.type = "date";
  dateInput.className = "prog-date-input";
  dateInput.title = "留空即為 TBA（尚未公告）";
  dateInput.value = isTbaValue(deadline) ? "" : deadline;

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "prog-remove-btn";
  removeBtn.title = "移除此 Program";
  removeBtn.textContent = "✕";
  removeBtn.addEventListener("click", () => {
    row.remove();
    if (editor.children.length === 0) {
      addProgramEditorRow("", "");
    }
  });

  row.appendChild(nameInput);
  row.appendChild(dateInput);
  row.appendChild(removeBtn);
  editor.appendChild(row);
}

function closeJsonPanel() {
  const panel = document.getElementById("conf-json-panel");
  if (panel) panel.classList.add("hidden");
}

function openJsonPanel() {
  closeConfForm();
  const panel = document.getElementById("conf-json-panel");
  const textarea = document.getElementById("conf-json-input");
  const msgEl = document.getElementById("conf-json-msg");
  if (msgEl) msgEl.classList.add("hidden");
  if (textarea && !textarea.value.trim()) {
    textarea.value = serializeConferencesForExport(conferencesState);
  }
  panel.classList.remove("hidden");
  textarea.focus();
}

function showConfJsonMsg(text, isInfo = false) {
  const msgEl = document.getElementById("conf-json-msg");
  if (!msgEl) return;
  if (!text) {
    msgEl.classList.add("hidden");
    return;
  }
  msgEl.textContent = text;
  msgEl.classList.toggle("info", isInfo);
  msgEl.classList.remove("hidden");
}

function openConfForm(conf = null) {
  closeJsonPanel();
  const formEl = document.getElementById("conf-form");
  const idInput = document.getElementById("conf-id-input");
  const urlInput = document.getElementById("conf-url-input");
  const nameInput = document.getElementById("conf-name-input");
  const editor = document.getElementById("conf-programs-editor");
  const delBtn = document.getElementById("delete-conf-btn");
  const msgEl = document.getElementById("conf-form-msg");

  if (msgEl) msgEl.classList.add("hidden");
  editor.innerHTML = "";

  if (conf) {
    idInput.value = conf.id || "";
    urlInput.value = conf.url || "";
    nameInput.value = conf.name || "";
    const progs = Array.isArray(conf.programs) && conf.programs.length > 0
      ? conf.programs
      : [{ label: "", deadline: "" }];
    progs.forEach((p) => addProgramEditorRow(p.label || "", p.deadline || ""));
    delBtn.classList.remove("hidden");
  } else {
    idInput.value = "";
    urlInput.value = "";
    nameInput.value = "";
    addProgramEditorRow("Full Papers", "");
    addProgramEditorRow("Posters & Demos", "");
    delBtn.classList.add("hidden");
  }

  formEl.classList.remove("hidden");
  urlInput.focus();
}

function closeConfForm() {
  const formEl = document.getElementById("conf-form");
  if (formEl) formEl.classList.add("hidden");
}

function showConfFormMsg(text, isInfo = false) {
  const msgEl = document.getElementById("conf-form-msg");
  if (!msgEl) return;
  if (!text) {
    msgEl.classList.add("hidden");
    return;
  }
  msgEl.textContent = text;
  msgEl.classList.toggle("info", isInfo);
  msgEl.classList.remove("hidden");
}

function toggleConfExpand(confId) {
  if (expandedConfIds.has(confId)) {
    expandedConfIds.delete(confId);
  } else {
    expandedConfIds.add(confId);
  }
  renderConferences();
}

function renderConferences() {
  const listEl = document.getElementById("conf-list");
  if (!listEl) return;

  if (!Array.isArray(conferencesState) || conferencesState.length === 0) {
    listEl.innerHTML = `<div class="coauthors-empty">尚無研討會，點擊上方「＋ 新增」或「JSON」匯入</div>`;
    return;
  }

  const sortedConfs = conferencesState
    .map((conf, origIdx) => {
      const sortedProgs = sortProgramsWithInfo(conf.programs);
      const primary = sortedProgs[0] || {
        prog: { label: "未設 Program", deadline: "TBA" },
        info: { diffMs: Infinity, expired: false, isTba: true, text: "TBA", level: "tba" }
      };
      const allExpired = sortedProgs.length > 0 && sortedProgs.every((p) => p.info.expired);
      const rank = getProgramSortRank(primary.info);
      return { conf, sortedProgs, primary, allExpired, rank, origIdx };
    })
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      if (a.rank === 1) return a.origIdx - b.origIdx;
      if (a.rank === 2) return b.primary.info.diffMs - a.primary.info.diffMs;
      return a.primary.info.diffMs - b.primary.info.diffMs;
    });

  listEl.innerHTML = "";
  sortedConfs.forEach(({ conf, sortedProgs, primary, allExpired }) => {
    const isExpanded = expandedConfIds.has(conf.id);

    const item = document.createElement("div");
    item.className = `conf-item${isExpanded ? " expanded" : ""}${allExpired ? " expired" : ""}`;
    item.title = isExpanded ? "點擊區塊收合細部 Program" : "點擊區塊展開所有 Program";
    item.addEventListener("click", (e) => {
      if (e.target.closest("a.conf-link, .conf-edit-btn")) return;
      toggleConfExpand(conf.id);
    });

    const head = document.createElement("div");
    head.className = "conf-head";

    const headLeft = document.createElement("div");
    headLeft.className = "conf-head-left";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "conf-toggle-btn";
    toggleBtn.textContent = isExpanded ? "▾" : "▸";
    toggleBtn.title = isExpanded ? "收合細部 Program" : "展開所有 Program";
    headLeft.appendChild(toggleBtn);

    const safeUrl = sanitizeHttpUrl(conf.url);
    if (safeUrl) {
      const link = document.createElement("a");
      link.className = "conf-link";
      link.href = safeUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = conf.name || "未命名研討會";
      link.title = `前往 ${safeUrl}`;
      headLeft.appendChild(link);
    } else {
      const span = document.createElement("span");
      span.className = "conf-link no-url";
      span.textContent = conf.name || "未命名研討會";
      headLeft.appendChild(span);
    }

    const headRight = document.createElement("div");
    headRight.className = "conf-head-right";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "conf-edit-btn";
    editBtn.title = "編輯研討會與各 Program 時間";
    editBtn.textContent = "✎";
    editBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openConfForm(conf);
    });
    headRight.appendChild(editBtn);

    head.appendChild(headLeft);
    head.appendChild(headRight);
    item.appendChild(head);

    if (isExpanded) {
      const progsWrap = document.createElement("div");
      progsWrap.className = "conf-programs-list";

      sortedProgs.forEach(({ prog, info }, idx) => {
        const row = document.createElement("div");
        row.className = `prog-row${idx === 0 && !info.expired && !info.isTba ? " next-up" : ""}${info.expired ? " expired" : ""}`;

        const infoDiv = document.createElement("div");
        infoDiv.className = "prog-info";

        const pName = document.createElement("div");
        pName.className = "prog-name";
        pName.textContent = prog.label || "截稿日期";

        const pDate = document.createElement("div");
        pDate.className = "prog-date";
        pDate.textContent = info.isTba ? "尚未公告" : (formatDisplayDate(prog.deadline, false) || "尚未公告");

        infoDiv.appendChild(pName);
        infoDiv.appendChild(pDate);

        const badge = document.createElement("span");
        badge.className = `conf-badge ${info.level}`;
        badge.textContent = info.text;

        row.appendChild(infoDiv);
        row.appendChild(badge);
        progsWrap.appendChild(row);
      });

      item.appendChild(progsWrap);
    } else {
      const summary = document.createElement("div");
      summary.className = "conf-summary";

      const labelEl = document.createElement("span");
      labelEl.className = "conf-summary-label";
      const dateSuffix = !primary.info.isTba && primary.prog.deadline
        ? ` (${formatDisplayDate(primary.prog.deadline, true)})`
        : "";
      labelEl.textContent = `${primary.prog.label || "截稿"}${dateSuffix}`;

      const badge = document.createElement("span");
      badge.className = `conf-badge ${primary.info.level}`;
      badge.textContent = primary.info.text;

      summary.appendChild(labelEl);
      summary.appendChild(badge);
      item.appendChild(summary);
    }

    listEl.appendChild(item);
  });
}

function initConferencesUI() {
  const jsonBtn = document.getElementById("json-conf-btn");
  const jsonPanel = document.getElementById("conf-json-panel");
  const jsonTextarea = document.getElementById("conf-json-input");
  const copyPromptBtn = document.getElementById("copy-conf-prompt-btn");
  const loadDefaultBtn = document.getElementById("load-default-json-btn");
  const loadFileBtn = document.getElementById("load-json-file-btn");
  const fileInput = document.getElementById("conf-json-file-input");
  const exportJsonBtn = document.getElementById("export-conf-json-btn");
  const applyJsonBtn = document.getElementById("apply-conf-json-btn");
  const cancelJsonBtn = document.getElementById("cancel-conf-json-btn");

  const addBtn = document.getElementById("add-conf-btn");
  const addProgRowBtn = document.getElementById("add-prog-row-btn");
  const cancelBtn = document.getElementById("cancel-conf-btn");
  const saveBtn = document.getElementById("save-conf-btn");
  const deleteBtn = document.getElementById("delete-conf-btn");
  const fetchBtn = document.getElementById("fetch-conf-btn");
  const idInput = document.getElementById("conf-id-input");
  const urlInput = document.getElementById("conf-url-input");
  const nameInput = document.getElementById("conf-name-input");
  const editor = document.getElementById("conf-programs-editor");

  chrome.storage.local.get(["scholarConferences"], ({ scholarConferences }) => {
    const { data, changed } = migrateConferences(scholarConferences);
    conferencesState = data;
    if (changed) {
      chrome.storage.local.set({ scholarConferences: data });
    }
    renderConferences();
  });

  setInterval(renderConferences, 60000);

  // JSON 面板按鈕事件
  jsonBtn.addEventListener("click", () => {
    if (!jsonPanel.classList.contains("hidden")) {
      closeJsonPanel();
    } else {
      jsonTextarea.value = serializeConferencesForExport(conferencesState);
      openJsonPanel();
    }
  });

  cancelJsonBtn.addEventListener("click", closeJsonPanel);

  copyPromptBtn.addEventListener("click", async () => {
    const promptText = buildAiPromptTemplate();
    try {
      await navigator.clipboard.writeText(promptText);
      showConfJsonMsg("已複製 AI 提示詞與 JSON 格式！可直接貼給 Gemini 生成。", true);
    } catch (_err) {
      // 若剪貼簿 API 受限，退回顯示在文字框並選取
      jsonTextarea.value = promptText;
      jsonTextarea.select();
      showConfJsonMsg("已將 AI 格式填入下方文字框，請按 Ctrl+C / Cmd+C 複製。", true);
    }
  });

  if (loadDefaultBtn) {
    loadDefaultBtn.addEventListener("click", () => {
      jsonTextarea.value = serializeConferencesForExport(DEFAULT_CONFERENCES);
      showConfJsonMsg("已填入插件內建預設 JSON，確認後按「套用並更新全部」。", true);
    });
  }

  loadFileBtn.addEventListener("click", () => {
    fileInput.value = "";
    fileInput.click();
  });

  fileInput.addEventListener("change", () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      jsonTextarea.value = String(reader.result || "");
      showConfJsonMsg(`已讀取檔案「${file.name}」，請確認後按「套用並更新全部」。`, true);
    };
    reader.onerror = () => {
      showConfJsonMsg("讀取檔案失敗，請確認檔案是否為 UTF-8 編碼的 JSON。");
    };
    reader.readAsText(file, "utf-8");
  });

  exportJsonBtn.addEventListener("click", () => {
    const content = serializeConferencesForExport(conferencesState);
    const blob = new Blob([content], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "conferences-config.json";
    a.click();
    URL.revokeObjectURL(url);
    showConfJsonMsg("已下載 conferences-config.json 備份檔。", true);
  });

  applyJsonBtn.addEventListener("click", () => {
    const result = parseConferencesJson(jsonTextarea.value);
    if (result.error) {
      showConfJsonMsg(result.error, false);
      return;
    }
    expandedConfIds.clear();
    saveConferences(result.data);
    closeJsonPanel();
  });

  // 單筆新增／編輯表單事件
  addBtn.addEventListener("click", () => {
    const formEl = document.getElementById("conf-form");
    if (!formEl.classList.contains("hidden") && !idInput.value) {
      closeConfForm();
    } else {
      openConfForm(null);
    }
  });

  addProgRowBtn.addEventListener("click", () => {
    addProgramEditorRow("", "");
    editor.scrollTop = editor.scrollHeight;
  });

  cancelBtn.addEventListener("click", closeConfForm);

  fetchBtn.addEventListener("click", async () => {
    const rawUrl = urlInput.value.trim();
    const safeUrl = sanitizeHttpUrl(rawUrl);
    if (!safeUrl) {
      showConfFormMsg("請先輸入完整的 https:// 研討會網址。");
      return;
    }

    let originPattern = "";
    try {
      const parsed = new URL(safeUrl);
      originPattern = `${parsed.origin}/*`;
    } catch (_e) {
      showConfFormMsg("網址格式不正確。");
      return;
    }

    if (chrome.permissions && chrome.permissions.request) {
      try {
        const granted = await chrome.permissions.request({ origins: [originPattern] });
        if (!granted) {
          showConfFormMsg("未授與讀取該網站權限，請手動填寫名稱與 Program 日期。");
          return;
        }
      } catch (_permErr) {
        // 忽略權限 API 異常
      }
    }

    fetchBtn.disabled = true;
    fetchBtn.textContent = "抓取中";
    showConfFormMsg("");

    sendBgMessage(
      { action: "fetchConferenceMeta", url: safeUrl },
      {
        onFinally: () => {
          fetchBtn.disabled = false;
          fetchBtn.textContent = "抓取";
        },
        onError: () => {
          showConfFormMsg("背景連線異常，請再試一次或手動輸入。");
        },
        onSuccess: (res) => {
          if (!res || res.error) {
            showConfFormMsg(res?.error || "無法解析該網址，請手動輸入。");
            return;
          }
          if (res.name) nameInput.value = res.name;
          if (Array.isArray(res.programs) && res.programs.length > 0) {
            editor.innerHTML = "";
            res.programs.forEach((p) => addProgramEditorRow(p.label, p.deadline));
            showConfFormMsg(`已自動帶入 ${res.programs.length} 個 Program 日期，確認後按「儲存」。`, true);
          } else {
            showConfFormMsg(res.warning || "未偵測到明確日期，請手動新增 Program。", false);
          }
        }
      }
    );
  });

  saveBtn.addEventListener("click", () => {
    const name = nameInput.value.trim();
    const rawUrl = urlInput.value.trim();
    const url = rawUrl ? sanitizeHttpUrl(rawUrl) : "";

    if (!name) {
      showConfFormMsg("請輸入研討會名稱。");
      nameInput.focus();
      return;
    }
    if (rawUrl && !url) {
      showConfFormMsg("網址請以 https:// 或 http:// 開頭。");
      urlInput.focus();
      return;
    }

    const rows = [...editor.querySelectorAll(".prog-edit-row")];
    const programs = [];
    rows.forEach((row, idx) => {
      const label = row.querySelector(".prog-label-input").value.trim();
      const rawDate = row.querySelector(".prog-date-input").value.trim();
      if (label || rawDate) {
        programs.push({
          id: `prog-${Date.now()}-${idx}`,
          label: label || "截稿日期",
          deadline: rawDate || "TBA"
        });
      }
    });

    if (programs.length === 0) {
      showConfFormMsg("請至少新增一個 Program（日期留空會自動標記為 TBA）。");
      return;
    }

    const editId = idInput.value.trim();
    if (editId) {
      const updated = conferencesState.map((c) =>
        c.id === editId ? { ...c, name, url, programs } : c
      );
      saveConferences(updated);
    } else {
      const newConf = {
        id: `conf-${Date.now()}`,
        name,
        url,
        programs
      };
      saveConferences([...conferencesState, newConf]);
    }
    closeConfForm();
  });

  deleteBtn.addEventListener("click", () => {
    const editId = idInput.value.trim();
    if (!editId) return;
    expandedConfIds.delete(editId);
    const filtered = conferencesState.filter((c) => c.id !== editId);
    saveConferences(filtered);
    closeConfForm();
  });
}

/* =========================================================
 * 中央與右側：Google Scholar 指標、雙軸圖表與共同作者
 * ========================================================= */

function applyChangeHighlight(elId, roundDiff, todayDiffValue) {
  const valueEl = document.getElementById(elId);
  if (!valueEl) return;
  const cardEl = valueEl.closest(".stat-item");
  if (!cardEl) return;

  cardEl.classList.remove("changed", "changed-down");
  const oldDiffBadge = valueEl.querySelector(".diff-badge");
  if (oldDiffBadge) oldDiffBadge.remove();
  const oldTodayBadge = cardEl.querySelector(".today-badge");
  if (oldTodayBadge) oldTodayBadge.remove();

  const rDiff = Number(roundDiff) || 0;
  if (rDiff !== 0) {
    const isUp = rDiff > 0;
    cardEl.classList.add(isUp ? "changed" : "changed-down");

    const badge = document.createElement("span");
    badge.className = `diff-badge ${isUp ? "up" : "down"}`;
    badge.textContent = isUp ? `+${rDiff}` : `${rDiff}`;
    valueEl.appendChild(badge);
  }

  const tDiff = Number(todayDiffValue) || 0;
  if (tDiff !== 0) {
    const isUp = tDiff > 0;
    if (!rDiff) {
      cardEl.classList.add(isUp ? "changed" : "changed-down");
    }
    const todayBadge = document.createElement("div");
    todayBadge.className = `today-badge ${isUp ? "" : "down"}`;
    todayBadge.textContent = isUp ? `今日 +${tDiff}` : `今日 ${tDiff}`;
    cardEl.appendChild(todayBadge);
  }
}

function switchToScholar(userId, triggerBtn) {
  if (!userId || isSwitchingScholar) return;
  isSwitchingScholar = true;

  const refreshBtn = document.getElementById("refresh-btn");
  const allBtns = document.querySelectorAll(".coauthor-item, #back-home-btn");
  allBtns.forEach((btn) => {
    btn.disabled = true;
  });
  if (refreshBtn) {
    refreshBtn.disabled = true;
    refreshBtn.textContent = "切換中...";
  }
  if (triggerBtn && triggerBtn.classList.contains("coauthor-item")) {
    triggerBtn.classList.add("loading");
    const affEl = triggerBtn.querySelector(".coauthor-aff");
    if (affEl) affEl.textContent = "載入資料中...";
  }

  sendBgMessage(
    { action: "switchUser", userId },
    {
      retryMsg: "背景連線已重置，請再點擊一次。",
      onFinally: () => {
        isSwitchingScholar = false;
        if (refreshBtn) {
          refreshBtn.disabled = false;
          refreshBtn.textContent = "立即更新";
        }
      },
      onError: () => {
        allBtns.forEach((btn) => {
          btn.disabled = false;
        });
      },
      onSuccess: (response) => renderStats(response)
    }
  );
}

function renderCoauthors(stats) {
  const listEl = document.getElementById("coauthors-list");
  const countEl = document.getElementById("coauthors-count");
  const backWrapEl = document.getElementById("back-home-wrap");
  const backBtnEl = document.getElementById("back-home-btn");
  if (!listEl || !countEl) return;

  const currentUid = stats && stats.profile ? stats.profile.userId : "";
  const home = stats && stats.homeProfile ? stats.homeProfile : null;

  if (backWrapEl && backBtnEl) {
    if (home && home.userId && home.userId !== currentUid) {
      backBtnEl.textContent = `← 返回 ${home.name || "我的主頁"}`;
      backBtnEl.dataset.userid = home.userId;
      backBtnEl.disabled = false;
      backWrapEl.classList.remove("hidden");
    } else {
      backWrapEl.classList.add("hidden");
    }
  }

  const coauthors = Array.isArray(stats && stats.coauthors) ? stats.coauthors : [];
  countEl.textContent = String(coauthors.length);

  if (coauthors.length === 0) {
    listEl.innerHTML = `<div class="coauthors-empty">此學者目前無公開共同作者清單</div>`;
    return;
  }

  listEl.innerHTML = "";
  coauthors.forEach((co) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "coauthor-item";
    btn.dataset.userid = co.userId;
    btn.title = `${co.name}${co.affiliation ? ` — ${co.affiliation}` : ""}\n點擊切換中央儀表板`;

    const initial = (co.name || "?").charAt(0).toUpperCase();
    const safePhoto = sanitizePhotoUrl(co.photoUrl);
    if (safePhoto) {
      const img = document.createElement("img");
      img.className = "coauthor-avatar";
      img.src = safePhoto;
      img.alt = co.name;
      img.referrerPolicy = "no-referrer";
      img.onerror = () => {
        const fb = document.createElement("div");
        fb.className = "coauthor-avatar-fallback";
        fb.textContent = initial;
        img.replaceWith(fb);
      };
      btn.appendChild(img);
    } else {
      const fb = document.createElement("div");
      fb.className = "coauthor-avatar-fallback";
      fb.textContent = initial;
      btn.appendChild(fb);
    }

    const meta = document.createElement("div");
    meta.className = "coauthor-meta";

    const nameEl = document.createElement("div");
    nameEl.className = "coauthor-name";
    nameEl.textContent = co.name;

    const affEl = document.createElement("div");
    affEl.className = "coauthor-aff";
    affEl.textContent = co.affiliation || "點擊檢視學術指標";

    meta.appendChild(nameEl);
    meta.appendChild(affEl);
    btn.appendChild(meta);

    btn.addEventListener("click", () => switchToScholar(co.userId, btn));
    listEl.appendChild(btn);
  });
}

function renderStats(stats) {
  if (!stats) return;

  if (stats.profile) {
    const p = stats.profile;
    document.getElementById("profile-name").textContent = p.name || "Google Scholar 學術指標";
    document.getElementById("profile-affiliation").textContent = p.affiliation || "";
    document.getElementById("profile-link").href = sanitizeScholarUrl(p.profileUrl, p.userId);

    const avatarEl = document.getElementById("profile-avatar");
    const fallbackEl = document.getElementById("avatar-fallback");
    const safePhoto = sanitizePhotoUrl(p.photoUrl);
    if (safePhoto) {
      avatarEl.src = safePhoto;
      avatarEl.classList.remove("hidden");
      fallbackEl.classList.add("hidden");
      avatarEl.onerror = () => {
        avatarEl.classList.add("hidden");
        fallbackEl.classList.remove("hidden");
        fallbackEl.textContent = (p.name || "G").charAt(0).toUpperCase();
      };
    } else {
      avatarEl.classList.add("hidden");
      fallbackEl.classList.remove("hidden");
      fallbackEl.textContent = (p.name || "G").charAt(0).toUpperCase();
    }

    const interestsEl = document.getElementById("profile-interests");
    interestsEl.innerHTML = Array.isArray(p.interests) && p.interests.length > 0
      ? p.interests.map((tag) => `<span class="interest-tag">${escapeHtml(tag)}</span>`).join("")
      : "";
  }

  renderCoauthors(stats);
  renderTodayNewCitations(stats);

  const d = stats.diff || {};
  const td = stats.todayDiff || {};
  const currentYear = new Date().getFullYear();

  const paperStartYear = stats.firstPaperYear
    ? parseInt(stats.firstPaperYear, 10)
    : (stats.startYear ? parseInt(stats.startYear, 10) : null);
  const chartStartYear = stats.startYear
    ? parseInt(stats.startYear, 10)
    : (Array.isArray(stats.chartData) && stats.chartData.length > 0
      ? parseInt(stats.chartData[0].year, 10)
      : null);
  const titleStartYear =
    paperStartYear !== null && !Number.isNaN(paperStartYear)
      ? paperStartYear
      : chartStartYear;
  const hasStartYear = titleStartYear !== null && !Number.isNaN(titleStartYear);

  const startNoteEl = document.getElementById("papers-start-note");
  if (startNoteEl) {
    startNoteEl.textContent =
      paperStartYear && !Number.isNaN(paperStartYear) ? `(${paperStartYear}起)` : "";
  }

  document.getElementById("cit-all").textContent = formatNumber(stats.citationsAll);
  document.getElementById("cit-recent").textContent = formatNumber(stats.citationsRecent);
  document.getElementById("h-all").textContent = formatNumber(stats.hIndexAll);
  document.getElementById("h-recent").textContent = formatNumber(stats.hIndexRecent);
  document.getElementById("i10-all").textContent = formatNumber(stats.i10IndexAll);
  document.getElementById("i10-recent").textContent = formatNumber(stats.i10IndexRecent);
  document.getElementById("papers-all").textContent = formatNumber(stats.totalPapers);
  document.getElementById("papers-recent").textContent = formatNumber(stats.recentPapers);

  applyChangeHighlight("cit-all", d.citationsAll, td.citationsAll);
  applyChangeHighlight("h-all", d.hIndexAll, td.hIndexAll);
  applyChangeHighlight("i10-all", d.i10IndexAll, td.i10IndexAll);
  applyChangeHighlight("papers-all", d.totalPapers, td.totalPapers);

  document.getElementById("last-updated").textContent = stats.lastUpdated ?? "尚未更新";
  showError(stats.error ? `更新提醒：${stats.error}` : "");

  const chartContainer = document.getElementById("chart-container");
  if (Array.isArray(stats.chartData) && stats.chartData.length > 0) {
    const data = stats.chartData.map((item) => ({
      year: escapeHtml(item.year),
      count: Number(item.count) || 0,
      papers: Number(item.papers) || 0,
      diff: Number(item.diff) || 0
    }));

    const width = Math.max(760, data.length * 46);
    const height = 170;
    const padTop = 26;
    const padBottom = 22;
    const padLeft = 20;
    const padRight = 22;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxCitations = Math.max(...data.map((item) => item.count), 1);
    const maxPapers = Math.max(...data.map((item) => item.papers), 1);
    const stepX = plotW / data.length;
    const barW = Math.min(stepX * 0.56, 32);

    const gridSvg = [0.25, 0.5, 0.75, 1].map((ratio) => {
      const y = padTop + plotH - plotH * ratio;
      return `<line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="#f1f3f4" stroke-width="1" stroke-dasharray="3,3" />`;
    }).join("");

    const yearAxisSvg = data.map((item, i) => {
      const xCenter = padLeft + i * stepX + stepX / 2;
      return `<text x="${xCenter}" y="${height - 6}" text-anchor="middle" font-size="11" fill="#5f6368">${item.year}</text>`;
    }).join("");

    const barsVisualSvg = data.map((item, i) => {
      const xCenter = padLeft + i * stepX + stepX / 2;
      const barH = Math.max((item.count / maxCitations) * plotH, 4);
      const barHitH = Math.max(barH, 18);
      const y = padTop + plotH - barH;
      const yHit = padTop + plotH - barHitH;
      const fillColor = item.diff !== 0 ? "#34a853" : "#4285f4";
      const diffText = item.diff > 0 ? ` (+${item.diff})` : (item.diff < 0 ? ` (${item.diff})` : "");

      return `
        <g class="bar-col-group" data-layer="bar">
          <rect class="bar-visual" x="${xCenter - barW / 2}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="${fillColor}" opacity="0.9" />
          <rect x="${xCenter - barW / 2}" y="${yHit}" width="${barW}" height="${barHitH}" fill="transparent">
            <title>${item.year} 年：引用 ${item.count} 次${diffText}／發表 ${item.papers} 篇</title>
          </rect>
        </g>
      `;
    }).join("");

    const barLabelsSvg = data.map((item, i) => {
      const xCenter = padLeft + i * stepX + stepX / 2;
      const barH = Math.max((item.count / maxCitations) * plotH, 4);
      const y = padTop + plotH - barH;
      const isChanged = item.diff !== 0;
      const diffText = item.diff > 0 ? ` (+${item.diff})` : (item.diff < 0 ? ` (${item.diff})` : "");
      return `<text x="${xCenter}" y="${y - 6}" text-anchor="middle" font-size="10" font-weight="${isChanged ? "700" : "600"}" fill="${isChanged ? "#137333" : "#3c4043"}" stroke="#ffffff" stroke-width="2.6" paint-order="stroke">${item.count}${diffText}</text>`;
    }).join("");

    const linePoints = data.map((item, i) => {
      const x = padLeft + i * stepX + stepX / 2;
      const y = padTop + plotH - (item.papers / maxPapers) * (plotH * 0.38);
      return { x, y, p: item.papers, year: item.year };
    });

    const polylineStr = linePoints.map((pt) => `${pt.x},${pt.y}`).join(" ");
    const dotsVisualSvg = linePoints.map((pt) => `
      <g data-layer="line">
        <circle class="paper-dot-visible" cx="${pt.x}" cy="${pt.y}" r="3.8" fill="#ffffff" stroke="#202124" stroke-width="2.2" />
        <circle class="paper-dot-hit" cx="${pt.x}" cy="${pt.y}" r="10">
          <title>${pt.year} 年：發表 ${pt.p} 篇</title>
        </circle>
      </g>
    `).join("");

    const paperLabelsSvg = linePoints.map((pt) => `
      <text x="${pt.x}" y="${pt.y - 8}" text-anchor="middle" font-size="10" font-weight="700" fill="#202124" stroke="#ffffff" stroke-width="3" paint-order="stroke">${pt.p}篇</text>
    `).join("");

    const rangeTitle = hasStartYear
      ? `${escapeHtml(titleStartYear)}-${escapeHtml(currentYear)} 年度引用與發表趨勢`
      : "年度引用與發表趨勢";

    chartContainer.innerHTML = `
      <div class="chart-header-row">
        <div class="chart-title-wrap">
          <span class="chart-title">${rangeTitle}</span>
          <span class="chart-hover-hint">· 滑過折線／直方圖可切換上層數字</span>
        </div>
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-dot bar"></span>引用次數</span>
          <span class="legend-item"><span class="legend-dot line"></span>發表篇數</span>
        </div>
      </div>
      <div class="chart-scroll-wrap">
        <svg class="combo-chart-svg" style="${data.length > 16 ? `min-width: ${width}px;` : ""}" viewBox="0 0 ${width} ${height}">
          <g class="grid-layer">
            ${gridSvg}
            <line x1="${padLeft}" y1="${padTop + plotH}" x2="${width - padRight}" y2="${padTop + plotH}" stroke="#dadce0" stroke-width="1"/>
            ${yearAxisSvg}
          </g>
          <g class="bars-layer">${barsVisualSvg}</g>
          <g class="line-layer">
            <polyline class="paper-line-visible" points="${polylineStr}" />
            <polyline class="line-hit-polyline" data-layer="line" points="${polylineStr}" />
            <g class="paper-dots-group">${dotsVisualSvg}</g>
          </g>
          <g class="bar-labels-layer">${barLabelsSvg}</g>
          <g class="paper-labels-layer">${paperLabelsSvg}</g>
        </svg>
      </div>
    `;

    const scrollWrap = chartContainer.querySelector(".chart-scroll-wrap");
    if (scrollWrap) {
      const scrollToLatest = () => {
        scrollWrap.scrollLeft = scrollWrap.scrollWidth;
      };
      scrollToLatest();
      requestAnimationFrame(scrollToLatest);
    }

    const svgEl = chartContainer.querySelector(".combo-chart-svg");
    const barLabelsLayer = svgEl.querySelector(".bar-labels-layer");
    const paperLabelsLayer = svgEl.querySelector(".paper-labels-layer");

    const setHoverMode = (mode) => {
      svgEl.classList.remove("hover-line", "hover-bar");
      if (mode === "line") {
        svgEl.classList.add("hover-line");
        svgEl.appendChild(paperLabelsLayer);
      } else if (mode === "bar") {
        svgEl.classList.add("hover-bar");
        svgEl.appendChild(barLabelsLayer);
      }
    };

    const handleLeave = (e) => {
      const next = e.relatedTarget;
      const nextInteractive = next && svgEl.contains(next) && next.closest("[data-layer]");
      if (!nextInteractive) setHoverMode(null);
    };

    svgEl.querySelectorAll('[data-layer="line"]').forEach((el) => {
      el.addEventListener("mouseenter", () => setHoverMode("line"));
      el.addEventListener("mouseleave", handleLeave);
      el.addEventListener("click", () => setHoverMode("line"));
    });
    svgEl.querySelectorAll('[data-layer="bar"]').forEach((el) => {
      el.addEventListener("mouseenter", () => setHoverMode("bar"));
      el.addEventListener("mouseleave", handleLeave);
      el.addEventListener("click", () => setHoverMode("bar"));
    });
    svgEl.addEventListener("mouseleave", () => setHoverMode(null));
  }
}


/* =========================================================
 * 三欄下方：Open-Meteo 當地今日／明日天氣列
 * ========================================================= */

function getWeatherMeta(code) {
  const c = Number(code);
  if (c === 0) return { icon: "☀️", label: "晴朗" };
  if (c === 1) return { icon: "🌤️", label: "大致晴朗" };
  if (c === 2) return { icon: "⛅", label: "多雲時晴" };
  if (c === 3) return { icon: "☁️", label: "陰天" };
  if (c === 45 || c === 48) return { icon: "🌫️", label: "起霧" };
  if (c >= 51 && c <= 57) return { icon: "🌦️", label: "毛毛雨" };
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return { icon: "🌧️", label: "降雨" };
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return { icon: "❄️", label: "降雪" };
  if (c >= 95 && c <= 99) return { icon: "⛈️", label: "雷雨" };
  return { icon: "⛅", label: "多雲" };
}

function showWeatherMsg(text, isInfo = false) {
  const msgEl = document.getElementById("weather-msg");
  if (!msgEl) return;
  msgEl.textContent = text || "";
  msgEl.classList.toggle("info", Boolean(isInfo));
}

function formatWeatherDateMeta(dateStr, fallbackOffsetDays = 0) {
  const weekdays = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"];
  let dt = null;
  const m = String(dateStr || "").match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) {
    dt = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  } else {
    dt = new Date();
    dt.setDate(dt.getDate() + fallbackOffsetDays);
  }
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  const wd = weekdays[dt.getDay()];
  return `${mm}/${dd} ${wd}`;
}

function updateWeatherDayLabel(prefix, dateStr) {
  const labelEl = document.getElementById(`w-${prefix}-label`);
  if (!labelEl) return;
  const title = prefix === "today" ? "今日" : "明日";
  const offset = prefix === "today" ? 0 : 1;
  const dateMeta = formatWeatherDateMeta(dateStr, offset);
  labelEl.innerHTML = `${title} <span class="w-day-meta">(${escapeHtml(dateMeta)})</span>`;
}

function renderWeatherDay(prefix, dayObj) {
  if (!dayObj) return;
  updateWeatherDayLabel(prefix, dayObj.date);
  const meta = getWeatherMeta(dayObj.weatherCode);
  const iconEl = document.getElementById(`w-${prefix}-icon`);
  const tempEl = document.getElementById(`w-${prefix}-temp`);
  const diffEl = document.getElementById(`w-${prefix}-diff`);
  const feelsEl = document.getElementById(`w-${prefix}-feels`);
  const rainEl = document.getElementById(`w-${prefix}-rain`);

  if (iconEl) {
    iconEl.textContent = meta.icon;
    iconEl.title = meta.label;
  }
  if (tempEl) {
    tempEl.textContent = `${dayObj.tempMin}° – ${dayObj.tempMax}°C`;
  }
  if (diffEl) {
    diffEl.textContent = `溫差 ${dayObj.tempDiff}°`;
    diffEl.className = `w-chip ${dayObj.tempDiff >= 8 ? "diff-high" : "diff"}`;
  }
  if (feelsEl) {
    feelsEl.textContent = `體感 ${dayObj.appMin}°–${dayObj.appMax}°C`;
  }
  if (rainEl) {
    rainEl.textContent = `☔ ${dayObj.rainProb}%`;
    rainEl.className = `w-chip ${dayObj.rainProb >= 50 ? "rain-high" : "rain-low"}`;
  }
}

function renderWeather(weather) {
  if (!weather) return;

  const locNameEl = document.getElementById("weather-loc-name");
  const curPillEl = document.getElementById("weather-current-pill");
  const refreshBtn = document.getElementById("weather-refresh-btn");

  if (locNameEl && weather.location && weather.location.name) {
    locNameEl.textContent = weather.location.name;
  }

  if (weather.today) renderWeatherDay("today", weather.today);
  if (weather.tomorrow) renderWeatherDay("tomorrow", weather.tomorrow);

  if (curPillEl) {
    if (weather.current && weather.current.temp !== null) {
      const appPart = weather.current.apparent !== null ? `（體感 ${weather.current.apparent}°）` : "";
      curPillEl.textContent = `目前 ${weather.current.temp}°C${appPart}`;
      curPillEl.classList.remove("hidden");
    } else {
      curPillEl.classList.add("hidden");
    }
  }

  if (refreshBtn) {
    const updatedNote = weather.lastUpdated ? `最後更新：${weather.lastUpdated}` : "點擊更新天氣";
    refreshBtn.title = weather.error ? `${updatedNote}（${weather.error}）` : updatedNote;
  }

  if (weather.error) {
    showWeatherMsg(weather.error, false);
  }
}

function initWeatherUI() {
  const locBtn = document.getElementById("weather-loc-btn");
  const settingsEl = document.getElementById("weather-settings");
  const closeBtn = document.getElementById("weather-close-btn");
  const cityInput = document.getElementById("weather-city-input");
  const searchBtn = document.getElementById("weather-search-btn");
  const geoBtn = document.getElementById("weather-geo-btn");
  const resultsEl = document.getElementById("weather-search-results");
  const refreshBtn = document.getElementById("weather-refresh-btn");

  if (!locBtn || !settingsEl) return;

  updateWeatherDayLabel("today", "");
  updateWeatherDayLabel("tomorrow", "");

  const triggerRefreshWeather = () => {
    if (refreshBtn) refreshBtn.disabled = true;
    sendBgMessage(
      { action: "refreshWeather" },
      {
        onFinally: () => {
          if (refreshBtn) refreshBtn.disabled = false;
        },
        onSuccess: (res) => {
          renderWeather(res);
          if (res && !res.error) showWeatherMsg("天氣已更新。", true);
        }
      }
    );
  };

  chrome.storage.local.get(["scholarWeather"], ({ scholarWeather }) => {
    if (scholarWeather) {
      renderWeather(scholarWeather);
    }
    const staleMs = 60 * 60 * 1000;
    const isStale = !scholarWeather || !scholarWeather.today || !scholarWeather.fetchedAt || (Date.now() - scholarWeather.fetchedAt > staleMs);
    if (isStale) {
      triggerRefreshWeather();
    }
  });

  locBtn.addEventListener("click", () => {
    const isNowOpen = !settingsEl.classList.toggle("hidden");
    if (isNowOpen) {
      showWeatherMsg("");
      cityInput.focus();
    }
  });

  closeBtn.addEventListener("click", () => {
    settingsEl.classList.add("hidden");
  });

  refreshBtn.addEventListener("click", triggerRefreshWeather);

  const runCitySearch = () => {
    const q = cityInput.value.trim();
    if (!q) {
      showWeatherMsg("請輸入城市名稱（例如 台北、東京、Melbourne）。");
      cityInput.focus();
      return;
    }
    searchBtn.disabled = true;
    searchBtn.textContent = "搜尋中";
    showWeatherMsg("");
    resultsEl.innerHTML = "";
    resultsEl.classList.add("hidden");

    sendBgMessage(
      { action: "searchWeatherCity", query: q },
      {
        onFinally: () => {
          searchBtn.disabled = false;
          searchBtn.textContent = "搜尋";
        },
        onError: () => showWeatherMsg("搜尋連線失敗，請再試一次。"),
        onSuccess: (res) => {
          if (!res || res.error) {
            showWeatherMsg(res?.error || "搜尋失敗。");
            return;
          }
          const list = Array.isArray(res.results) ? res.results : [];
          if (list.length === 0) {
            showWeatherMsg("找不到相符的城市，請試試英文地名或更精簡的關鍵字。");
            return;
          }
          resultsEl.innerHTML = "";
          list.forEach((city) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "weather-city-option";
            const parts = [city.name, city.admin1, city.country].filter(Boolean);
            btn.textContent = parts.join(", ");
            btn.addEventListener("click", () => {
              showWeatherMsg(`正在載入 ${city.name} 天氣...`, true);
              sendBgMessage(
                {
                  action: "setWeatherLocation",
                  location: {
                    name: city.name,
                    latitude: city.latitude,
                    longitude: city.longitude,
                    isAuto: false
                  }
                },
                {
                  onSuccess: (wRes) => {
                    renderWeather(wRes);
                    if (wRes && !wRes.error) {
                      resultsEl.classList.add("hidden");
                      settingsEl.classList.add("hidden");
                    }
                  }
                }
              );
            });
            resultsEl.appendChild(btn);
          });
          resultsEl.classList.remove("hidden");
          showWeatherMsg("請點選上方城市完成切換。", true);
        }
      }
    );
  };

  searchBtn.addEventListener("click", runCitySearch);
  cityInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runCitySearch();
    }
  });

  geoBtn.addEventListener("click", () => {
    if (!navigator.geolocation) {
      showWeatherMsg("此瀏覽器不支援定位功能，請改用城市搜尋。");
      return;
    }
    geoBtn.disabled = true;
    geoBtn.textContent = "定位中...";
    showWeatherMsg("");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        sendBgMessage(
          {
            action: "setWeatherLocation",
            location: {
              name: "目前位置",
              latitude: lat,
              longitude: lon,
              isAuto: true
            }
          },
          {
            onFinally: () => {
              geoBtn.disabled = false;
              geoBtn.textContent = "🎯 自動定位";
            },
            onSuccess: (wRes) => {
              renderWeather(wRes);
              if (wRes && !wRes.error) {
                resultsEl.classList.add("hidden");
                settingsEl.classList.add("hidden");
              }
            }
          }
        );
      },
      (err) => {
        geoBtn.disabled = false;
        geoBtn.textContent = "🎯 自動定位";
        const msg = err && err.code === 1
          ? "未授與定位權限，可改用左側輸入城市名稱搜尋。"
          : "無法取得目前定位，請改用城市名稱搜尋。";
        showWeatherMsg(msg);
      },
      { timeout: 8000, maximumAge: 600000 }
    );
  });
}


/* =========================================================
 * 深色／淺色主題切換（保留配色設定）
 * ========================================================= */

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");

  const btn = document.getElementById("theme-toggle-btn");
  const label = document.getElementById("theme-toggle-label");
  if (btn) {
    btn.setAttribute("aria-checked", isDark ? "true" : "false");
    btn.title = isDark ? "目前已套用深色模式，點擊切換淺色" : "目前已套用淺色模式，點擊切換深色";
  }
  if (label) {
    label.textContent = isDark ? "🌙 深色" : "☀️ 淺色";
  }
}

function initThemeUI() {
  let cachedTheme = "light";
  try {
    if (localStorage.getItem("scholarTheme") === "dark") {
      cachedTheme = "dark";
    }
  } catch (_e) {}
  applyTheme(cachedTheme);

  chrome.storage.local.get(["scholarTheme"], ({ scholarTheme }) => {
    const resolved = scholarTheme === "dark" ? "dark" : (scholarTheme === "light" ? "light" : cachedTheme);
    applyTheme(resolved);
    try {
      localStorage.setItem("scholarTheme", resolved);
    } catch (_e) {}
  });

  const btn = document.getElementById("theme-toggle-btn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    chrome.storage.local.set({ scholarTheme: next });
    try {
      localStorage.setItem("scholarTheme", next);
    } catch (_e) {}
  });
}

/* =========================================================
 * 天氣列下方：今日新增引用明細區塊
 * ========================================================= */

function renderTodayNewCitations(stats) {
  const sectionEl = document.getElementById("today-citations-section");
  const badgeEl = document.getElementById("today-citations-badge");
  const listEl = document.getElementById("today-citations-list");
  if (!sectionEl || !badgeEl || !listEl) return;

  const items = Array.isArray(stats && stats.todayNewCitations) ? stats.todayNewCitations : [];
  const todayGain = Number(stats && stats.todayDiff && stats.todayDiff.citationsAll) || 0;
  const totalDelta = items.reduce((sum, it) => sum + (Number(it.delta) || 0), 0);
  const displayGain = Math.max(todayGain, totalDelta);

  if (items.length === 0 && displayGain <= 0) {
    sectionEl.classList.add("hidden");
    listEl.innerHTML = "";
    return;
  }

  badgeEl.textContent = `+${displayGain}`;
  listEl.innerHTML = "";

  if (items.length === 0) {
    const note = document.createElement("div");
    note.className = "citing-note";
    note.textContent = `今日總引用次數 +${displayGain}，Google Scholar 尚未同步更新至個別論文列，將於下次更新時自動顯示詳細引用來源。`;
    listEl.appendChild(note);
    sectionEl.classList.remove("hidden");
    return;
  }

  items.forEach((cited) => {
    const group = document.createElement("div");
    group.className = "cited-paper-group";

    const header = document.createElement("div");
    header.className = "cited-paper-header";

    const titleWrap = document.createElement("div");
    titleWrap.className = "cited-paper-title-wrap";

    const deltaTag = document.createElement("span");
    deltaTag.className = "cited-paper-tag";
    deltaTag.textContent = `今日 +${cited.delta}`;
    titleWrap.appendChild(deltaTag);

    const safePaperUrl = sanitizeHttpUrl(cited.paperUrl);
    if (safePaperUrl) {
      const a = document.createElement("a");
      a.className = "cited-paper-title";
      a.href = safePaperUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = cited.title || "未命名論文";
      titleWrap.appendChild(a);
    } else {
      const span = document.createElement("span");
      span.className = "cited-paper-title";
      span.textContent = cited.title || "未命名論文";
      titleWrap.appendChild(span);
    }
    header.appendChild(titleWrap);

    const safeCitesUrl = sanitizeHttpUrl(cited.citesUrl);
    if (safeCitesUrl) {
      const citesLink = document.createElement("a");
      citesLink.className = "cited-paper-link";
      citesLink.href = safeCitesUrl;
      citesLink.target = "_blank";
      citesLink.rel = "noopener noreferrer";
      citesLink.textContent = "在 Scholar 查看全部引用 ↗";
      header.appendChild(citesLink);
    }

    group.appendChild(header);

    const citingWrap = document.createElement("div");
    citingWrap.className = "citing-items";

    const citingList = Array.isArray(cited.citingPapers) ? cited.citingPapers : [];
    if (citingList.length > 0) {
      citingList.forEach((cp) => {
        const card = document.createElement("div");
        card.className = "citing-item";

        const safeUrl = sanitizeHttpUrl(cp.url);
        if (safeUrl) {
          const tLink = document.createElement("a");
          tLink.className = "citing-title";
          tLink.href = safeUrl;
          tLink.target = "_blank";
          tLink.rel = "noopener noreferrer";
          tLink.textContent = `引用篇名：${cp.title || "未提供"}`;
          card.appendChild(tLink);
        } else {
          const tSpan = document.createElement("div");
          tSpan.className = "citing-title no-url";
          tSpan.textContent = `引用篇名：${cp.title || "未提供"}`;
          card.appendChild(tSpan);
        }

        const metaGrid = document.createElement("div");
        metaGrid.className = "citing-meta-grid";
        metaGrid.innerHTML = [
          `<span class="citing-meta-item"><b>作者：</b>${escapeHtml(cp.authors || "未提供")}</span>`,
          `<span class="citing-meta-item"><b>單位：</b>${escapeHtml(cp.affiliation || "未公開")}</span>`,
          `<span class="citing-meta-item"><b>發表／刊登：</b>${escapeHtml(cp.venue || "未提供")}</span>`
        ].join("");
        card.appendChild(metaGrid);

        citingWrap.appendChild(card);
      });
    } else {
      const note = document.createElement("div");
      note.className = "citing-note";
      note.textContent = cited.warning || "暫未取得引用來源明細，可點擊右上角連結直接於 Google Scholar 查看。";
      citingWrap.appendChild(note);
    }

    group.appendChild(citingWrap);
    listEl.appendChild(group);
  });

  sectionEl.classList.remove("hidden");
}

document.addEventListener("DOMContentLoaded", () => {
  initThemeUI();
  initConferencesUI();
  initWeatherUI();

  const toggleCitationsBtn = document.getElementById("toggle-citations-btn");
  const citationsListEl = document.getElementById("today-citations-list");
  if (toggleCitationsBtn && citationsListEl) {
    toggleCitationsBtn.addEventListener("click", () => {
      const isHidden = citationsListEl.classList.toggle("hidden");
      toggleCitationsBtn.textContent = isHidden ? "展開 ▸" : "收合 ▾";
    });
  }

  const settingsBtn = document.getElementById("settings-btn");
  const settingsPanel = document.getElementById("settings-panel");
  const cancelSettingsBtn = document.getElementById("cancel-settings-btn");
  const saveUserBtn = document.getElementById("save-user-btn");
  const userIdInput = document.getElementById("user-id-input");
  const refreshBtn = document.getElementById("refresh-btn");
  const backHomeBtn = document.getElementById("back-home-btn");

  chrome.storage.local.get(["scholarStats", "scholarUserId"], ({ scholarStats, scholarUserId }) => {
    renderStats(scholarStats);
    if (scholarUserId) userIdInput.value = scholarUserId;
  });

  if (backHomeBtn) {
    backHomeBtn.addEventListener("click", () => {
      const homeUid = backHomeBtn.dataset.userid;
      if (homeUid) switchToScholar(homeUid, backHomeBtn);
    });
  }

  settingsBtn.addEventListener("click", () => {
    const isNowVisible = !settingsPanel.classList.toggle("hidden");
    if (isNowVisible) userIdInput.focus();
  });

  cancelSettingsBtn.addEventListener("click", () => {
    settingsPanel.classList.add("hidden");
  });

  saveUserBtn.addEventListener("click", () => {
    const val = userIdInput.value.trim();
    if (!val) return;
    saveUserBtn.disabled = true;
    saveUserBtn.textContent = "載入中...";
    sendBgMessage(
      { action: "setUser", userId: val },
      {
        retryMsg: "背景連線已重置，請再點一次「儲存並更新」。",
        onFinally: () => {
          saveUserBtn.disabled = false;
          saveUserBtn.textContent = "儲存並更新";
        },
        onSuccess: (response) => {
          renderStats(response);
          if (!response?.error) settingsPanel.classList.add("hidden");
        }
      }
    );
  });

  refreshBtn.addEventListener("click", () => {
    refreshBtn.disabled = true;
    refreshBtn.textContent = "更新中...";
    sendBgMessage(
      { action: "refresh" },
      {
        retryMsg: "背景連線已重置，請再點一次「立即更新」。",
        onFinally: () => {
          refreshBtn.disabled = false;
          refreshBtn.textContent = "立即更新";
        },
        onSuccess: (response) => renderStats(response)
      }
    );
  });
});
