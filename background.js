// Google Scholar 新分頁儀表板 v4.0 — 背景服務程式（資安強化與精簡重構版）
const DEFAULT_USER_ID = "vP2mWy0AAAAJ"; // 若未來公開上架，可改為 "" 並由設定面板輸入
const ALARM_NAME = "scholarRefresh";
const REFRESH_INTERVAL_MINUTES = 60;
const PAGE_SIZE = 100;
const MAX_PAGES = 10; // 安全上限：最多翻頁統計 1,000 篇論文，避免觸發限流

/**
 * 從完整 Google Scholar 網址或純字串擷取 User ID（白名單過濾）
 */
function extractUserId(input) {
  const trimmed = String(input || "").trim();
  if (!trimmed) return DEFAULT_USER_ID;
  const match = trimmed.match(/[?&]user=([^&]+)/);
  const raw = match ? match[1] : trimmed;
  return raw.replace(/[^A-Za-z0-9_-]/g, "") || DEFAULT_USER_ID;
}

/**
 * 解碼常見 HTML 實體字元（Service Worker 無 DOMParser 可用）
 */
function decodeHtmlEntities(str) {
  if (!str) return "";
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(parseInt(num, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function stripTags(html) {
  return decodeHtmlEntities(String(html || "").replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function formatDateKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatTimestamp(date = new Date()) {
  return date.toLocaleString("zh-TW", { hour12: false });
}

/**
 * 正規化學者頭像網址：僅允許 HTTPS 並略過預設空白頭像
 */
function normalizePhotoUrl(rawUrl) {
  const decoded = decodeHtmlEntities(String(rawUrl || "")).trim();
  if (!decoded || decoded.includes("avatar_scholar_")) return "";
  if (decoded.startsWith("//")) return `https:${decoded}`;
  if (decoded.startsWith("/")) return `https://scholar.google.com${decoded}`;
  return /^https:\/\//i.test(decoded) ? decoded : "";
}

/**
 * 依據 class 名稱擷取頁面上所有符合的 div 完整內部 HTML（支援巢狀標籤）
 */
function extractAllDivContentsByClass(html, className) {
  const results = [];
  const openRegex = new RegExp(
    `<div\\b[^>]*class=["'][^"']*\\b${className}\\b[^"']*["'][^>]*>`,
    "gi"
  );
  let match;

  while ((match = openRegex.exec(html)) !== null) {
    const startContent = match.index + match[0].length;
    const tagRegex = /<\/?div\b[^>]*>/gi;
    tagRegex.lastIndex = startContent;
    let depth = 1;
    let tagMatch;
    let endContent = html.length;

    while ((tagMatch = tagRegex.exec(html)) !== null) {
      if (tagMatch[0].startsWith("</")) {
        depth -= 1;
        if (depth === 0) {
          endContent = tagMatch.index;
          break;
        }
      } else if (!tagMatch[0].endsWith("/>")) {
        depth += 1;
      }
    }
    results.push(html.slice(startContent, endContent));
  }

  return results;
}

/**
 * 解析個人基本資料（姓名、單位、研究領域、頭像）
 */
function parseProfile(html, userId) {
  const nameMatch = html.match(/<div\b[^>]*id=["']gsc_prf_in["'][^>]*>([\s\S]*?)<\/div>/i);
  const affiliationMatch = html.match(/<div\b[^>]*class=["'][^"']*\bgsc_prf_il\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);

  const interests = [];
  const interestRegex = /<a\b[^>]*class=["'][^"']*\bgsc_prf_inta\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;
  let intMatch;
  while ((intMatch = interestRegex.exec(html)) !== null) {
    const tag = stripTags(intMatch[1]);
    if (tag) interests.push(tag);
  }

  let photoUrl = "";
  const imgTagMatch = html.match(/<img\b[^>]*id=["']gsc_prf_pup-img["'][^>]*>/i);
  if (imgTagMatch) {
    const srcMatch = imgTagMatch[0].match(/\b(?:src|data-src)=["']([^"']+)["']/i);
    if (srcMatch) photoUrl = normalizePhotoUrl(srcMatch[1]);
  }
  if (!photoUrl) {
    const containerMatch = html.match(/<div\b[^>]*id=["']gsc_prf_pu["'][^>]*>([\s\S]*?)<\/div>/i);
    if (containerMatch) {
      const fallbackImg = containerMatch[1].match(/<img\b[^>]*\b(?:src|data-src)=["']([^"']+)["']/i);
      if (fallbackImg) photoUrl = normalizePhotoUrl(fallbackImg[1]);
    }
  }

  return {
    userId,
    name: nameMatch ? stripTags(nameMatch[1]) : "Google Scholar 學術指標",
    affiliation: affiliationMatch ? stripTags(affiliationMatch[1]) : "",
    interests,
    photoUrl,
    profileUrl: `https://scholar.google.com/citations?user=${encodeURIComponent(userId)}&hl=zh-TW`
  };
}

/**
 * 解析右側「共同作者」清單（姓名、User ID、單位、頭像）
 */
function parseCoauthors(html, currentUserId) {
  const coauthors = [];
  const seen = new Set();

  let listHtml = "";
  const ulMatch = html.match(/<ul\b[^>]*class=["'][^"']*\bgsc_rsb_a\b[^"']*["'][^>]*>([\s\S]*?)<\/ul>/i);
  if (ulMatch) {
    listHtml = ulMatch[1];
  } else {
    const coDivMatch = html.match(/<div\b[^>]*id=["']gsc_rsb_co["'][^>]*>([\s\S]*?)<\/div>/i);
    if (coDivMatch) listHtml = coDivMatch[1];
  }
  if (!listHtml) return coauthors;

  const liRegex = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
  let lm;
  while ((lm = liRegex.exec(listHtml)) !== null) {
    const itemHtml = lm[1];
    const linkMatch = itemHtml.match(
      /<a\b[^>]*href=["']([^"']*[?&]user=([^&"']+)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/i
    );
    if (!linkMatch) continue;

    const uid = decodeHtmlEntities(linkMatch[2]).replace(/[^A-Za-z0-9_-]/g, "").trim();
    const name = stripTags(linkMatch[3]);
    if (!uid || !name || uid === currentUserId || seen.has(uid)) continue;
    seen.add(uid);

    const affMatch = itemHtml.match(
      /<span\b[^>]*class=["'][^"']*\bgsc_rsb_a_ext\b(?![^"']*\bgsc_rsb_a_ext2\b)[^"']*["'][^>]*>([\s\S]*?)<\/span>/i
    );
    const affiliation = affMatch ? stripTags(affMatch[1]) : "";

    let photoUrl = "";
    const imgMatch = itemHtml.match(/<img\b[^>]*\b(?:src|data-src)=["']([^"']+)["'][^>]*>/i);
    if (imgMatch) {
      photoUrl = normalizePhotoUrl(imgMatch[1]);
    }

    coauthors.push({ userId: uid, name, affiliation, photoUrl });
  }

  return coauthors;
}

/**
 * 解析右側統計表（總引用、h-index、i10-index 與近 5 年起始年份）
 */
function parseMetricsTable(html) {
  const tableMatch = html.match(/<table\b[^>]*id=["']gsc_rsb_st["'][^>]*>([\s\S]*?)<\/table>/i);
  if (!tableMatch) {
    throw new Error("找不到 Google Scholar 統計表格，請確認 User ID 是否正確且個人檔案設為公開。");
  }
  const tableHtml = tableMatch[1];

  let sinceYear = new Date().getFullYear() - 5;
  const headerMatches = [...tableHtml.matchAll(/<th\b[^>]*class=["'][^"']*\bgsc_rsb_sth\b[^"']*["'][^>]*>([\s\S]*?)<\/th>/gi)];
  if (headerMatches.length >= 3) {
    const yearInHeader = stripTags(headerMatches[2][1]).match(/(\d{4})/);
    if (yearInHeader) sinceYear = parseInt(yearInHeader[1], 10);
  }

  const cells = [];
  const cellRegex = /<td\b[^>]*class=["'][^"']*\bgsc_rsb_std\b[^"']*["'][^>]*>([\s\S]*?)<\/td>/gi;
  let cellMatch;
  while ((cellMatch = cellRegex.exec(tableHtml)) !== null) {
    const numStr = stripTags(cellMatch[1]).replace(/[^\d-]/g, "");
    const parsed = parseInt(numStr, 10);
    cells.push(Number.isNaN(parsed) ? 0 : parsed);
  }

  if (cells.length < 6) {
    throw new Error("統計指標欄位格式與預期不符，可能觸發驗證碼或版面變更。");
  }

  return {
    citationsAll: cells[0],
    citationsRecent: cells[1],
    hIndexAll: cells[2],
    hIndexRecent: cells[3],
    i10IndexAll: cells[4],
    i10IndexRecent: cells[5],
    sinceYear
  };
}

/**
 * 解析單一 gsc_md_hist_b 區塊內的年度與引用次數
 */
function parseSingleHistogram(histHtml) {
  if (!histHtml) return {};

  const parseCoord = (attrs, prop) => {
    const re = new RegExp(`\\b${prop}\\s*:\\s*(-?\\d+(?:\\.\\d+)?)(?:px)?\\b`, "i");
    const m = attrs.match(re);
    return m ? parseFloat(m[1]) : null;
  };

  const rawYears = [];
  const yearRegex = /<span\b([^>]*class=["'][^"']*\bgsc_g_t\b[^"']*["'][^>]*)>\s*(\d{4})\s*<\/span>/gi;
  let ym;
  while ((ym = yearRegex.exec(histHtml)) !== null) {
    rawYears.push({
      year: parseInt(ym[2], 10),
      right: parseCoord(ym[1], "right"),
      left: parseCoord(ym[1], "left")
    });
  }

  const rawBars = [];
  const barRegex = /<a\b([^>]*class=["'][^"']*\bgsc_g_a\b[^"']*["'][^>]*)>[\s\S]*?<span\b[^>]*class=["'][^"']*\bgsc_g_al\b[^"']*["'][^>]*>\s*([\d,\s]+)\s*<\/span>[\s\S]*?<\/a>/gi;
  let bm;
  while ((bm = barRegex.exec(histHtml)) !== null) {
    const count = parseInt(bm[2].replace(/[^\d]/g, ""), 10) || 0;
    rawBars.push({
      count,
      right: parseCoord(bm[1], "right"),
      left: parseCoord(bm[1], "left")
    });
  }

  const map = {};
  rawYears.forEach((y) => {
    map[y.year] = 0;
  });

  if (rawYears.length === 0 || rawBars.length === 0) return map;

  const useRight =
    rawYears.every((y) => y.right !== null) && rawBars.every((b) => b.right !== null);
  const useLeft =
    !useRight &&
    rawYears.every((y) => y.left !== null) &&
    rawBars.every((b) => b.left !== null);

  if (useRight || useLeft) {
    const axis = useRight ? "right" : "left";
    const sortedYears = [...rawYears].sort((a, b) => a.year - b.year);
    const first = sortedYears[0];
    const last = sortedYears[sortedYears.length - 1];
    const yearSpan = last.year - first.year;
    const coordSpan = last[axis] - first[axis];
    const pxPerYear = yearSpan > 0 && coordSpan !== 0 ? Math.abs(coordSpan / yearSpan) : 0;
    const slope = yearSpan > 0 && coordSpan !== 0 ? yearSpan / coordSpan : 0;
    const maxNearestDist = pxPerYear > 0 ? pxPerYear * 0.6 : Infinity;
    const maxValidYear = new Date().getFullYear() + 1;

    rawBars.forEach((bar) => {
      let bestYear = null;
      let bestDist = Infinity;
      for (const y of sortedYears) {
        const dist = Math.abs(bar[axis] - y[axis]);
        if (dist < bestDist) {
          bestDist = dist;
          bestYear = y.year;
        }
      }

      if (bestYear !== null && bestDist <= maxNearestDist) {
        map[bestYear] = bar.count;
      } else if (slope !== 0) {
        const estYear = Math.round(first.year + (bar[axis] - first[axis]) * slope);
        if (estYear >= 1900 && estYear <= maxValidYear) {
          map[estYear] = bar.count;
        }
      }
    });
  } else if (rawBars.length === rawYears.length) {
    rawYears.forEach((y, idx) => {
      map[y.year] = rawBars[idx].count;
    });
  } else {
    const offset = Math.max(0, rawYears.length - rawBars.length);
    rawBars.forEach((b, idx) => {
      const target = rawYears[offset + idx];
      if (target) map[target.year] = b.count;
    });
  }

  return map;
}

/**
 * 解析頁面上所有年度引用直方圖，並回傳最完整的年份對應表
 */
function parseChartCounts(html) {
  const blocks = extractAllDivContentsByClass(html, "gsc_md_hist_b");
  if (blocks.length === 0) return {};

  const parsedMaps = blocks
    .map((block) => parseSingleHistogram(block))
    .sort((a, b) => Object.keys(b).length - Object.keys(a).length);

  const merged = {};
  for (let i = parsedMaps.length - 1; i >= 0; i--) {
    Object.entries(parsedMaps[i]).forEach(([yr, cnt]) => {
      if (merged[yr] === undefined || cnt > 0) {
        merged[yr] = cnt;
      }
    });
  }
  return merged;
}

/**
 * 解析單頁論文清單中的發表年份與總列數，並檢查是否還有下一頁
 */
function parsePapersPage(html) {
  const years = [];
  let rowCount = 0;
  const rowRegex = /<tr\b[^>]*class=["'][^"']*\bgsc_a_tr\b[^"']*["'][^>]*>([\s\S]*?)<\/tr>/gi;
  let rm;
  while ((rm = rowRegex.exec(html)) !== null) {
    rowCount += 1;
    const rowHtml = rm[1];
    const yearCellMatch = rowHtml.match(/<td\b[^>]*class=["'][^"']*\bgsc_a_y\b[^"']*["'][^>]*>([\s\S]*?)<\/td>/i);
    if (yearCellMatch) {
      const yMatch = stripTags(yearCellMatch[1]).match(/\b(19|20)\d{2}\b/);
      if (yMatch) {
        years.push(parseInt(yMatch[0], 10));
      }
    }
  }

  const moreBtnMatch = html.match(/<button\b[^>]*id=["']gsc_bpf_more["'][^>]*>/i);
  const moreEnabled = Boolean(moreBtnMatch) && !/\bdisabled\b/i.test(moreBtnMatch[0]);

  return {
    years,
    rowCount,
    hasMore: moreEnabled && rowCount >= PAGE_SIZE
  };
}

function detectCaptcha(html) {
  return /gs_captcha_ccl|g-recaptcha|unusual traffic/i.test(html);
}

/**
 * 抓取並更新指定學者的完整 Google Scholar 指標、圖表與共同作者資料
 */
async function fetchAndStoreStats(rawUserId, options = {}) {
  const userId = extractUserId(rawUserId);
  const { resetBaseline = false, updateHomeUser = false } = options;

  const stored = await chrome.storage.local.get([
    "scholarStats",
    "scholarDailyBaseline",
    "scholarUserId",
    "scholarHomeProfile"
  ]);
  const homeUserId = updateHomeUser ? userId : (stored.scholarUserId || userId);
  const prevStats =
    stored.scholarStats &&
    stored.scholarStats.profile &&
    stored.scholarStats.profile.userId === userId
      ? stored.scholarStats
      : null;

  try {
    const baseUrl = `https://scholar.google.com/citations?user=${encodeURIComponent(userId)}&hl=zh-TW`;
    const firstResp = await fetch(`${baseUrl}&cstart=0&pagesize=${PAGE_SIZE}`, {
      credentials: "omit",
      cache: "no-store"
    });

    if (firstResp.status === 429) {
      throw new Error("請求過於頻繁（HTTP 429），請稍後再試。");
    }
    if (!firstResp.ok) {
      throw new Error(`連線失敗（HTTP ${firstResp.status}）。`);
    }

    const firstHtml = await firstResp.text();
    if (detectCaptcha(firstHtml)) {
      throw new Error("觸發 Google 驗證碼，請先點擊「開啟主頁」完成驗證後再試。");
    }

    const profile = parseProfile(firstHtml, userId);
    const metrics = parseMetricsTable(firstHtml);
    const coauthors = parseCoauthors(firstHtml, userId);
    const citationsByYear = parseChartCounts(firstHtml);

    // 依序翻頁統計各年份論文數與總篇數（最多 MAX_PAGES 頁）
    const papersByYear = {};
    let totalPapers = 0;
    const addPaperPage = (parsed) => {
      totalPapers += parsed.rowCount;
      parsed.years.forEach((yr) => {
        papersByYear[yr] = (papersByYear[yr] || 0) + 1;
      });
    };

    const page0 = parsePapersPage(firstHtml);
    addPaperPage(page0);

    let hasMore = page0.hasMore;
    for (let page = 1; hasMore && page < MAX_PAGES; page++) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const cstart = page * PAGE_SIZE;
      const pageResp = await fetch(`${baseUrl}&cstart=${cstart}&pagesize=${PAGE_SIZE}`, {
        credentials: "omit",
        cache: "no-store"
      });
      if (!pageResp.ok) break;
      const pageHtml = await pageResp.text();
      if (detectCaptcha(pageHtml)) break;

      const parsedPage = parsePapersPage(pageHtml);
      addPaperPage(parsedPage);
      hasMore = parsedPage.hasMore;
    }

    // 若論文起始年早於側欄小圖表，或側欄小圖表已滿 8 年，額外抓取完整歷史年度引用視窗
    const paperYears = Object.keys(papersByYear)
      .map((y) => parseInt(y, 10))
      .filter((y) => !Number.isNaN(y));
    const sidebarYears = Object.keys(citationsByYear)
      .map((y) => parseInt(y, 10))
      .filter((y) => !Number.isNaN(y));
    const minSidebarYear = sidebarYears.length > 0 ? Math.min(...sidebarYears) : Infinity;
    const minPaperYear = paperYears.length > 0 ? Math.min(...paperYears) : Infinity;

    const needFullHistogram =
      sidebarYears.length === 0 ||
      sidebarYears.length >= 8 ||
      minPaperYear < minSidebarYear;

    if (needFullHistogram) {
      try {
        await new Promise((resolve) => setTimeout(resolve, 200));
        const histResp = await fetch(`${baseUrl}&view_op=citations_histogram`, {
          credentials: "omit",
          cache: "no-store"
        });
        if (histResp.ok) {
          const histHtml = await histResp.text();
          if (!detectCaptcha(histHtml)) {
            const fullCounts = parseChartCounts(histHtml);
            Object.entries(fullCounts).forEach(([yr, cnt]) => {
              if (citationsByYear[yr] === undefined || cnt > 0) {
                citationsByYear[yr] = cnt;
              }
            });
          }
        }
      } catch (_histErr) {
        // 完整年度視窗抓取失敗時靜默保留側欄資料
      }
    }

    const nonZeroChartYears = Object.entries(citationsByYear)
      .filter(([, cnt]) => cnt > 0)
      .map(([y]) => parseInt(y, 10))
      .filter((y) => !Number.isNaN(y));
    const chartYears = Object.keys(citationsByYear)
      .map((y) => parseInt(y, 10))
      .filter((y) => !Number.isNaN(y));

    const currentYear = new Date().getFullYear();
    const meaningfulYears = [...paperYears, ...nonZeroChartYears];
    const allYears = [...paperYears, ...chartYears];

    const startYear =
      meaningfulYears.length > 0
        ? Math.min(...meaningfulYears)
        : (allYears.length > 0 ? Math.min(...allYears) : currentYear - 5);
    const firstPaperYear = paperYears.length > 0 ? Math.min(...paperYears) : startYear;
    const endYear = Math.max(currentYear, ...(allYears.length > 0 ? allYears : [currentYear]));

    let recentPapers = 0;
    Object.entries(papersByYear).forEach(([yrStr, count]) => {
      const yr = parseInt(yrStr, 10);
      if (yr >= metrics.sinceYear) recentPapers += count;
    });

    const prevChartMap = {};
    if (prevStats && Array.isArray(prevStats.chartData)) {
      prevStats.chartData.forEach((item) => {
        prevChartMap[String(item.year)] = item.count;
      });
    }

    const roundDiff = prevStats
      ? {
          citationsAll: metrics.citationsAll - (prevStats.citationsAll ?? metrics.citationsAll),
          hIndexAll: metrics.hIndexAll - (prevStats.hIndexAll ?? metrics.hIndexAll),
          i10IndexAll: metrics.i10IndexAll - (prevStats.i10IndexAll ?? metrics.i10IndexAll),
          totalPapers: totalPapers - (prevStats.totalPapers ?? totalPapers)
        }
      : {
          citationsAll: 0,
          hIndexAll: 0,
          i10IndexAll: 0,
          totalPapers: 0
        };

    const todayKey = formatDateKey();
    let baseline = stored.scholarDailyBaseline;
    if (!baseline || baseline.date !== todayKey || baseline.userId !== userId || resetBaseline) {
      const baselineChartCounts = {};
      for (let yr = startYear; yr <= endYear; yr++) {
        baselineChartCounts[String(yr)] = citationsByYear[yr] || 0;
      }
      baseline = {
        date: todayKey,
        userId,
        citationsAll: metrics.citationsAll,
        hIndexAll: metrics.hIndexAll,
        i10IndexAll: metrics.i10IndexAll,
        totalPapers,
        chartCounts: baselineChartCounts
      };
    }

    const todayDiff = {
      citationsAll: metrics.citationsAll - baseline.citationsAll,
      hIndexAll: metrics.hIndexAll - baseline.hIndexAll,
      i10IndexAll: metrics.i10IndexAll - baseline.i10IndexAll,
      totalPapers: totalPapers - baseline.totalPapers
    };

    const chartData = [];
    for (let yr = startYear; yr <= endYear; yr++) {
      const yrStr = String(yr);
      const count = citationsByYear[yr] || 0;
      const baseCount =
        baseline.chartCounts && baseline.chartCounts[yrStr] !== undefined
          ? baseline.chartCounts[yrStr]
          : (prevChartMap[yrStr] !== undefined ? prevChartMap[yrStr] : count);
      chartData.push({
        year: yrStr,
        count,
        papers: papersByYear[yr] || 0,
        diff: count - baseCount
      });
    }

    // 維護主學者資訊，供切換共同作者時一鍵返回
    let homeProfile = stored.scholarHomeProfile || null;
    if (userId === homeUserId || updateHomeUser || !homeProfile) {
      homeProfile = {
        userId: profile.userId,
        name: profile.name,
        photoUrl: profile.photoUrl
      };
    }

    const stats = {
      profile,
      coauthors,
      homeProfile,
      citationsAll: metrics.citationsAll,
      citationsRecent: metrics.citationsRecent,
      hIndexAll: metrics.hIndexAll,
      hIndexRecent: metrics.hIndexRecent,
      i10IndexAll: metrics.i10IndexAll,
      i10IndexRecent: metrics.i10IndexRecent,
      totalPapers,
      recentPapers,
      startYear,
      firstPaperYear,
      sinceYear: metrics.sinceYear,
      chartData,
      diff: roundDiff,
      todayDiff,
      lastUpdated: formatTimestamp(),
      error: null
    };

    const toStore = {
      scholarActiveUserId: userId,
      scholarStats: stats,
      scholarDailyBaseline: baseline,
      scholarHomeProfile: homeProfile
    };
    if (updateHomeUser || !stored.scholarUserId) {
      toStore.scholarUserId = userId;
    }

    await chrome.storage.local.set(toStore);
    updateActionBadge(stats);
    return stats;
  } catch (err) {
    const errorMsg = err && err.message ? err.message : "背景抓取失敗，請稍後再試。";
    const fallbackStats = prevStats
      ? { ...prevStats, error: errorMsg, lastUpdated: formatTimestamp() }
      : {
          profile: {
            userId,
            name: "Google Scholar 學術指標",
            affiliation: "",
            interests: [],
            photoUrl: "",
            profileUrl: `https://scholar.google.com/citations?user=${encodeURIComponent(userId)}&hl=zh-TW`
          },
          coauthors: [],
          homeProfile: stored.scholarHomeProfile || null,
          error: errorMsg,
          lastUpdated: formatTimestamp()
        };

    const toStore = {
      scholarActiveUserId: userId,
      scholarStats: fallbackStats
    };
    if (updateHomeUser || !stored.scholarUserId) {
      toStore.scholarUserId = userId;
    }

    await chrome.storage.local.set(toStore);
    updateActionBadge(fallbackStats);
    return fallbackStats;
  }
}

function updateActionBadge(stats) {
  if (!chrome.action) return;
  if (stats && stats.error) {
    chrome.action.setBadgeText({ text: "!" });
    chrome.action.setBadgeBackgroundColor({ color: "#D93025" });
    chrome.action.setTitle({ title: `Google Scholar 更新異常：${stats.error}` });
    return;
  }

  const cit = stats && typeof stats.citationsAll === "number" ? stats.citationsAll : null;
  if (cit === null) {
    chrome.action.setBadgeText({ text: "" });
    return;
  }

  const badgeText = cit >= 10000 ? `${Math.floor(cit / 1000)}k` : String(cit);
  const hasTodayGain = Boolean(stats.todayDiff && stats.todayDiff.citationsAll > 0);
  chrome.action.setBadgeText({ text: badgeText });
  chrome.action.setBadgeBackgroundColor({ color: hasTodayGain ? "#1E8E3E" : "#1A73E8" });

  const todaySuffix = hasTodayGain ? ` (今日 +${stats.todayDiff.citationsAll})` : "";
  chrome.action.setTitle({
    title: `總引用: ${cit}${todaySuffix} | h-index: ${stats.hIndexAll ?? "-"} | 總篇數: ${stats.totalPapers ?? "-"}`
  });
}

async function ensureAlarm() {
  const existing = await chrome.alarms.get(ALARM_NAME);
  if (!existing) {
    chrome.alarms.create(ALARM_NAME, { periodInMinutes: REFRESH_INTERVAL_MINUTES });
  }
}

async function refreshCurrentUser() {
  const { scholarActiveUserId, scholarUserId } = await chrome.storage.local.get([
    "scholarActiveUserId",
    "scholarUserId"
  ]);
  return fetchAndStoreStats(scholarActiveUserId || scholarUserId || DEFAULT_USER_ID);
}

chrome.runtime.onInstalled.addListener(async () => {
  await ensureAlarm();
  await refreshCurrentUser();
});

chrome.runtime.onStartup.addListener(async () => {
  await ensureAlarm();
  await refreshCurrentUser();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM_NAME) return;
  await refreshCurrentUser();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || !message.action) return false;

  if (message.action === "refresh") {
    refreshCurrentUser().then(sendResponse);
    return true;
  }

  if (message.action === "setUser" || message.action === "switchUser") {
    const nextUserId = extractUserId(message.userId);
    fetchAndStoreStats(nextUserId, {
      resetBaseline: true,
      updateHomeUser: message.action === "setUser"
    }).then(sendResponse);
    return true;
  }

  return false;
});
