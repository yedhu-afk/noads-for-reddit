// Runs tweak.js against stand-ins for jinsb's script functions. It checks the tweak's logic, not Reddit or jinsb.
const fs = require("fs"), vm = require("vm"), assert = require("assert"), path = require("path");
const code = fs.readFileSync(path.join(__dirname, "../source/tweaks/NoAdsForReddit/tweak.js"), "utf8");
function world(cells, prefs = {}, hasList = true) {
  const hooks = {}, logs = [], timers = [];
  const P = { noads: true, words: "Ad, Promoted", probe: true, ...prefs };
  const list = { visibleCells: () => cells, window: () => ({}), collectionViewLayout: () => ({ class: () => "Layout" }) };
  vm.runInNewContext(code, { log: s => logs.push(s), pref: k => P[k], onPrefs() {}, after: (s, f) => timers.push(f),
    cls: () => hasList ? {} : null, views: () => [list],
    hook: (c, s, f) => { hooks[c + " " + s] = f; return true; } });
  let n = 0; while (timers.length) { assert(++n < 50, "timers never end"); timers.shift()(); }
  return { hooks, logs };
}
function cell(texts, label = "") {
  const c = { clipped: false, again: 0, class: () => "App.Cell", recursiveDescription: () => texts.map(t => `<UILabel: 0x1; text = '${t}'; x>`).join("\n"),
    contentView: () => ({ subviews: () => [{ accessibilityLabel: () => label }] }), accessibilityLabel: () => null,
    setClipsToBounds_: v => { c.clipped = v; }, invalidateIntrinsicContentSize: () => { c.again++; } };
  return c;
}
function height(c, prefs) {
  const w = world([c], prefs), a = { s: [390, 500], size() { return this.s; }, setSize_(s) { this.s = s; } };
  assert.strictEqual(w.hooks["App.Cell preferredLayoutAttributesFittingAttributes:"](c, () => a), a);
  assert(!w.logs.some(l => /not read/.test(l)), w.logs.join("\n"));
  return a.s[1];
}
assert.equal(height(cell(["u/brand", "Promoted", "Buy"])), 1);
assert.equal(height(cell(["u/brand • Promoted", "Buy"])), 1);
assert.equal(height(cell(["r/jobs", "I got hired, promoted, and fired"])), 500);
assert.equal(height(cell(["r/chess", "Pawn promoted to queen"])), 500);
assert.equal(height(cell([], "u/brand, Promoted, Buy")), 1);
assert.equal(height(cell(["Promoted"]), { noads: false }), 500);
assert.equal(height(cell(["Gesponsert"]), { words: "Promoted, Gesponsert" }), 1);
// labels as they appear in the real app (jinsb log, 31 Dec 2026)
assert.equal(height(cell(["u/Azure", "Ad", "Some title", "azure.microsoft.com", "Sign Up", "Vote", "0"])), 1);
assert.equal(height(cell(["u/Commvault", "Ad", "Some title", "commvault.com", "Learn More", "Vote", "0"])), 1);
assert.equal(height(cell(["r/jailbreak", "9h", "Some title", "27", "7"])), 500);
assert.equal(height(cell(["r/marketing", "1d", "Ad", "Rate this", "5"])), 500);   // flair "Ad"
assert.equal(height(cell(["u/someone", "2h", "Is this an ad", "5"])), 500);
const onScreen = cell(["Promoted"]), post = cell(["Hello"]); world([onScreen, post]);
assert(onScreen.again > 0 && post.again === 0);
world([]);                                   // an empty list stops retrying
assert(world([], {}, false).logs[0].includes("NOT found"));
console.log("all checks passed");
