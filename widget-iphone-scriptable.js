// ============================================================
// Widget iPhone per Scriptable — "Glauco & Yuliia ♥"
// Mostra l'ultimo cuore 3D + contatore mesi/giorni insieme.
// Toccando il widget si apre l'app 3D interattiva!
// ============================================================

// 1) URL dove è pubblicata l'app 3D
const BASE_URL = "https://glaucoamoroso.github.io/MonthGift";

// Cache locale sicura (protetta da try/catch per evitare errori iCloud/FileManager su iOS)
let fm = null, cacheDir = null, jsonCachePath = null;
try {
  fm = FileManager.local();
  cacheDir = fm.joinPath(fm.documentsDirectory(), "cuore-glauco-yuliia-cache");
  if (!fm.fileExists(cacheDir)) fm.createDirectory(cacheDir);
  jsonCachePath = fm.joinPath(cacheDir, "hearts.json");
} catch (e) {
  fm = null;
}

async function loadData() {
  try {
    const req = new Request(`${BASE_URL}/hearts.json?v=${Date.now()}`);
    req.timeoutInterval = 8;
    const data = await req.loadJSON();
    try { if (fm && jsonCachePath) fm.writeString(jsonCachePath, JSON.stringify(data)); } catch (_) {}
    return data;
  } catch (e) {
    try {
      if (fm && jsonCachePath && fm.fileExists(jsonCachePath)) {
        return JSON.parse(fm.readString(jsonCachePath));
      }
    } catch (_) {}
    return {
      couple: "Glauco & Yuliia",
      startDate: "2026-09-22",
      anniversaryDay: 22,
      hearts: [{ month: 2, dateDisplay: "22.11.2026", title: "2 Months Anniversary", backNote: "three good ♥", preview: "previews/month-02.png" }]
    };
  }
}

async function loadHeartImage(relPath) {
  const safeName = relPath.replace(/[^a-zA-Z0-9._-]/g, "_");
  const imgCachePath = (fm && cacheDir) ? fm.joinPath(cacheDir, safeName) : null;
  try {
    const req = new Request(`${BASE_URL}/${relPath}?v=${Date.now()}`);
    req.timeoutInterval = 10;
    const img = await req.loadImage();
    try { if (fm && imgCachePath) fm.writeImage(imgCachePath, img); } catch (_) {}
    return img;
  } catch (e) {
    try {
      if (fm && imgCachePath && fm.fileExists(imgCachePath)) return fm.readImage(imgCachePath);
    } catch (_) {}
    return null;
  }
}

function computeStats(startDateStr, annivDay) {
  const start = new Date(`${startDateStr}T00:00:00`);
  const now = new Date();
  const days = Math.max(0, Math.floor((now - start) / 86400000));
  let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  if (now.getDate() < annivDay) months -= 1;
  months = Math.max(0, months);

  let nextY = now.getFullYear();
  let nextM = now.getMonth();
  if (now.getDate() >= annivDay) {
    nextM += 1;
    if (nextM > 11) { nextM = 0; nextY += 1; }
  }
  const nextDate = new Date(nextY, nextM, annivDay);
  const daysUntilNext = Math.max(0, Math.ceil((nextDate - now) / 86400000));
  return { months, days, daysUntilNext };
}

const data = await loadData();
const nowDate = new Date();
const unlockedHearts = (data.hearts || []).filter(h => !h.date || nowDate >= new Date(`${h.date}T00:00:00`));
const latest = unlockedHearts[unlockedHearts.length - 1] || data.hearts[0];
const heartImg = latest?.preview ? await loadHeartImage(latest.preview) : null;
const stats = computeStats(data.startDate, data.anniversaryDay || 22);
const monthsText = stats.months === 1 ? "1 month" : `${stats.months} months`;

const w = new ListWidget();
w.url = BASE_URL; // Tapping the widget opens the interactive 3D heart!

// Deep burgundy velvet background matching the app
const grad = new LinearGradient();
grad.locations = [0, 0.55, 1];
grad.colors = [new Color("#330c18"), new Color("#1a070d"), new Color("#0f0408")];
grad.startPoint = new Point(0, 0);
grad.endPoint = new Point(1, 1);
w.backgroundGradient = grad;
w.setPadding(14, 14, 14, 14);

const family = config.widgetFamily || "small";

if (family === "small") {
  // Compact square layout
  const top = w.addText(data.couple);
  top.font = Font.italicSystemFont(12);
  top.textColor = new Color("#ffd6e0", 0.85);
  top.centerAlignText();

  w.addSpacer(4);

  if (heartImg) {
    const imgStack = w.addStack();
    imgStack.addSpacer();
    const im = imgStack.addImage(heartImg);
    im.imageSize = new Size(74, 74);
    im.cornerRadius = 8;
    imgStack.addSpacer();
  }

  w.addSpacer(4);

  const count = w.addText(`${monthsText} ♥`);
  count.font = Font.boldSystemFont(16);
  count.textColor = Color.white();
  count.centerAlignText();

  const sub = w.addText(`${stats.days} days together`);
  sub.font = Font.mediumSystemFont(10.5);
  sub.textColor = new Color("#ffb3c6", 0.85);
  sub.centerAlignText();
} else {
  // Medium / Large horizontal layout
  const row = w.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();

  if (heartImg) {
    const im = row.addImage(heartImg);
    im.imageSize = new Size(106, 106);
  }

  row.addSpacer(14);

  const col = row.addStack();
  col.layoutVertically();

  const couple = col.addText(data.couple);
  couple.font = Font.italicSystemFont(15);
  couple.textColor = new Color("#ffd6e0", 0.9);

  col.addSpacer(4);

  const main = col.addText(`${monthsText} together ♥`);
  main.font = Font.boldSystemFont(20);
  main.textColor = Color.white();

  col.addSpacer(3);

  const daysTxt = col.addText(`${stats.days} days · ${unlockedHearts.length} ${unlockedHearts.length === 1 ? "heart" : "hearts"}`);
  daysTxt.font = Font.mediumSystemFont(12);
  daysTxt.textColor = new Color("#ffb3c6", 0.85);

  col.addSpacer(8);

  const nextTxt = col.addText(`Next heart in ${stats.daysUntilNext}d · Tap for 3D ↻`);
  nextTxt.font = Font.regularSystemFont(10.5);
  nextTxt.textColor = new Color("#ffffff", 0.65);
}

if (config.runsInWidget) {
  Script.setWidget(w);
} else {
  await w.presentMedium();
}
Script.complete();
