// NoAds for Instagram - runs in the Instagram app ("app" in package.json).
//
// Instagram's lists are IGListKit lists. The list hands its new items on as an array, and filter() lets Instagram
// itself take the ads out of that array, on whatever thread that happens.
// The log gets class and method names, counts and yes/no answers, never text from a post.
// Class names come from SCInsta (https://github.com/SoCuul/SCInsta) and IGAdBlock (https://github.com/iCrazeiOS/IGAdBlock).

let lines = 0;
const say = text => { if (lines < 200) { lines++; log(text); } };

// CAST(SELF, "NSString") is the item's description. SELF.anything would end the app at an item that is a plain Swift object.
const is = name => `CAST(SELF, "NSString") BEGINSWITH "<${name}"`;
const stays = `NOT (${is("IGAdItem")}) AND (NOT (${is("IGMedia:")}) OR SELF.isSponsored == NO)`;

const PLACES = [
  ["IGListAdapter", "_generateTransitionDataWithObjects:dataSource:"],
  ["IGListAdapter", "_updateObjects:dataSource:"],
];
const has = (name, sel) => { try { const c = cls(name); return !!c && !!c.instancesRespondToSelector_(sel); } catch (e) { say(`${name} ${sel}: ${e}`); return false; } };
const turns = [];
for (const [name, sel] of PLACES) {
  const there = has(name, sel);
  say(`place ${name} ${sel}: ${there ? "there" : "NOT in this version"}`);
  if (there) turns.push(filter(name, sel, 0, stays));
}

const LISTS = "objectsForListAdapter:", FEED = "IGMainFeedListAdapterDataSource";
const className = o => o && typeof o === "object" && o.__h ? String(o.class()) : typeof o;
const isAd = item => {
  const name = className(item);
  if (/(^|\.)IGAdItem$/.test(name)) return true;
  try { return name === "IGMedia" && !!item.isSponsored(); } catch (e) { return false; }
};
// Only when no place above exists: the feed's own answer is changed here instead.
if (!turns.length && cls(FEED)) {
  say("using the feed's data source instead");
  hook(FEED, LISTS, (self, orig) => {
    const items = orig();
    if (!pref("noads") || !Array.isArray(items)) return;
    try { const kept = items.filter(i => !isAd(i)); if (kept.length < items.length) { say(`left out ${items.length - kept.length}`); return kept; } }
    catch (e) { say("list not read: " + e); }
  });
}

const apply = () => { const on = !!pref("noads"); for (const turn of turns) turn(on); say("hiding ads is " + (on ? "on" : "off")); };
apply();
onPrefs(apply);
say(`NoAds for Instagram 0.1 started, ${turns.length} filters`);

// With "Write details to the log" on: what the feed on screen consists of now. Each step is logged before it runs, so the log shows where it ended.
let adapter = null, checks = 0, last = "";
const begins = {};
function findFeed() {
  for (const list of views("UICollectionView")) {
    try {
      const a = list.dataSource();
      if (!a || !a.__h || !a.respondsToSelector_("dataSource") || !a.respondsToSelector_("objects")) continue;
      const source = a.dataSource();
      if (className(source) === FEED) { say("feed found, list class " + className(a)); return a; }
    } catch (e) { say("view skipped"); }
  }
  return null;
}
function check() {
  checks++;
  if (!adapter) { say(`check ${checks}: looking for the feed`); adapter = findFeed(); if (!adapter) return; }
  const items = adapter.objects() || [], count = {};
  for (const item of items) {
    const name = className(item), key = name + (isAd(item) ? " [AD]" : "");
    count[key] = (count[key] || 0) + 1;
    if (!begins[name] && item && item.__h) { begins[name] = true; say(`${name} describes itself as ${(/^<?[\w.]+:?/.exec(String(item.description())) || ["something else"])[0].slice(0, 60)}`); }
  }
  const line = Object.keys(count).map(k => `${count[k]}x ${k}`).join(", ") || "empty";
  if (line !== last) { last = line; say(`check ${checks}: feed has ${line}`); }
}
const stop = every(8, () => { if (!pref("probe")) return; if (checks >= 15) { stop(); say("checks finished"); return; } try { check(); } catch (e) { say("check failed: " + e); } });

// Without a place to filter, the next version needs the names of the methods that take a list.
if (!turns.length && pref("probe")) after(3, () => {
  for (const name of ["IGListAdapter", FEED]) try {
    const found = String(cls(name)._shortMethodDescription()).split("\n").filter(l => /objects|items|transition/i.test(l) && /:\(/.test(l));
    say(`list methods of ${name}: ${found.length}`);
    for (const l of found.slice(0, 40)) say("   " + l.trim().split("(0x")[0].trim().slice(0, 200));
  } catch (e) { say(`methods of ${name} not read: ${e}`); }
});
