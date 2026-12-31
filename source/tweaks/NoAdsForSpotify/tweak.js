// NoAds for Spotify 0.1 | jinsb 2.x | unofficial, experimental
(function () {
  'use strict';
  const hosts = new Set([
    'audio-ads.spotify.com', 'audio-ads-fa.spotify.com', 'audio-ads-sp.spotify.com',
    'ads-fa.spotify.com', 'ads.spotify.com', 'ads-sp.spotify.com',
    'pubads.g.doubleclick.net', 'googleads.g.doubleclick.net',
    'securepubads.g.doubleclick.net', 'pagead2.googlesyndication.com'
  ]);
  let enabled = true, block = true, mute = false, debug = false, label = '';
  let seen = 0, blocked = 0, blockedTimes = [], tripped = false;
  let owned = false, since = 0, hold = false, stop = null, status = '';
  const say = msg => { if (debug) log('[Spotify] ' + msg); };
  function report(msg) {
    if (status !== msg) { status = msg; say(msg); }
  }
  function resume(task, orig) {
    if (!enabled || !block || tripped) return orig();
    try {
      seen++;
      if (seen === 1 || seen % 100 === 0) say('Tasks seen ' + seen + ', filtered ' + blocked);
      const req = task.currentRequest();
      const url = req && req.URL();
      const host = url && url.host();
      if (typeof host === 'string' && hosts.has(host.toLowerCase().replace(/\.$/, ''))) {
        const now = Date.now();
        blockedTimes = blockedTimes.filter(t => now - t < 10000);
        // Avoid sustaining a retry loop if the player requires an ad response.
        if (blockedTimes.length >= 6) {
          tripped = true;
          say('Filter paused after repeated requests. Toggle the filter to reset.');
        } else {
          task.cancel();
          blockedTimes.push(now);
          blocked++;
          say('Filtered ' + blocked + ' of ' + seen);
          return;
        }
      }
    } catch (_) { report('Request unavailable. Passing through.'); }
    return orig();
  }

  function ad(info) {
    if (!info || typeof info !== 'object') return false;
    let marker = false, title = '', artist = '', duration = 0;
    for (const key of Object.keys(info)) {
      const k = key.toLowerCase();
      const v = info[key];
      if (k === 'playbackduration' || k === 'mpmediaitempropertyplaybackduration') duration = Number(v);
      if (typeof v !== 'string') continue;
      const s = v.trim().toLowerCase();
      if (/^spotify:(track|episode|local|chapter):/.test(s)) return false;
      if (/^spotify:ad:[a-z0-9_-]+$/.test(s)) marker = true;
      if (k === 'title' || k === 'mpmediaitempropertytitle') title = s;
      if (k === 'artist' || k === 'mpmediaitempropertyartist') artist = s;
    }
    if (marker) return true;
    if (duration > 65) return false;
    function match(s) {
      const bare = s.replace(/\s*[•·-]\s*\d+\s+of\s+\d+$/, '').trim();
      return bare === 'advertisement' || bare === 'spotify advertisement' ||
             (label.length >= 2 && bare === label);
    }
    return match(artist) || (match(title) && (!artist || artist === 'spotify' || (duration > 0 && duration <= 65)));
  }

  function session() { return cls('AVAudioSession').sharedInstance(); }
  function release() {
    if (!owned) return;
    try {
      const s = session();
      if (s.isOutputMuted()) s.call('setOutputMuted:error:', false, null);
      if (s.isOutputMuted()) throw Error('still muted');
      owned = false;
      say('Mute released');
    } catch (_) { report('Could not restore audio. Reopen Spotify if needed.'); }
  }
  function tick() {
    if (!enabled || !mute) { release(); return; }
    try {
      const state = cls('UIApplication').sharedApplication().applicationState();
      if (state !== 0) { release(); report('Waiting for foreground'); return; }
      const info = cls('MPNowPlayingInfoCenter').defaultCenter().nowPlayingInfo();
      if (!ad(info)) {
        hold = false;
        release();
        if (!owned) report(info ? 'No ad marker' : 'No metadata');
        return;
      }
      if (hold) { release(); return; }
      const s = session();
      const current = s.isOutputMuted();
      if (owned) {
        if (!current) { owned = false; hold = true; report('External unmute respected'); }
        else if (Date.now() - since >= 65000) { hold = true; release(); report('Mute time limit'); }
        return;
      }
      if (current !== 0 && current !== false) { hold = true; report('Already muted or unavailable'); return; }
      const ok = s.call('setOutputMuted:error:', true, null);
      owned = !!ok;
      since = Date.now();
      if (!owned) owned = !!s.isOutputMuted();
      if (!owned) hold = true;
      report(owned ? 'Ad muted' : 'Session mute unavailable');
    } catch (_) {
      release();
      report('Audio or metadata unavailable');
    }
  }
  function configure() {
    const previous = block;
    debug = !!pref('debug');
    block = !!pref('block');
    mute = !!pref('mute');
    label = String(pref('label') || '').trim().toLowerCase();
    if (!previous && block) { tripped = false; blockedTimes = []; }
    say('Tasks seen ' + seen + ', filtered ' + blocked + (tripped ? ', filter paused' : ''));
    if (!enabled || !mute) {
      if (stop) stop();
      stop = null;
      hold = false;
      release();
    } else {
      if (!stop) stop = every(0.8, tick);
      tick();
    }
  }
  onSwitch(on => { enabled = !!on; configure(); });
  onPrefs(configure);
  configure();
  try {
    if (hook('NSURLSessionTask', 'resume', resume) === false) say('Task filter unavailable');
  } catch (_) { say('Task filter unavailable'); }
})();
