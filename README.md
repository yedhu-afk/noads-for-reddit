# NoAds for Reddit and Instagram

Two experimental [jinsb](https://github.com/34306/jinsb) tweaks that hide ads in the Reddit and Instagram apps.
Unofficial: not connected to Reddit, Instagram or jinsb.

## Install

You need jinsb 2.0 and the normal Reddit or Instagram app.

1. In jinsb, open **Sources**, tap **+** and add `https://yedhu-afk.github.io/noads-for-reddit/`
2. Open the source and install **NoAds for Reddit** or **NoAds for Instagram**.
3. On the **Log** tab, tap **Inject** (once each time you start jinsb).
4. Open the app. Then in jinsb open **Apps**, choose the app and tap **Inject**.
5. In Instagram, pull down to refresh the feed.

Inject again after the app has been fully closed. Keep jinsb open in the background: if iOS puts it to sleep, ads can
appear until you open it again.

## What works

**Reddit (0.3):** an earlier version, 0.1, was confirmed on one iPhone, on iOS 27.0.1, in the main feed with Reddit in
English. 0.3 itself has not been confirmed on an iPhone yet. Ads also show in comments; search and the full-screen
viewer have not been tested.

**Instagram (0.1, beta):** a test build with the same filter was tried briefly on one iPhone, on iOS 27.0.1, in the main
feed. This release has not been confirmed on an iPhone yet. It leaves out sponsored posts only: suggested posts stay.
Stories, Reels and Explore have not been tested.

An update of either app can break its tweak.

If Reddit isn't in English, open the Reddit tweak's settings and change **Ad label** to the word shown on ads.

## How it works

When Reddit measures a post in a list, the tweak reads the post's labels. If one is exactly "Ad" and the post doesn't
come from a community, it tells the list that the post is 1 point high.

Instagram's list hands its new items on as an array. The tweak has the app leave out the items that Instagram itself
marks as ads.

Neither tweak sends anything over the network.

## Reporting a problem

Turn on **Write details to the log**, scroll past the ad, then share the log from jinsb's **Log** tab. **Read it before
you post it:** it can include short pieces of text from your feed and the names of apps you injected. Turn the setting
off again afterwards.

## Building

    node tests/tweak.test.js
    node tests/instagram.test.js
    path/to/jinsb/tools/make_source.py source -o docs

`docs` is what GitHub Pages serves.

## Credits

- [34306/jinsb](https://github.com/34306/jinsb), which runs the tweak
- [and101/RedditFilter](https://github.com/and101/RedditFilter) (MIT), where the name of Reddit's list class comes from
- [SCInsta](https://github.com/SoCuul/SCInsta) and [IGAdBlock](https://github.com/iCrazeiOS/IGAdBlock), where the names
  of Instagram's classes come from

MIT licence, see [LICENSE](LICENSE).
