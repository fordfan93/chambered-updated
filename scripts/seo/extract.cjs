'use strict';
// Extracts JS data literals from index.html so the static SEO pages are
// generated from the SAME source of truth as the app (no data duplication/drift).
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const INDEX = path.join(__dirname, '..', '..', 'index.html');

// Read a balanced [...] or {...} literal that follows `const NAME =`.
// Tracks string/escape state so brackets inside strings are ignored.
function sliceLiteral(src, name) {
  const re = new RegExp('const\\s+' + name + '\\s*=\\s*');
  const m = re.exec(src);
  if (!m) throw new Error('literal not found: ' + name);
  let i = m.index + m[0].length;
  const open = src[i];
  if (open !== '[' && open !== '{') throw new Error('unexpected start for ' + name + ': ' + open);
  const close = open === '[' ? ']' : '}';
  let depth = 0, str = null, esc = false;
  for (; i < src.length; i++) {
    const c = src[i];
    if (str) {
      if (esc) { esc = false; continue; }
      if (c === '\\') { esc = true; continue; }
      if (c === str) str = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { str = c; continue; }
    if (c === open) depth++;
    else if (c === close) { depth--; if (depth === 0) return src.slice(m.index + m[0].length, i + 1); }
  }
  throw new Error('unbalanced literal: ' + name);
}

function evalLiteral(literal) {
  return vm.runInNewContext('(' + literal + ')', {});
}

function stringConst(src, name) {
  const re = new RegExp("const\\s+" + name + "\\s*=\\s*'([^']*)'");
  const m = re.exec(src);
  return m ? m[1] : null;
}

function load() {
  const src = fs.readFileSync(INDEX, 'utf8');
  const get = (n) => evalLiteral(sliceLiteral(src, n));
  return {
    usStates: get('usStates'),
    stateOfficialUrls: get('stateOfficialUrls'),
    stateFormPortals: get('STATE_FORM_PORTALS'),
    magLimit: get('MAG_LIMIT_STATES'),
    awBuild: get('AW_BUILD_STATES'),
    awFeature: get('AW_FEATURE_STATES'),
    suppressorBan: get('SUPPRESSOR_BAN_STATES'),
    lawTopics: get('LAW_TOPICS'),
    fedResources: get('FED_RESOURCES'),
    atfSrc: stringConst(src, 'ATF_SRC'),
    atfLawsHub: stringConst(src, 'ATF_LAWS_HUB'),
    guides: {
      ar15: get('BUILD_GUIDE'),
      pistol9: get('PISTOL_9_GUIDE'),
      pistol45: get('PISTOL_45_GUIDE'),
      pistol1911: get('PISTOL_1911_GUIDE'),
      shotgun: get('SHOTGUN_GUIDE'),
      precision: get('PRECISION_GUIDE'),
    },
  };
}

module.exports = { load, sliceLiteral, evalLiteral };
