#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const SITE_URL = "https://frame-perfect-4kg.pages.dev";
const LASTMOD = new Date().toISOString().slice(0, 10);

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, "\\u003c");
}

function hash(s) {
  return [...s].reduce((a, c) => ((a * 31 + c.charCodeAt(0)) >>> 0), 7);
}

function coverSvg(g) {
  const n = hash(g.s);
  const h = n % 360;
  const v = n % 4;
  const c1 = `hsl(${h} 42% 24%)`;
  const c2 = `hsl(${(h + 40) % 360} 62% 56%)`;
  const c3 = `hsl(${(h + 200) % 360} 55% 72%)`;
  let sh = "";
  if (v === 0) {
    sh = `<circle cx="${130 + (n % 140)}" cy="125" r="${58 + (n % 40)}" fill="${c2}"/><rect y="215" width="400" height="16" fill="${c3}"/>`;
  } else if (v === 1) {
    sh = `<polygon points="0,300 ${150 + (n % 100)},40 ${300 + (n % 80)},300" fill="${c2}"/><polygon points="130,300 330,120 400,300" fill="${c3}" opacity=".85"/>`;
  } else if (v === 2) {
    for (let i = 0; i < 7; i++) {
      sh += `<rect x="${i * 70 - 60}" y="-20" width="30" height="340" fill="${i % 2 ? c3 : c2}" transform="skewX(-20)"/>`;
    }
  } else {
    for (let x = 0; x < 8; x++) {
      for (let y = 0; y < 6; y++) {
        sh += `<circle cx="${25 + x * 50}" cy="${25 + y * 50}" r="${6 + (((x * y + n) % 4) * 4)}" fill="${(x + y) % 2 ? c2 : c3}"/>`;
      }
    }
  }
  return `<svg class="art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Cover art for ${escHtml(g.t)}"><rect width="400" height="300" fill="${c1}"/>${sh}</svg>`;
}

function yt(q) {
  return "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
}

function loadCatalog() {
  const src = fs.readFileSync(path.join(PUBLIC_DIR, "app.js"), "utf8");
  const endIdx = src.indexOf("// ===== helpers =====");
  if (endIdx === -1) {
    throw new Error("Could not find '// ===== helpers =====' marker in public/app.js");
  }
  const dataBlock = src.slice(0, endIdx) + "\n;({ CATS, GAMES })";
  return vm.runInNewContext(dataBlock, {}, { timeout: 1000 });
}

function renderCard(g, base) {
  const sub = g.d
    ? `Release: ${g.d}`
    : g.k !== "run"
      ? g.w || "Upcoming"
      : `${g.y || "Classic"}${g.dev ? " · " + g.dev : ""}`;
  return `<a class="card" href="${base}games/${escHtml(g.s)}/">${coverSvg(g)}<div class="cap"><span class="t">${escHtml(g.t)}</span><span class="sub">${escHtml(sub)}</span></div></a>`;
}

function renderGrid(list, base) {
  return `<div class="grid">${list.map((g) => renderCard(g, base)).join("")}</div>`;
}

function renderChipRow(cats, base) {
  return `<p>${cats.map((c) => `<a class="go" href="${base}categories/${escHtml(c.s)}/">${escHtml(c.t)}</a>`).join("")}</p>`;
}

function renderPage({ canonicalPath, base, title, description, activeNav, jsonLd, bodyHtml }) {
  const canonical = `${SITE_URL}${canonicalPath}`;
  const navItem = (href, label, key) =>
    `<a href="${href}"${activeNav === key ? ' aria-current="page"' : ""}>${label}</a>`;
  const scripts = jsonLd
    .map((obj) => `<script type="application/ld+json">\n${escJsonLd(obj)}\n</script>`)
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escHtml(title)}</title>
<meta name="description" content="${escHtml(description)}">
<meta name="author" content="Frame Perfect">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#e8ebf0" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#151a25" media="(prefers-color-scheme: dark)">
<link rel="canonical" href="${escHtml(canonical)}">
<link rel="icon" type="image/svg+xml" href="${base}favicon.svg">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Frame Perfect">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${escHtml(title)}">
<meta property="og:description" content="${escHtml(description)}">
<meta property="og:url" content="${escHtml(canonical)}">
<meta property="og:image" content="${SITE_URL}/og-image.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escHtml(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escHtml(title)}">
<meta name="twitter:description" content="${escHtml(description)}">
<meta name="twitter:image" content="${SITE_URL}/og-image.png">
${scripts}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;700&family=IBM+Plex+Sans:wght@400;600&display=swap">
<link rel="stylesheet" href="${base}style.css">
</head>
<body>
<div class="wrap">
  <header class="bar"><a class="brand" href="${base}">Frame Perfect</a>
    <nav aria-label="Main navigation">${navItem(base, "Home", "home")}${navItem(`${base}new/`, "New games", "new")}${navItem(`${base}categories/`, "Categories", "categories")}${navItem(`${base}runs/`, "Speedrun games", "runs")}</nav></header>
  <main id="app">
