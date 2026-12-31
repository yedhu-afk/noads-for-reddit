# NoAds for Reddit

An experimental [jinsb](https://github.com/34306/jinsb) tweak that collapses ads in the Reddit app's feed.
Unofficial: not connected to Reddit or to jinsb.

## Install

You need jinsb 2.0 and the Reddit app.

1. In jinsb, open **Sources**, tap **+** and add `https://yedhu-afk.github.io/noads-for-reddit/`
2. Open the source and install **NoAds for Reddit**.
3. On the **Log** tab, tap **Inject** (once each time you start jinsb).
4. Open Reddit. Then in jinsb open **Apps** → **Reddit** and tap **Inject**.

Inject again after Reddit has been fully closed. Keep jinsb open in the background: if iOS puts it to sleep, ads can
appear until you open it again.

## What works

Version 0.3 was confirmed on one iPhone, on iOS 27.0.1, in the main feed with Reddit in English. Ads in comments,
search and the full-screen viewer have not been tested. A Reddit update can break it.

If Reddit isn't in English, open the tweak's settings and change **Ad label** to the word shown on ads.

## How it works

When Reddit measures a post in a list, the tweak reads the post's labels. If one is exactly "Ad" and the post doesn't
come from a community, it tells the list that the post is 1 point high. It sends nothing over the network.

## Reporting a problem

Turn on **Write details to the log**, scroll past the ad, then share the log from jinsb's **Log** tab. **Read it before
you post it:** it can include short pieces of text from your feed and the names of apps you injected. Turn the setting
off again afterwards.

## Building

    node tests/tweak.test.js
    path/to/jinsb/tools/make_source.py source -o docs

`docs` is what GitHub Pages serves.

## Credits

- [34306/jinsb](https://github.com/34306/jinsb), which runs the tweak
- [and101/RedditFilter](https://github.com/and101/RedditFilter) (MIT), where the name of Reddit's list class comes from

MIT licence, see [LICENSE](LICENSE).
