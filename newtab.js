let isSwitchingScholar = false;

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

/**
 * 驗證 Google Scholar 主頁網址，僅允許 https://scholar.google.com/
 */
function sanitizeScholarUrl(url, userId) {
  if (typeof url === "string" && /^https:\/\/scholar\.google\.com\//i.test(url)) {
    return url;
  }
  const safeId = String(userId || "").replace(/[^A-Za-z0-9_-]/g, "");
  return safeId
    ? `https://scholar.google.com/citations?user=${encodeURIComponent(safeId)}&hl=zh-TW`
    : "https://scholar.google.com/";
}

/**
 * 驗證頭像網址，僅允許 HTTPS
 */
function sanitizePhotoUrl(url) {
  return typeof url === "string" && /^https:\/\//i.test(url) ? url : "";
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

/**
 * 統一封裝背景訊息通訊與錯誤處理
 */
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

  // 1. 本回合變動：亮底框與 +N 膠囊
  const rDiff = Number(roundDiff) || 0;
  if (rDiff !== 0) {
    const isUp = rDiff > 0;
    cardEl.classList.add(isUp ? "changed" : "changed-down");

    const badge = document.createElement("span");
    badge.className = `diff-badge ${isUp ? "up" : "down"}`;
    badge.textContent = isUp ? `+${rDiff}` : `${rDiff}`;
    valueEl.appendChild(badge);
  }

  // 2. 今日累計新增：整天保留「今日 +N」膠囊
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

/**
 * 切換左側主儀表板顯示的學者資料
 */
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

/**
 * 渲染右側「共同作者」清單與「返回主學者」按鈕
 */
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
    btn.title = `${co.name}${co.affiliation ? ` — ${co.affiliation}` : ""}\n點擊切換左側儀表板`;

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

  // 繪製純 SVG 雙軸組合圖（藍色直方圖：引用次數 ＋ 黑色折線圖：發表篇數）
  const chartContainer = document.getElementById("chart-container");
  if (Array.isArray(stats.chartData) && stats.chartData.length > 0) {
    // 強制數值正規化，防止異常快取資料注入 SVG
    const data = stats.chartData.map((item) => ({
      year: escapeHtml(item.year),
      count: Number(item.count) || 0,
      papers: Number(item.papers) || 0,
      diff: Number(item.diff) || 0
    }));

    const width = Math.max(780, data.length * 46);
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

    // 第 1 層：座標軸年份標籤
    const yearAxisSvg = data.map((item, i) => {
      const xCenter = padLeft + i * stepX + stepX / 2;
      return `<text x="${xCenter}" y="${height - 6}" text-anchor="middle" font-size="11" fill="#5f6368">${item.year}</text>`;
    }).join("");

    // 第 2 層：直方圖圖形與加高感應區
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

    // 第 4 層（獨立文字層）：直方圖引用次數文字
    const barLabelsSvg = data.map((item, i) => {
      const xCenter = padLeft + i * stepX + stepX / 2;
      const barH = Math.max((item.count / maxCitations) * plotH, 4);
      const y = padTop + plotH - barH;
      const isChanged = item.diff !== 0;
      const diffText = item.diff > 0 ? ` (+${item.diff})` : (item.diff < 0 ? ` (${item.diff})` : "");
      return `<text x="${xCenter}" y="${y - 6}" text-anchor="middle" font-size="10" font-weight="${isChanged ? "700" : "600"}" fill="${isChanged ? "#137333" : "#3c4043"}" stroke="#ffffff" stroke-width="2.6" paint-order="stroke">${item.count}${diffText}</text>`;
    }).join("");

    // 第 3 層：黑色折線圖與加粗隱形感應線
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

    // 第 4 層（獨立文字層）：折線圖發表篇數文字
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

    // 預設捲動至最右側，從最新年份開始顯示
    const scrollWrap = chartContainer.querySelector(".chart-scroll-wrap");
    if (scrollWrap) {
      const scrollToLatest = () => {
        scrollWrap.scrollLeft = scrollWrap.scrollWidth;
      };
      scrollToLatest();
      requestAnimationFrame(scrollToLatest);
    }

    // 綁定懸停／點擊層級切換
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

document.addEventListener("DOMContentLoaded", () => {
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