${bodyHtml}
  </main>
  <footer>
    Release dates come from public release calendars and can change; check the publisher before you buy.
    Cover art is original placeholder art unless a game shows an image supplied by Steam. New-release data comes from <a href="https://store.steampowered.com" target="_blank" rel="noopener noreferrer">Steam</a>; runs and records come from <a href="https://www.speedrun.com" target="_blank" rel="noopener noreferrer">speedrun.com</a>. Frame Perfect is not affiliated with any publisher, YouTube, Steam or speedrun.com.
    <div style="margin-top:.8rem"><a href="${base}new/">New games</a> · <a href="${base}categories/">Categories</a> · <a href="${base}runs/">Speedrun games</a> · <a href="${base}#home">Interactive app</a></div>
  </footer>
</div>
</body>
</html>
`;
}

function writeHtml(relDir, html) {
  const dir = path.join(PUBLIC_DIR, relDir);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html, "utf8");
}

function main() {
  const { CATS, GAMES } = loadCatalog();
  const newG = GAMES.filter((g) => g.k !== "run").sort((a, b) => (a.d || "9").localeCompare(b.d || "9"));
  const runG = GAMES.filter((g) => g.k !== "new");
  const urls = [];

  // 1. Update public/index.html with crawlable pre-rendered fallback inside <main id="app">
  const indexPath = path.join(PUBLIC_DIR, "index.html");
  const indexHtml = fs.readFileSync(indexPath, "utf8");
  const homeFallback = `
    <section class="hero">
      <h1>New games, speedruns and world records</h1>
      <p class="lead">Track upcoming game releases, retro classics, and top speedrun games with direct links to YouTube runs, world records, and speedrun.com leaderboards.</p>
    </section>
    <h2>Browse by category</h2>
    ${renderChipRow(CATS, "")}
    <h2>Coming up and just out</h2>
    ${renderGrid(newG.filter((g) => g.d).slice(0, 4), "")}
    <a class="more" href="new/">See all new games</a>
    <h2>Games speedrunners love</h2>
    ${renderGrid(runG.filter((g) => g.k === "run").slice(0, 8), "")}
    <a class="more" href="runs/">See all ${runG.length} speedrun games</a>
  `;

  const mainRe = /<main id="app">[\s\S]*?<\/main>/;
  if (!mainRe.test(indexHtml)) {
    throw new Error("Could not find <main id=\"app\">...</main> in public/index.html");
  }
  let updatedIndex = indexHtml.replace(mainRe, `<main id="app">${homeFallback}</main>`);

  const footerLinksRe = /<a href="#" id="reset">Change cookie choice<\/a>/;
  const fullFooterLinks = `<a href="new/">New games</a> · <a href="categories/">Categories</a> · <a href="runs/">Speedrun games</a> · <a href="#" id="reset">Change cookie choice</a>`;
  if (footerLinksRe.test(updatedIndex) && !updatedIndex.includes('href="new/">New games</a>')) {
    updatedIndex = updatedIndex.replace(footerLinksRe, fullFooterLinks);
  }
  fs.writeFileSync(indexPath, updatedIndex, "utf8");
  urls.push({ loc: `${SITE_URL}/`, priority: "1.0", changefreq: "weekly" });

  // Clean previously generated directories so stale slugs never linger
  for (const dir of ["new", "runs", "categories", "games"]) {
    fs.rmSync(path.join(PUBLIC_DIR, dir), { recursive: true, force: true });
  }

  // 2. /new/
  writeHtml(
    "new",
    renderPage({
      canonicalPath: "/new/",
      base: "../",
      title: "New & Upcoming Game Releases – Frame Perfect",
      description: `Browse ${newG.length} upcoming and recent video game releases with release dates, platforms, trailers, and speedrun links.`,
      activeNav: "new",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "New & Upcoming Game Releases",
          url: `${SITE_URL}/new/`,
          description: "Upcoming and recently released video games in release order.",
        },
      ],
      bodyHtml: `    <h1>New games</h1>
    <p class="lead">Upcoming and recently released games in release order, with trailers and leaderboard links.</p>
    ${renderGrid(newG, "../")}`,
    })
  );
  urls.push({ loc: `${SITE_URL}/new/`, priority: "0.9", changefreq: "weekly" });

  // 3. /runs/
  writeHtml(
    "runs",
    renderPage({
      canonicalPath: "/runs/",
      base: "../",
      title: "Best Speedrun Games & Leaderboards – Frame Perfect",
      description: `Explore ${runG.length} classic and modern speedrunning games with direct links to YouTube speedruns, world records, and speedrun.com leaderboards.`,
      activeNav: "runs",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Speedrun Games & Leaderboards",
          url: `${SITE_URL}/runs/`,
          description: "Curated speedrunning games with links to videos, world records, and leaderboards.",
        },
      ],
      bodyHtml: `    <h1>Speedrun games</h1>
    <p class="lead">Open any game for its speedrun videos, world-record videos, and speedrun.com leaderboard. <a href="../#runs">Use the interactive search filter.</a></p>
    ${renderChipRow(CATS, "../")}
    ${renderGrid(runG, "../")}`,
    })
  );
  urls.push({ loc: `${SITE_URL}/runs/`, priority: "0.9", changefreq: "weekly" });

  // 4. /categories/
  const catsBody = CATS.map((c) => {
    const list = GAMES.filter((g) => g.c === c.s);
    return `    <h2><a href="${escHtml(c.s)}/">${escHtml(c.t)}</a></h2>
    <p class="lead">${escHtml(c.d)}</p>
    ${renderGrid(list.slice(0, 4), "../")}
    <a class="more" href="${escHtml(c.s)}/">See all ${list.length} ${escHtml(c.t)} games</a>`;
  }).join("\n");

  writeHtml(
    "categories",
    renderPage({
      canonicalPath: "/categories/",
      base: "../",
      title: "Game Categories – Frame Perfect",
      description: "Browse games by category: Triple-A, Indie, Retro classics, RPG, Horror, Fighting, Sports & Racing, and Simulation.",
      activeNav: "categories",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Game Categories",
          url: `${SITE_URL}/categories/`,
          description: "Speedrun and new-release games grouped by genre and category.",
        },
      ],
      bodyHtml: `    <h1>Categories</h1>
    <p class="lead">Pick a kind of game. Every game page has its own speedrun and world-record links.</p>
