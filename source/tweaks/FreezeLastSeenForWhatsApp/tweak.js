// Freeze Last Seen for WhatsApp - runs in the WhatsApp app ("app" in package.json).
//
// WhatsApp reports "available" and "unavailable" to its server through one method. While the switch is on that method
// does nothing, on every thread, so the server hears neither. always() needs no code of jinsb during the call: it stays
// in place when jinsb stops, and ends when WhatsApp is closed.
// The idea comes from BetterW (https://github.com/pr0crustes/BetterW). Nothing about chats or contacts is read or logged.

const parts = {
  freeze: ["XMPPPresenceControllerMain", "reallySendPresenceWithNickname:presence:"],
  typing: ["XMPPPresenceControllerMain", "reportChatState:forJID:needsChatStateUpdate:isMetaAIMentioned:mentionedAgentJID:"],
};
const turns = {}, there = {};
for (const key in parts) {
  const [name, sel] = parts[key], c = cls(name);
  there[key] = !!c && !!c.instancesRespondToSelector_(sel);
  log(`${key}: ${there[key] ? "the method is there" : "NOT in this WhatsApp version, the switch does nothing"}`);
}
function apply() {
  for (const key in parts) {
    if (!there[key]) continue;
    const on = !!pref(key);
    if (turns[key]) turns[key](on); else if (on) turns[key] = always(parts[key][0], parts[key][1], 0);      // untouched until first switched on
    log(`${key} is ${on ? "ON" : "off"}`);
  }
}
apply();
onPrefs(apply);
log("Freeze Last Seen for WhatsApp 0.1 started");
