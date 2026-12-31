// NoAds for Reddit - runs in the Reddit app ("app" in package.json).
//
// Reddit's feed data is Swift and arrives on background threads, where a jinsb hook() is not called. So this works on
// the finished cells: when a list measures a cell that carries the "Ad" label, it is told the cell is 1 pt high.
// Nothing is hidden or removed, so a cell that is reused for an ordinary post is simply measured again.
// The name of Reddit's list class comes from RedditFilter (https://github.com/and101/RedditFilter).

const LIST = "_TtC8SliceKit18ListCollectionView";
const MEASURE = "preferredLayoutAttributesFittingAttributes:";
const hooked = {};              // cell class -> was it hooked
let measured = 0, collapsed = 0, probes = 0;

const words = () => String(pref("words") || "Ad, Promoted").toLowerCase().split(",").map(s => s.trim()).filter(s => s);
const probing = () => !!pref("probe") && probes < 25;
const textsIn = tree => [...tree.matchAll(/text = '([^'\n]*)'/g)].map(m => m[1]);

// The whole view tree is read with one message: walking it view by view would stall scrolling.
function read(cell) {
  const texts = textsIn(String(cell.recursiveDescription() || ""));
  // Only a label (or a part of one, as in "u/brand • Ad") that is exactly the word counts, not a title containing it.
  let parts = texts.flatMap(t => t.split(/[•·|]/));
  if (!texts.length) {          // text that is not in ordinary labels: what VoiceOver would read
    const card = cell.contentView().subviews()[0];
    parts = String((card && card.accessibilityLabel()) || cell.accessibilityLabel() || "").split(/[,•·|\n]/);
  }
  parts = parts.map(s => s.trim().toLowerCase());
  // Ads come from an account (u/brand). A community name means an ordinary post, even if its flair is "Ad".
  const community = parts.some(s => /^r\/\w+$/.test(s));
  return { ad: !community && words().some(w => parts.includes(w)), texts, parts };
}

function probe(name, r) {
  if (!probing()) return;
  probes++;
  log(`probe ${name}: ad=${r.ad} labels=${r.texts.length} short=${JSON.stringify(r.parts.filter(s => s && s.length <= 24).slice(0, 12))}`);
}

function measure(self, orig) {
  const attributes = orig();
  if (!pref("noads") || !attributes) return attributes;
  try {
    measured++;
    const r = read(self);
    probe("measured", r);
    if (r.ad) {
      self.setClipsToBounds_(true);
      attributes.setSize_([attributes.size()[0], 1]);
      collapsed++;
      if (collapsed <= 10 || collapsed % 50 === 0) log(`ad collapsed (${collapsed} of ${measured} measurements)`);
    }
  } catch (e) { log("cell not read: " + e); }
  return attributes;
}

// The classes of the cells are not known beforehand: they are learnt from the lists on screen.
function learn(list) {
  try {
    const cells = list.visibleCells() || [];
    for (const cell of cells) {
      const name = String(cell.class());
      if (!(name in hooked)) {
        hooked[name] = hook(name, MEASURE, measure);
        log(`cell class ${name}: ${hooked[name] ? "hooked" : "NOT hooked"}`);
        if (probing()) log(`layout ${String(list.collectionViewLayout().class())}`);
      }
      // Ads already on screen: ask the list to measure them again.
      const r = read(cell);
      probe("on screen", r);
      if (r.ad) cell.invalidateIntrinsicContentSize();
    }
    return cells.length;
  } catch (e) { log("list not read: " + e); return 0; }
}

// A list is empty when it appears, and its posts arrive over the network.
function learnSoon(list) {
  let tries = 0;
  const attempt = () => { if (!learn(list) && ++tries < 6) after(1.5, attempt); };
  after(0.7, attempt);
}

const found = !!cls(LIST);
log("NoAds for Reddit 0.3, list class " + (found ? "found" : "NOT found (Reddit has changed)"));
if (found) {
  hook(LIST, "didMoveToWindow", (self, orig) => { orig(); if (self.window()) learnSoon(self); });
  const again = () => { for (const list of views(LIST)) learnSoon(list); };
  again();
  onPrefs(() => { probes = 0; again(); });
}