${catsBody}`,
    })
  );
  urls.push({ loc: `${SITE_URL}/categories/`, priority: "0.8", changefreq: "monthly" });

  // 5. /categories/<slug>/
  for (const c of CATS) {
    const list = GAMES.filter((g) => g.c === c.s);
    writeHtml(
      path.join("categories", c.s),
      renderPage({
        canonicalPath: `/categories/${c.s}/`,
        base: "../../",
        title: `${c.t} Games & Speedruns – Frame Perfect`,
        description: `${c.d} Browse ${list.length} ${c.t} games with speedrun videos, world records, and leaderboards.`,
        activeNav: "categories",
        jsonLd: [
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: `${c.t} Games`,
            url: `${SITE_URL}/categories/${c.s}/`,
            description: c.d,
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Categories", item: `${SITE_URL}/categories/` },
              { "@type": "ListItem", position: 3, name: c.t, item: `${SITE_URL}/categories/${c.s}/` },
            ],
          },
        ],
        bodyHtml: `    <h1>${escHtml(c.t)} games</h1>
    <p class="lead">${escHtml(c.d)}</p>
    ${renderGrid(list, "../../")}
    <h2>Other categories</h2>
    ${renderChipRow(CATS, "../../")}`,
      })
    );
    urls.push({ loc: `${SITE_URL}/categories/${c.s}/`, priority: "0.7", changefreq: "monthly" });
  }

  // 6. /games/<slug>/
  for (const g of GAMES) {
    const cat = g.c ? CATS.find((c) => c.s === g.c) : null;
    const isNew = g.k === "new";
    const backHref = isNew ? "../../new/" : "../../runs/";
    const backLabel = isNew ? "← All new games" : "← All speedrun games";
    const title = isNew
      ? `${g.t} Release Date & Info – Frame Perfect`
      : `${g.t} Speedruns & World Records – Frame Perfect`;
    const desc = `${g.b} ${isNew ? `Release info, platforms (${g.w || "TBA"}), trailer, and speedrun links.` : `Watch ${g.t} speedruns, world records, and open the speedrun.com leaderboard.`}`.trim();

    const facts = [];
    if (g.d) facts.push(["Release", g.d]);
    else if (g.k !== "run" && g.w) facts.push(["Release", g.w]);
    if (g.d || isNew) facts.push(["Platforms", g.w || "TBA"]);
    if (g.y) facts.push(["First released", g.y]);
    if (g.dev) facts.push(["Developer", g.dev]);
    const factsHtml = facts
      .map(([k, v]) => `<li><b>${escHtml(k)}</b><span>${escHtml(v)}</span></li>`)
      .join("");
    const catFactHtml = cat
      ? `<li><b>Category</b><a href="../../categories/${escHtml(cat.s)}/">${escHtml(cat.t)}</a></li>`
      : "";

    const links = [];
    if (g.k !== "run") {
      links.push(`<a class="go" href="${escHtml(yt(`${g.t} trailer`))}" target="_blank" rel="noopener noreferrer">Watch the trailer</a>`);
    }
    links.push(
      `<a class="go" href="${escHtml(yt(`${g.t} speedrun`))}" target="_blank" rel="noopener noreferrer">Speedruns</a>`,
      `<a class="go" href="${escHtml(yt(`${g.t} world record speedrun`))}" target="_blank" rel="noopener noreferrer">World record</a>`,
      `<a class="go" href="${escHtml(`https://www.speedrun.com/search?q=${encodeURIComponent(g.t)}`)}" target="_blank" rel="noopener noreferrer">Leaderboard</a>`,
      `<a class="go" href="../../#game-${escHtml(g.s)}">Live world records</a>`
    );

    const rel = GAMES.filter(
      (x) => x.s !== g.s && (g.c ? x.c === g.c : isNew ? x.k !== "run" : x.k !== "new")
    ).slice(0, 4);

    const gameSchema = {
      "@context": "https://schema.org",
      "@type": "VideoGame",
      name: g.t,
      description: g.b,
      url: `${SITE_URL}/games/${g.s}/`,
    };
    if (g.c && cat) gameSchema.genre = cat.t;
    if (g.d) gameSchema.datePublished = g.d;
    else if (g.y) gameSchema.datePublished = g.y;
    if (g.dev) gameSchema.author = { "@type": "Organization", name: g.dev };

    const breadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: isNew ? "New games" : "Speedrun games",
          item: `${SITE_URL}/${isNew ? "new" : "runs"}/`,
        },
        { "@type": "ListItem", position: 3, name: g.t, item: `${SITE_URL}/games/${g.s}/` },
      ],
    };

    writeHtml(
      path.join("games", g.s),
      renderPage({
        canonicalPath: `/games/${g.s}/`,
        base: "../../",
        title,
        description: desc,
        activeNav: isNew ? "new" : "runs",
        jsonLd: [gameSchema, breadcrumb],
        bodyHtml: `    <a class="more" href="${backHref}" style="margin-top:1.2rem">${backLabel}</a>
    <div class="detail">
      ${coverSvg(g)}
      <div>
        <h1>${escHtml(g.t)}</h1>
        <p class="lead">${escHtml(g.b)}</p>
        <ul class="facts">${factsHtml}${catFactHtml}</ul>
        <div>${links.join("")}</div>
      </div>
    </div>
    <h2>More games</h2>
    ${renderGrid(rel, "../../")}`,
      })
    );
    urls.push({ loc: `${SITE_URL}/games/${g.s}/`, priority: "0.6", changefreq: "monthly" });
  }

  // 7. Write sitemap.xml
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escHtml(u.loc)}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap.xml"), sitemap, "utf8");

  console.log(`Generated ${urls.length} indexable URLs (${GAMES.length} games, ${CATS.length} categories) and updated public/index.html + public/sitemap.xml`);
}

main();
