// Google Scholar 新分頁儀表板 beta v1.3 — 背景服務程式（含研討會多 Program 自動解析）
const DEFAULT_USER_ID = "vP2mWy0AAAAJ";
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
 * 正規化 Google Scholar 站內連結
 */
function normalizeScholarLink(rawHref) {
  const decoded = decodeHtmlEntities(String(rawHref || "")).trim();
  if (!decoded) return "";
  if (decoded.startsWith("//")) return `https:${decoded}`;
  if (decoded.startsWith("/")) return `https://scholar.google.com${decoded}`;
  return /^https?:\/\//i.test(decoded) ? decoded : "";
}

/**
 * 解析單頁論文清單中的發表年份、每篇論文引用數與引用連結，並檢查是否還有下一頁
 */
function parsePapersPage(html) {
  const years = [];
  const papers = [];
  let rowCount = 0;
  const rowRegex = /<tr\b[^>]*class=["'][^"']*\bgsc_a_tr\b[^"']*["'][^>]*>([\s\S]*?)<\/tr>/gi;
  let rm;
  while ((rm = rowRegex.exec(html)) !== null) {
    rowCount += 1;
    const rowHtml = rm[1];

    let year = null;
    const yearCellMatch = rowHtml.match(/<td\b[^>]*class=["'][^"']*\bgsc_a_y\b[^"']*["'][^>]*>([\s\S]*?)<\/td>/i);
    if (yearCellMatch) {
      const yMatch = stripTags(yearCellMatch[1]).match(/\b(19|20)\d{2}\b/);
      if (yMatch) {
        year = parseInt(yMatch[0], 10);
        years.push(year);
      }
    }

    let title = "";
    let paperUrl = "";
    let key = "";
    const titleMatch = rowHtml.match(/<a\b[^>]*class=["'][^"']*\bgsc_a_at\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
    if (titleMatch) {
      title = stripTags(titleMatch[1]);
      const hrefMatch = titleMatch[0].match(/\bhref=["']([^"']+)["']/i);
      if (hrefMatch) {
        paperUrl = normalizeScholarLink(hrefMatch[1]);
        const viewIdMatch = paperUrl.match(/[?&]citation_for_view=([^&]+)/i);
        if (viewIdMatch) {
          key = decodeURIComponent(viewIdMatch[1]);
        }
      }
    }
    if (!key && title) {
      key = `${title.toLowerCase().slice(0, 80)}|${year || ""}`;
    }

    let citations = 0;
    let citesUrl = "";
    const citeMatch = rowHtml.match(/<a\b[^>]*class=["'][^"']*\bgsc_a_ac\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
    if (citeMatch) {
      const numStr = stripTags(citeMatch[1]).replace(/[^\d]/g, "");
      citations = parseInt(numStr, 10) || 0;
      const hrefMatch = citeMatch[0].match(/\bhref=["']([^"']+)["']/i);
      if (hrefMatch) {
        citesUrl = normalizeScholarLink(hrefMatch[1]);
      }
    }

    if (key && title) {
      papers.push({ key, title, paperUrl, year, citations, citesUrl });
    }
  }

  const moreBtnMatch = html.match(/<button\b[^>]*id=["']gsc_bpf_more["'][^>]*>/i);
  const moreEnabled = Boolean(moreBtnMatch) && !/\bdisabled\b/i.test(moreBtnMatch[0]);

  return {
    years,
    papers,
    rowCount,
    hasMore: moreEnabled && rowCount >= PAGE_SIZE
  };
}

/**
 * 將 Google Scholar 引用清單網址加上依日期排序（最新優先）參數
 */
function buildNewestCitesUrl(citesUrl) {
  if (!citesUrl) return "";
  try {
    const u = new URL(citesUrl);
    u.searchParams.set("scisbd", "1");
    u.searchParams.set("hl", "zh-TW");
    return u.href;
  } catch (_e) {
    return citesUrl;
  }
}

/**
 * 解析 Google Scholar「被引用」頁面上的最新引用論文清單
 */
function parseCitingResultsHtml(html, maxItems = 3) {
  const results = [];
  const blocks = extractAllDivContentsByClass(html, "gs_ri");

  for (let i = 0; i < blocks.length && results.length < maxItems; i++) {
    const block = blocks[i];

    let title = "";
    let url = "";
    const rtMatch = block.match(/<h3\b[^>]*class=["'][^"']*\bgs_rt\b[^"']*["'][^>]*>([\s\S]*?)<\/h3>/i);
    if (rtMatch) {
      const rtInner = rtMatch[1].replace(/<span\b[^>]*class=["'][^"']*\bgs_ct[uc]?\b[^"']*["'][^>]*>[\s\S]*?<\/span>/gi, " ");
      const linkMatch = rtInner.match(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
      if (linkMatch) {
        url = normalizeScholarLink(linkMatch[1]);
        title = stripTags(linkMatch[2]);
      } else {
        title = stripTags(rtInner);
      }
    }
    if (!title) continue;

    let authors = "";
    let venue = "";
    let firstAuthorUserId = "";
    const gsaMatch = block.match(/<div\b[^>]*class=["'][^"']*\bgs_a\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    if (gsaMatch) {
      const gsaHtml = gsaMatch[1];
      const authorLinkMatch = gsaHtml.match(/<a\b[^>]*href=["'][^"']*[?&]user=([^&"']+)[^"']*["'][^>]*>/i);
      if (authorLinkMatch) {
        firstAuthorUserId = decodeHtmlEntities(authorLinkMatch[1]).replace(/[^A-Za-z0-9_-]/g, "");
      }

      const gsaText = stripTags(gsaHtml);
      const parts = gsaText.split(/\s+[-–—]\s+/).map((s) => s.trim()).filter(Boolean);
      authors = parts[0] || "";
      if (parts.length >= 3) {
        venue = `${parts[1]} (${parts[2]})`;
      } else if (parts.length === 2) {
        venue = parts[1];
      }
    }

    results.push({
      title,
      url,
      authors: authors || "未提供",
      affiliation: "",
      venue: venue || "未提供",
      firstAuthorUserId
    });
  }

  return results;
}

/**
 * 查詢並快取今日新增引用論文的詳細引用者資訊（嚴格節流避免觸發驗證碼）
 */
async function resolveTodayNewCitations(newlyCitedPapers, todayKey, userId, storedData) {
  const MAX_PAPERS_TO_FETCH = 3;
  const MAX_CITING_PER_PAPER = 3;
  const MAX_AUTHOR_LOOKUPS = 3;

  const citationCache = (storedData.scholarCitationCache && storedData.scholarCitationCache.date === todayKey)
    ? { ...storedData.scholarCitationCache }
    : { date: todayKey, entries: {} };
  const authorAffCache = { ...(storedData.scholarAuthorAffCache || {}) };

  let authorLookupsUsed = 0;
  let rateLimited = false;
  const resolved = [];

  for (let i = 0; i < newlyCitedPapers.length; i++) {
    const p = newlyCitedPapers[i];
    const newestCitesUrl = buildNewestCitesUrl(p.citesUrl);
    const cacheKey = `${userId}|${p.key}|${p.citations}`;

    if (citationCache.entries[cacheKey]) {
      resolved.push({
        key: p.key,
        title: p.title,
        paperUrl: p.paperUrl,
        year: p.year,
        totalCitations: p.citations,
        delta: p.delta,
        citesUrl: newestCitesUrl,
        citingPapers: citationCache.entries[cacheKey].citingPapers || [],
        warning: citationCache.entries[cacheKey].warning || ""
      });
      continue;
    }

    if (i >= MAX_PAPERS_TO_FETCH || !newestCitesUrl || rateLimited) {
      resolved.push({
        key: p.key,
        title: p.title,
        paperUrl: p.paperUrl,
        year: p.year,
        totalCitations: p.citations,
        delta: p.delta,
        citesUrl: newestCitesUrl,
        citingPapers: [],
        warning: rateLimited
          ? "已暫停自動抓取引用來源以避免觸發驗證碼，可點右側連結前往查看。"
          : ""
      });
      continue;
    }

    let citingPapers = [];
    let warning = "";

    try {
      await new Promise((r) => setTimeout(r, 350));
      const resp = await fetchWithTimeout(newestCitesUrl, WEATHER_TIMEOUT_MS);
      if (resp.status === 429) {
        rateLimited = true;
        warning = "Google Scholar 暫時限流（HTTP 429），可點擊右側連結直接查看引用來源。";
      } else if (!resp.ok) {
        warning = `無法讀取引用頁面（HTTP ${resp.status}）。`;
      } else {
        const html = await resp.text();
        if (detectCaptcha(html)) {
          rateLimited = true;
          warning = "觸發 Google 驗證碼，請點擊右側連結直接於 Google Scholar 查看。";
        } else {
          const wantCount = Math.min(Math.max(p.delta, 1), MAX_CITING_PER_PAPER);
          citingPapers = parseCitingResultsHtml(html, wantCount);

          for (const cp of citingPapers) {
            const uid = cp.firstAuthorUserId;
            if (!uid) continue;
            if (authorAffCache[uid] !== undefined) {
              cp.affiliation = authorAffCache[uid];
              continue;
            }
            if (authorLookupsUsed >= MAX_AUTHOR_LOOKUPS || rateLimited) continue;
            authorLookupsUsed += 1;
            try {
              await new Promise((r) => setTimeout(r, 350));
              const profResp = await fetchWithTimeout(
                `https://scholar.google.com/citations?user=${encodeURIComponent(uid)}&hl=zh-TW`,
                WEATHER_TIMEOUT_MS
              );
              if (profResp.status === 429) {
                rateLimited = true;
                break;
              }
              if (profResp.ok) {
                const profHtml = await profResp.text();
                if (detectCaptcha(profHtml)) {
                  rateLimited = true;
                  break;
                }
                const affMatch = profHtml.match(/<div\b[^>]*class=["'][^"']*\bgsc_prf_il\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
                const aff = affMatch ? stripTags(affMatch[1]) : "";
                authorAffCache[uid] = aff;
                cp.affiliation = aff;
              }
            } catch (_affErr) {
              // 忽略單一作者單位抓取異常
            }
          }
        }
      }
    } catch (_err) {
      warning = "讀取引用來源逾時，可點擊右側連結直接查看。";
    }

    const cleanCiting = citingPapers.map(({ title, url, authors, affiliation, venue }) => ({
      title,
      url,
      authors,
      affiliation,
      venue
    }));

    if (!warning) {
      citationCache.entries[cacheKey] = { citingPapers: cleanCiting, warning: "" };
    }

    resolved.push({
      key: p.key,
      title: p.title,
      paperUrl: p.paperUrl,
      year: p.year,
      totalCitations: p.citations,
      delta: p.delta,
      citesUrl: newestCitesUrl,
      citingPapers: cleanCiting,
      warning
    });
  }

  const affKeys = Object.keys(authorAffCache);
  if (affKeys.length > 200) {
    affKeys.slice(0, affKeys.length - 200).forEach((k) => delete authorAffCache[k]);
  }

  return {
    todayNewCitations: resolved,
    citationCache,
    authorAffCache
  };
}

function detectCaptcha(html) {
  return /gs_captcha_ccl|g-recaptcha|unusual traffic/i.test(html);
}

/**
 * 從研討會網址自動抓取標題與多個 Program 截稿／重要日期
 */
async function fetchConferenceMeta(rawUrl) {
  let urlObj;
  try {
    urlObj = new URL(String(rawUrl || "").trim());
    if (urlObj.protocol !== "https:" && urlObj.protocol !== "http:") {
      throw new Error("僅支援 http:// 或 https:// 網址。");
    }
  } catch (_e) {
    return { error: "網址格式不正確，請確認是否包含 https://。" };
  }

  try {
    const resp = await fetch(urlObj.href, {
      credentials: "omit",
      cache: "no-store"
    });
    if (!resp.ok) {
      return { error: `無法讀取網頁（HTTP ${resp.status}），請手動填寫。` };
    }
    const html = await resp.text();

    let rawTitle = "";
    const ogMatch = html.match(/<meta\b[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["'][^>]*>/i)
      || html.match(/<meta\b[^>]*content=["']([^"']+)["'][^>]*property=["']og:title["'][^>]*>/i);
    if (ogMatch) rawTitle = decodeHtmlEntities(ogMatch[1]).trim();
    if (!rawTitle) {
      const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
      if (titleMatch) rawTitle = stripTags(titleMatch[1]);
    }
    if (!rawTitle) {
      const h1Match = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
      if (h1Match) rawTitle = stripTags(h1Match[1]);
    }
    const cleanName = rawTitle
      .replace(/\s*[|\-–—:]\s*(Home|Home Page|Welcome|Important Dates|Call for Papers).*$/i, "")
      .replace(/^Welcome to\s+/i, "")
      .trim()
      .slice(0, 60);

    const cleanText = stripTags(
      html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    );

    const monthMap = {
      jan: 1, january: 1,
      feb: 2, february: 2,
      mar: 3, march: 3,
      apr: 4, april: 4,
      may: 5,
      jun: 6, june: 6,
      jul: 7, july: 7,
      aug: 8, august: 8,
      sep: 9, sept: 9, september: 9,
      oct: 10, october: 10,
      nov: 11, november: 11,
      dec: 12, december: 12
    };

    const classifyProgram = (ctx) => {
      if (/abstract\s*(submission)?/i.test(ctx)) return { label: "Abstract", priority: 100 };
      if (/(technical|full|journal|conference)\s*paper/i.test(ctx)) return { label: "Full Papers", priority: 95 };
      if (/(late[\s-]breaking|lbw)/i.test(ctx)) return { label: "LBW", priority: 85 };
      if (/emerging\s*technolog/i.test(ctx)) return { label: "Emerging Tech", priority: 85 };
      if (/(poster|demo|interactivity)/i.test(ctx)) return { label: "Posters & Demos", priority: 80 };
      if (/workshop/i.test(ctx)) return { label: "Workshops", priority: 75 };
      if (/tutorial/i.test(ctx)) return { label: "Tutorials", priority: 70 };
      if (/doctoral\s*consortium/i.test(ctx)) return { label: "Doctoral Consortium", priority: 70 };
      if (/camera[\s-]ready/i.test(ctx)) return { label: "Camera-Ready", priority: 60 };
      if (/(submission|deadline|due|截稿)/i.test(ctx)) return { label: "Submission", priority: 55 };
      if (/(conference|symposium|held|takes place)/i.test(ctx)) return { label: "Conference", priority: 40 };
      return null;
    };

    const foundByKey = new Map();
    const addCandidate = (year, month, day, index) => {
      if (year < 2025 || year > 2035 || month < 1 || month > 12 || day < 1 || day > 31) return;
      const d = new Date(year, month - 1, day);
      if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return;

      const ctx = cleanText.slice(Math.max(0, index - 85), Math.min(cleanText.length, index + 65));
      const prog = classifyProgram(ctx);
      if (!prog) return;

      const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const key = `${prog.label}|${iso}`;
      if (!foundByKey.has(key)) {
        foundByKey.set(key, { label: prog.label, deadline: iso, ms: d.getTime(), priority: prog.priority });
      }
    };

    const patA = /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d{2})\b/gi;
    let m;
    while ((m = patA.exec(cleanText)) !== null) {
      const mo = monthMap[m[1].toLowerCase().replace(".", "")];
      if (mo) addCandidate(parseInt(m[3], 10), mo, parseInt(m[2], 10), m.index);
    }

    const patB = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?,?\s+(20\d{2})\b/gi;
    while ((m = patB.exec(cleanText)) !== null) {
      const mo = monthMap[m[2].toLowerCase().replace(".", "")];
      if (mo) addCandidate(parseInt(m[3], 10), mo, parseInt(m[1], 10), m.index);
    }

    const patC = /\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/g;
    while ((m = patC.exec(cleanText)) !== null) {
      addCandidate(parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10), m.index);
    }

    const byLabel = new Map();
    const todayMs = new Date().setHours(0, 0, 0, 0);
    [...foundByKey.values()]
      .sort((a, b) => a.ms - b.ms)
      .forEach((item) => {
        const existing = byLabel.get(item.label);
        if (!existing) {
          byLabel.set(item.label, item);
        } else if (existing.ms < todayMs && item.ms >= todayMs) {
          byLabel.set(item.label, item);
        }
      });

    const programs = [...byLabel.values()]
      .sort((a, b) => a.ms - b.ms)
      .slice(0, 8)
      .map(({ label, deadline }) => ({ label, deadline }));

    return {
      name: cleanName || urlObj.hostname,
      programs,
      warning: programs.length > 0 ? "" : "已抓到網站名稱，但未偵測到明確 Program 日期，請手動新增。"
    };
  } catch (err) {
    return {
      error: `抓取網址失敗（${err && err.message ? err.message : "網路異常"}），請手動輸入。`
    };
  }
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
    "scholarHomeProfile",
    "scholarCitationCache",
    "scholarAuthorAffCache"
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

    const papersByYear = {};
    const allPapersMap = new Map();
    let totalPapers = 0;
    const addPaperPage = (parsed) => {
      totalPapers += parsed.rowCount;
      parsed.years.forEach((yr) => {
        papersByYear[yr] = (papersByYear[yr] || 0) + 1;
      });
      if (Array.isArray(parsed.papers)) {
        parsed.papers.forEach((p) => {
          if (!allPapersMap.has(p.key)) {
            allPapersMap.set(p.key, p);
          }
        });
      }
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
    const currentPaperCounts = {};
    allPapersMap.forEach((p, key) => {
      currentPaperCounts[key] = p.citations;
    });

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
        chartCounts: baselineChartCounts,
        paperCounts: currentPaperCounts
      };
    } else if (!baseline.paperCounts) {
      baseline = { ...baseline, paperCounts: currentPaperCounts };
    }

    const todayDiff = {
      citationsAll: metrics.citationsAll - baseline.citationsAll,
      hIndexAll: metrics.hIndexAll - baseline.hIndexAll,
      i10IndexAll: metrics.i10IndexAll - baseline.i10IndexAll,
      totalPapers: totalPapers - baseline.totalPapers
    };

    const newlyCitedPapers = [];
    allPapersMap.forEach((p, key) => {
      const baseCount = baseline.paperCounts[key] !== undefined ? baseline.paperCounts[key] : 0;
      const delta = p.citations - baseCount;
      if (delta > 0) {
        newlyCitedPapers.push({ ...p, delta });
      }
    });
    newlyCitedPapers.sort((a, b) => b.delta - a.delta || b.citations - a.citations);

    let todayNewCitations = [];
    let updatedCitationCache = stored.scholarCitationCache || null;
    let updatedAuthorAffCache = stored.scholarAuthorAffCache || null;
    if (newlyCitedPapers.length > 0) {
      const resolved = await resolveTodayNewCitations(newlyCitedPapers, todayKey, userId, stored);
      todayNewCitations = resolved.todayNewCitations;
      updatedCitationCache = resolved.citationCache;
      updatedAuthorAffCache = resolved.authorAffCache;
    }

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
      todayNewCitations,
      lastUpdated: formatTimestamp(),
      error: null
    };

    const toStore = {
      scholarActiveUserId: userId,
      scholarStats: stats,
      scholarDailyBaseline: baseline,
      scholarHomeProfile: homeProfile
    };
    if (updatedCitationCache) toStore.scholarCitationCache = updatedCitationCache;
    if (updatedAuthorAffCache) toStore.scholarAuthorAffCache = updatedAuthorAffCache;
    if (updateHomeUser || !stored.scholarUserId) {
      toStore.scholarUserId = userId;
    }

    await chrome.storage.local.set(toStore);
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
    return fallbackStats;
  }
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


/* =========================================================
 * Open-Meteo 當地今日／明日天氣預報（免 API Key、背景快取）
 * ========================================================= */
const DEFAULT_WEATHER_LOCATION = {
  name: "台北",
  latitude: 25.033,
  longitude: 121.5654,
  isAuto: false
};
const WEATHER_TIMEOUT_MS = 8000;

async function fetchWithTimeout(url, timeoutMs = WEATHER_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      credentials: "omit",
      cache: "no-store",
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAndStoreWeather(locationOverride = null) {
  const stored = await chrome.storage.local.get([
    "scholarWeather",
    "scholarWeatherLocation"
  ]);
  const loc = locationOverride || stored.scholarWeatherLocation || DEFAULT_WEATHER_LOCATION;
  const lat = Number(loc.latitude);
  const lon = Number(loc.longitude);
  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    return { ...(stored.scholarWeather || {}), error: "座標格式不正確" };
  }

  const prevWeather = stored.scholarWeather || null;

  try {
    const apiUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}` +
      `&longitude=${encodeURIComponent(lon)}` +
      `&current=temperature_2m,apparent_temperature,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max` +
      `&forecast_days=2&timezone=auto`;

    const resp = await fetchWithTimeout(apiUrl, WEATHER_TIMEOUT_MS);
    if (resp.status === 429) {
      throw new Error("Open-Meteo 暫時限流（HTTP 429），稍後自動重試");
    }
    if (!resp.ok) {
      throw new Error(`天氣服務連線異常（HTTP ${resp.status}）`);
    }

    const data = await resp.json();
    const d = data && data.daily ? data.daily : null;
    if (!d || !Array.isArray(d.temperature_2m_max) || d.temperature_2m_max.length < 2) {
      throw new Error("天氣回傳格式不完整");
    }

    const buildDay = (idx) => {
      const tempMax = Math.round(Number(d.temperature_2m_max[idx]));
      const tempMin = Math.round(Number(d.temperature_2m_min[idx]));
      const appMax = Math.round(Number(d.apparent_temperature_max[idx]));
      const appMin = Math.round(Number(d.apparent_temperature_min[idx]));
      const rainProbRaw = d.precipitation_probability_max ? d.precipitation_probability_max[idx] : 0;
      const rainProb = Number.isFinite(Number(rainProbRaw)) ? Math.round(Number(rainProbRaw)) : 0;
      const weatherCode = Number(d.weather_code ? d.weather_code[idx] : 0);
      return {
        date: d.time && d.time[idx] ? String(d.time[idx]) : "",
        weatherCode,
        tempMin,
        tempMax,
        tempDiff: Math.max(0, tempMax - tempMin),
        appMin,
        appMax,
        rainProb
      };
    };

    const cur = data.current || {};
    let displayName = String(loc.name || "").trim();
    if (!displayName || displayName === "目前位置") {
      const tzCity = typeof data.timezone === "string" && data.timezone.includes("/")
        ? data.timezone.split("/").pop().replace(/_/g, " ")
        : "";
      displayName = tzCity ? `目前位置 (${tzCity})` : "目前位置";
    }

    const cleanLoc = {
      name: displayName,
      latitude: lat,
      longitude: lon,
      isAuto: Boolean(loc.isAuto)
    };

    const weather = {
      location: cleanLoc,
      current: {
        temp: Number.isFinite(Number(cur.temperature_2m)) ? Math.round(Number(cur.temperature_2m)) : null,
        apparent: Number.isFinite(Number(cur.apparent_temperature)) ? Math.round(Number(cur.apparent_temperature)) : null,
        weatherCode: Number.isFinite(Number(cur.weather_code)) ? Number(cur.weather_code) : null
      },
      today: buildDay(0),
      tomorrow: buildDay(1),
      fetchedAt: Date.now(),
      lastUpdated: formatTimestamp(),
      error: null
    };

    await chrome.storage.local.set({
      scholarWeather: weather,
      scholarWeatherLocation: cleanLoc
    });
    return weather;
  } catch (err) {
    const isAbort = err && err.name === "AbortError";
    const errMsg = isAbort
      ? "天氣連線逾時，顯示先前快取"
      : (err && err.message ? err.message : "天氣更新失敗");

    const fallback = prevWeather
      ? { ...prevWeather, error: errMsg }
      : { location: loc, today: null, tomorrow: null, current: null, lastUpdated: "", error: errMsg };

    if (locationOverride) {
      await chrome.storage.local.set({ scholarWeatherLocation: loc });
    }
    await chrome.storage.local.set({ scholarWeather: fallback });
    return fallback;
  }
}

async function searchWeatherCity(query) {
  const q = String(query || "").trim();
  if (!q) return { results: [] };

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=zh&format=json`;
    const resp = await fetchWithTimeout(url, WEATHER_TIMEOUT_MS);
    if (!resp.ok) {
      return { error: `搜尋城市失敗（HTTP ${resp.status}）`, results: [] };
    }
    const data = await resp.json();
    const list = Array.isArray(data && data.results) ? data.results : [];
    return {
      results: list.map((item) => ({
        name: String(item.name || ""),
        admin1: String(item.admin1 || ""),
        country: String(item.country || ""),
        latitude: Number(item.latitude),
        longitude: Number(item.longitude)
      }))
    };
  } catch (err) {
    return {
      error: err && err.name === "AbortError" ? "搜尋逾時，請稍後再試" : "搜尋城市失敗",
      results: []
    };
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await ensureAlarm();
  await Promise.allSettled([refreshCurrentUser(), fetchAndStoreWeather()]);
});

chrome.runtime.onStartup.addListener(async () => {
  await ensureAlarm();
  await Promise.allSettled([refreshCurrentUser(), fetchAndStoreWeather()]);
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM_NAME) return;
  await Promise.allSettled([refreshCurrentUser(), fetchAndStoreWeather()]);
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

  if (message.action === "fetchConferenceMeta") {
    fetchConferenceMeta(message.url).then(sendResponse);
    return true;
  }

  if (message.action === "refreshWeather") {
    fetchAndStoreWeather().then(sendResponse);
    return true;
  }

  if (message.action === "setWeatherLocation") {
    fetchAndStoreWeather(message.location).then(sendResponse);
    return true;
  }

  if (message.action === "searchWeatherCity") {
    searchWeatherCity(message.query).then(sendResponse);
    return true;
  }

  return false;
});
