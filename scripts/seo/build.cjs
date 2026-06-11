'use strict';
// Generates the crawlable static SEO layer (state law pages, build guides,
// hubs, sitemap, robots) from data extracted out of index.html.
// Re-run after editing the app's data:  node scripts/seo/build.cjs
const fs = require('fs');
const path = require('path');
const { load } = require('./extract.cjs');

const ROOT = path.join(__dirname, '..', '..');
const BASE = 'https://chambered.info';
const data = load();

// ---------- helpers ----------
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');
const attr = (s) => esc(s).replace(/'/g, '&#39;');
const slug = (s) => String(s).toLowerCase().replace(/&/g, 'and')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const gsearch = (q) => 'https://www.google.com/search?q=' + encodeURIComponent(q);

function writeFile(rel, contents) {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, contents);
  return rel;
}

// Shared document shell. `head` = extra head tags (canonical/jsonld/meta).
function shell({ title, description, canonical, head = '', body, crumbs = [] }) {
  const crumbNav = crumbs.length
    ? `<nav class="crumbs" aria-label="Breadcrumb">${crumbs
        .map((c, i) => c.url
          ? `<a href="${attr(c.url)}">${esc(c.name)}</a>${i < crumbs.length - 1 ? '<span>/</span>' : ''}`
          : `<span class="here">${esc(c.name)}</span>`)
        .join('')}</nav>`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${attr(description)}" />
<link rel="canonical" href="${attr(canonical)}" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="Chambered" />
<meta property="og:title" content="${attr(title)}" />
<meta property="og:description" content="${attr(description)}" />
<meta property="og:url" content="${attr(canonical)}" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;600;700&family=Inter+Tight:wght@400;500;600;700&display=swap" rel="stylesheet">
${head}
<style>
*{margin:0;padding:0;box-sizing:border-box}
:root{--bg:#0c0e12;--panel:rgba(20,23,29,.7);--border:rgba(0,212,184,.18);--teal:#00d4b8;--glow:rgba(0,212,184,.35);--red:#ff5a5a;--text:#e4e7ec;--muted:#8a92a0}
body{font-family:'Inter Tight',sans-serif;background:var(--bg);color:var(--text);line-height:1.65;
background-image:radial-gradient(circle at 50% -10%,rgba(0,212,184,.06),transparent 55%),linear-gradient(rgba(0,212,184,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(0,212,184,.025) 1px,transparent 1px);background-size:100% 100%,30px 30px,30px 30px}
h1,h2,h3,.brand{font-family:'Chakra Petch',sans-serif;text-transform:uppercase;letter-spacing:1px;line-height:1.25}
a{color:var(--teal);text-decoration:none}a:hover{text-decoration:underline}
.header{background:rgba(20,24,29,.9);border-bottom:2px solid var(--teal);position:sticky;top:0;z-index:10;backdrop-filter:blur(10px)}
.header-in,.wrap{max-width:1080px;margin:0 auto;padding:0 1.25rem}
.header-in{display:flex;justify-content:space-between;align-items:center;height:64px}
.brand{font-size:1.4rem;color:var(--teal);font-weight:700}
.header nav a{color:var(--muted);margin-left:1.25rem;font-size:.95rem}
.wrap{padding-top:2rem;padding-bottom:4rem}
.crumbs{font-size:.85rem;color:var(--muted);margin-bottom:1.25rem}
.crumbs a{color:var(--muted)}.crumbs span{margin:0 .4rem;color:var(--muted)}.crumbs .here{color:var(--text)}
h1{font-size:2rem;color:#fff;margin-bottom:.5rem}
.lead{color:var(--muted);font-size:1.05rem;margin-bottom:1.5rem;max-width:65ch}
h2{font-size:1.25rem;color:var(--teal);margin:2.25rem 0 .85rem;padding-bottom:.4rem;border-bottom:1px solid var(--border)}
h3{font-size:1.02rem;color:#fff;margin:1.4rem 0 .4rem}
p{margin-bottom:1rem;max-width:70ch}
ul,ol{margin:0 0 1rem 1.25rem}li{margin-bottom:.4rem}
.panel{background:var(--panel);border:1px solid var(--border);border-radius:10px;padding:1.1rem 1.25rem;margin-bottom:1rem}
.note{border-left:3px solid var(--teal)}
.warn{border-left:3px solid var(--red)}
.tag{display:inline-block;font-family:'Chakra Petch',sans-serif;font-size:.7rem;text-transform:uppercase;letter-spacing:1px;padding:.2rem .55rem;border-radius:6px;margin:.2rem .35rem .2rem 0;border:1px solid var(--border);color:var(--muted)}
.tag.on{color:var(--red);border-color:rgba(255,90,90,.4)}
.tag.off{color:var(--teal);border-color:rgba(0,212,184,.4)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:.5rem}
.grid a{display:block;padding:.55rem .7rem;background:var(--panel);border:1px solid var(--border);border-radius:8px;font-size:.92rem}
.topics{list-style:none;margin-left:0}
.topics li{padding:.7rem 0;border-bottom:1px solid var(--border)}
.topics .t{color:#fff;font-weight:600}
.topics .links{font-size:.85rem;margin-top:.2rem}
.topics .links a{margin-right:1rem}
.cta{display:inline-block;background:var(--teal);color:#05221e;font-family:'Chakra Petch',sans-serif;text-transform:uppercase;letter-spacing:1px;font-weight:700;padding:.7rem 1.3rem;border-radius:8px;margin:.5rem 0}
.cta:hover{text-decoration:none;box-shadow:0 0 18px var(--glow)}
.step{margin-bottom:1rem}.step .does{color:var(--muted)}.step .mistake{color:var(--red);font-size:.92rem}
.muted{color:var(--muted)}
footer{border-top:1px solid var(--border);margin-top:3rem;padding:1.5rem 0;color:var(--muted);font-size:.85rem}
footer a{color:var(--muted)}
.disclaimer{font-size:.8rem;color:var(--muted);margin-top:1.5rem;font-style:italic}
</style>
</head>
<body>
<header class="header"><div class="header-in">
<a href="/" class="brand">🔫 Chambered</a>
<nav><a href="/laws/">State Laws</a><a href="/guides/">Build Guides</a><a href="/">Compliance Tool</a></nav>
</div></header>
<main class="wrap">
${crumbNav}
${body}
<p class="disclaimer">Chambered provides educational information and links to official sources — not legal advice. Firearm laws change frequently and vary by state and locality. Always verify the current law in your jurisdiction with the official sources linked above before acting.</p>
</main>
<footer><div class="header-in" style="height:auto;flex-wrap:wrap;gap:.5rem">
<span>© Chambered — Firearm laws, compliance &amp; build education.</span>
<span><a href="/laws/">All State Laws</a> · <a href="/guides/">All Build Guides</a> · <a href="/">Interactive Tool</a></span>
</div></footer>
</body>
</html>`;
}

function jsonld(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;
}

const byCode = Object.fromEntries(data.usStates.map((s) => [s.code, s]));
const stateSlug = (s) => slug(s.name);
const stateUrl = (s) => `/laws/${stateSlug(s)}/`;

// ---------- state law pages ----------
function restrictionFlags(code) {
  return {
    mag: data.magLimit.includes(code),
    awBuild: data.awBuild.includes(code),
    awFeature: data.awFeature.includes(code),
    suppressor: data.suppressorBan.includes(code),
  };
}

function statePage(s) {
  const code = s.code;
  const f = restrictionFlags(code);
  const official = data.stateOfficialUrls[code];
  const portal = data.stateFormPortals[code];
  const restricted = f.mag || f.awBuild || f.awFeature || f.suppressor;
  const canonical = `${BASE}${stateUrl(s)}`;
  const title = `${s.name} Gun Laws — Carry, Magazine, NFA & Build Reference | Chambered`;
  const description = `${s.name} firearm law reference: concealed & open carry, magazine capacity limits, "assault weapon" features, suppressor/NFA status, transport, storage and more — each topic linked to official ${s.name} sources.`;

  const summaryTags = [
    `<span class="tag ${f.mag ? 'on' : 'off'}">${f.mag ? 'Magazine limit' : 'No state magazine cap'}</span>`,
    `<span class="tag ${f.awFeature ? 'on' : 'off'}">${f.awFeature ? 'Feature ("assault weapon") law' : 'No feature law'}</span>`,
    `<span class="tag ${f.awBuild ? 'on' : 'off'}">${f.awBuild ? 'Semi-auto build limits' : 'Standard build rules'}</span>`,
    `<span class="tag ${f.suppressor ? 'on' : 'off'}">${f.suppressor ? 'Suppressors prohibited' : 'Suppressors allowed (w/ NFA)'}</span>`,
  ].join('');

  const summaryProse = restricted
    ? `${s.name} is among the states that layer additional restrictions on top of federal law. Based on the categories Chambered tracks, the following apply in ${s.name}: ${[
        f.mag && 'a magazine capacity limit (commonly 10 rounds — verify the exact number)',
        f.awFeature && 'regulated-feature ("assault weapon") rules on items like pistol grips, adjustable stocks and flash hiders',
        f.awBuild && 'limits on building or configuring semi-automatic rifles that may trigger registration',
        f.suppressor && 'a prohibition on civilian suppressor possession even with a federal NFA stamp',
      ].filter(Boolean).join('; ')}.`
    : `${s.name} does not impose the state-level magazine limits, "assault weapon" feature bans, or suppressor prohibitions that Chambered tracks. Federal law still applies in full, and local ordinances may add requirements — confirm with the official sources below.`;

  const topicItems = data.lawTopics.map((t) => `
    <li>
      <div class="t">${esc(t.icon)} ${esc(t.title)}</div>
      <div class="links">
        <a href="${attr(gsearch(s.name + ' ' + t.q + ' site:.gov'))}" rel="nofollow noopener" target="_blank">Official (.gov) sources →</a>
        <a href="${attr(gsearch(s.name + ' ' + t.q + ' official statute'))}" rel="nofollow noopener" target="_blank">Statute search →</a>
      </div>
    </li>`).join('');

  const fedItems = data.fedResources.map((r) => `<li><a href="${attr(r.url)}" rel="nofollow noopener" target="_blank">${esc(r.title)}</a> — <span class="muted">${esc(r.sub)}</span></li>`).join('');

  const otherStates = data.usStates.filter((x) => x.code !== code)
    .map((x) => `<a href="${attr(stateUrl(x))}">${esc(x.name)}</a>`).join('');

  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'Article',
      headline: `${s.name} Gun Laws Reference`, description,
      about: `Firearm laws in ${s.name}`,
      isPartOf: { '@type': 'WebSite', name: 'Chambered', url: BASE + '/' },
      mainEntityOfPage: canonical,
      publisher: { '@type': 'Organization', name: 'Chambered' },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: BASE + '/' },
        { '@type': 'ListItem', position: 2, name: 'State Gun Laws', item: BASE + '/laws/' },
        { '@type': 'ListItem', position: 3, name: s.name + ' Gun Laws', item: canonical },
      ],
    },
  ];

  const body = `
<h1>${esc(s.name)} Gun Laws</h1>
<p class="lead">A plain-English starting point for firearm law in ${esc(s.name)} — what to check before you buy, carry, transport, or build — with every topic linked to official ${esc(s.name)} and federal sources.</p>
<div class="panel ${restricted ? 'warn' : 'note'}">
  <div>${summaryTags}</div>
  <p style="margin-top:.6rem;margin-bottom:0">${esc(summaryProse)}</p>
</div>
<a class="cta" href="/?state=${encodeURIComponent(code)}">Check a build against ${esc(s.name)} law →</a>

<h2>Official ${esc(s.name)} sources</h2>
<ul>
  ${official ? `<li><a href="${attr(official)}" rel="nofollow noopener" target="_blank">${esc(s.name)} statutes / firearms agency portal</a></li>` : ''}
  ${portal ? `<li><a href="${attr(portal.url)}" rel="nofollow noopener" target="_blank">${esc(portal.name)}</a></li>` : ''}
  <li><a href="${attr(data.atfSrc)}" rel="nofollow noopener" target="_blank">ATF — State Laws &amp; Published Ordinances</a></li>
</ul>

<h2>Firearm law topics in ${esc(s.name)}</h2>
<p class="muted">Each topic links to a focused search of official government and statutory sources for ${esc(s.name)}. Use these to read the current letter of the law for your situation.</p>
<ul class="topics">${topicItems}</ul>

<h2>Federal rules that apply in every state</h2>
<ul>${fedItems}</ul>

<h2>Gun laws in other states</h2>
<div class="grid">${otherStates}</div>
`;

  return shell({
    title, description, canonical,
    head: ld.map(jsonld).join('\n'),
    crumbs: [{ name: 'Home', url: '/' }, { name: 'State Laws', url: '/laws/' }, { name: s.name }],
    body,
  });
}

function lawsHub() {
  const canonical = `${BASE}/laws/`;
  const title = 'Gun Laws by State (All 50 States + DC) — Firearm Law Reference | Chambered';
  const description = 'Firearm law references for all 50 states and DC: concealed carry, open carry, magazine limits, "assault weapon" features, suppressor/NFA status, transport and storage — each linked to official state and federal sources.';
  const stateLinks = data.usStates.map((s) => {
    const f = restrictionFlags(s.code);
    const restricted = f.mag || f.awBuild || f.awFeature || f.suppressor;
    return `<a href="${attr(stateUrl(s))}">${esc(s.name)}${restricted ? ' <span class="muted">·restrictions</span>' : ''}</a>`;
  }).join('');
  const topicList = data.lawTopics.map((t) => `<li>${esc(t.icon)} ${esc(t.title)}</li>`).join('');
  const ld = {
    '@context': 'https://schema.org', '@type': 'CollectionPage',
    name: 'Gun Laws by State', description, url: canonical,
    isPartOf: { '@type': 'WebSite', name: 'Chambered', url: BASE + '/' },
  };
  const body = `
<h1>Gun Laws by State</h1>
<p class="lead">Select your state for a plain-English firearm law reference — purchase, carry, transport, storage, magazine limits, feature laws, and NFA items — each linked to official sources. Covering all 50 states and the District of Columbia.</p>
<a class="cta" href="/">Open the interactive compliance tool →</a>
<h2>Choose a state</h2>
<div class="grid">${stateLinks}</div>
<h2>Topics covered for every state</h2>
<ul style="columns:2;-webkit-columns:2">${topicList}</ul>
<h2>Build guides</h2>
<p>Learn how each platform works and is assembled: <a href="/guides/">Chambered build guides →</a></p>
`;
  return shell({
    title, description, canonical, head: jsonld(ld),
    crumbs: [{ name: 'Home', url: '/' }, { name: 'State Laws' }],
    body,
  });
}

// ---------- build guide pages ----------
function guidePage(key, g) {
  const gslug = slug(g.title);
  const canonical = `${BASE}/guides/${gslug}/`;
  const title = `${g.title} — Step-by-Step Build Guide | Chambered`;
  const description = (g.intro || '').slice(0, 300);
  const tools = (g.tools || []).map((t) => `<li><strong>${esc(t.name)}</strong> — ${esc(t.use)}</li>`).join('');
  const safety = (g.safetyRules || []).map((r) => `<li>${esc(r)}</li>`).join('');
  const sections = (g.sections || []).map((sec) => `
    <h2>${esc(sec.icon || '')} ${esc(sec.title)}</h2>
    ${sec.summary ? `<p class="muted">${esc(sec.summary)}</p>` : ''}
    ${(sec.steps || []).map((st) => `
      <div class="step">
        <h3>Step ${esc(st.n)}: ${esc(st.title)}</h3>
        ${st.does ? `<p class="does">${esc(st.does)}</p>` : ''}
        ${st.how ? `<p>${esc(st.how)}</p>` : ''}
        ${st.mistake ? `<p class="mistake">⚠ Common mistake: ${esc(st.mistake)}</p>` : ''}
      </div>`).join('')}
  `).join('');

  const howToSteps = (g.sections || []).flatMap((sec) => (sec.steps || []).map((st) => ({
    '@type': 'HowToStep', name: `${sec.title}: ${st.title}`, text: st.how || st.does || st.title,
  })));
  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'HowTo',
      name: g.title, description,
      tool: (g.tools || []).map((t) => ({ '@type': 'HowToTool', name: t.name })),
      step: howToSteps,
      mainEntityOfPage: canonical,
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: BASE + '/' },
        { '@type': 'ListItem', position: 2, name: 'Build Guides', item: BASE + '/guides/' },
        { '@type': 'ListItem', position: 3, name: g.title, item: canonical },
      ],
    },
  ];
  const body = `
<h1>${esc(g.title)}</h1>
<p class="lead">${esc(g.intro)}</p>
${g.legalNote ? `<div class="panel warn"><strong>Legal note:</strong> ${esc(g.legalNote)} <a href="/laws/">Check your state's laws →</a></div>` : ''}
<a class="cta" href="/">Open the interactive builder →</a>
${safety ? `<h2>Safety first</h2><div class="panel note"><ul style="margin-bottom:0">${safety}</ul></div>` : ''}
${tools ? `<h2>Tools you'll need</h2><ul>${tools}</ul>` : ''}
${sections}
<h2>Before you build: know the law</h2>
<p>Configuration details — barrel length, magazine capacity, regulated features, and NFA items — are governed by your state. Review your <a href="/laws/">state firearm laws</a> first, then verify any build in the <a href="/">interactive compliance tool</a>.</p>
`;
  return { gslug, html: shell({
    title, description, canonical, head: ld.map(jsonld).join('\n'),
    crumbs: [{ name: 'Home', url: '/' }, { name: 'Build Guides', url: '/guides/' }, { name: g.title }],
    body,
  }) };
}

function guidesHub(guideSlugs) {
  const canonical = `${BASE}/guides/`;
  const title = 'Firearm Build Guides — AR-15, Pistols, Shotgun & Precision Rifle | Chambered';
  const description = 'Step-by-step educational build guides: AR-15, striker-fired and 1911 pistols, pump shotgun, and bolt-action precision rifle — tools, safety, and assembly explained, with legal notes per state.';
  const cards = Object.entries(data.guides).map(([key, g]) => {
    const gs = guideSlugs[key];
    return `<div class="panel"><h3 style="margin-top:0"><a href="/guides/${attr(gs)}/">${esc(g.title)}</a></h3><p class="muted" style="margin-bottom:0">${esc((g.intro || '').slice(0, 180))}…</p></div>`;
  }).join('');
  const ld = {
    '@context': 'https://schema.org', '@type': 'CollectionPage',
    name: 'Firearm Build Guides', description, url: canonical,
  };
  const body = `
<h1>Firearm Build Guides</h1>
<p class="lead">Educational, step-by-step walkthroughs of how common firearm platforms are built and how they work — written for responsible owners. Each guide includes tools, safety procedure, and a legal note. Always verify configuration rules in your <a href="/laws/">state</a> first.</p>
${cards}
<h2>State firearm laws</h2>
<p>Building or configuring a firearm? Check the rules first: <a href="/laws/">Gun laws by state →</a></p>
`;
  return shell({
    title, description, canonical, head: jsonld(ld),
    crumbs: [{ name: 'Home', url: '/' }, { name: 'Build Guides' }],
    body,
  });
}

// ---------- write everything ----------
const written = [];
const urls = [{ loc: BASE + '/', priority: '1.0' }];

written.push(writeFile('laws/index.html', lawsHub()));
urls.push({ loc: BASE + '/laws/', priority: '0.9' });
for (const s of data.usStates) {
  written.push(writeFile(`laws/${stateSlug(s)}/index.html`, statePage(s)));
  urls.push({ loc: BASE + stateUrl(s), priority: '0.8' });
}

const guideSlugs = {};
for (const [key, g] of Object.entries(data.guides)) {
  const { gslug, html } = guidePage(key, g);
  guideSlugs[key] = gslug;
  written.push(writeFile(`guides/${gslug}/index.html`, html));
  urls.push({ loc: BASE + `/guides/${gslug}/`, priority: '0.7' });
}
written.push(writeFile('guides/index.html', guidesHub(guideSlugs)));
urls.push({ loc: BASE + '/guides/', priority: '0.8' });

// sitemap.xml
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc><changefreq>monthly</changefreq><priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`;
written.push(writeFile('sitemap.xml', sitemap));

// robots.txt
const robots = `User-agent: *
Allow: /

Sitemap: ${BASE}/sitemap.xml
`;
written.push(writeFile('robots.txt', robots));

console.log(`Generated ${written.length} files:`);
console.log(` - 1 laws hub, ${data.usStates.length} state pages`);
console.log(` - 1 guides hub, ${Object.keys(data.guides).length} guide pages`);
console.log(` - sitemap.xml (${urls.length} urls), robots.txt`);
