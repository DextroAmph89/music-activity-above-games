// @description Shows the song you're listening to (YouTube Music via Pear Desktop, or Spotify) above the game you're playing on your Discord profile
// @version 2.3.0
// @author cenci
// @permissions hooks
// @gateway-send 3
/**
 * Music Activity Above Games
 *
 * What it's for:
 *   Your Discord profile shows the song you're listening to as "Listening to ...":
 *   YouTube Music through Pear Desktop's Discord Rich Presence plugin
 *   (github.com/pear-devs/pear-desktop), or Spotify through Discord's Spotify
 *   connection. When you're also in a game, Discord always draws the game on top
 *   and the song underneath. This plugin moves the song above the game, with both
 *   still showing.
 *
 * How it works:
 *   Discord's apps sort your activities by type when they draw your profile, and
 *   games (Playing) rank above Listening. Competing ranks above Playing and doesn't
 *   count as a second game, so changing the song's type from Listening to Competing
 *   puts it first. Phoenix sends your activities to Discord in a presence update
 *   (gateway opcode 3); this plugin edits the song's type in that update just before
 *   it goes out. Nothing else in the update is changed.
 *
 * What people see:
 *   "Competing in YouTube Music" (or Spotify) with the song, artist, album art and
 *   timer, above "Playing <your game>".
 *
 * Needs:
 *   Discord Phoenix (desktop) with Sunbird. For YouTube Music: Pear Desktop with its
 *   Discord Rich Presence plugin on. For Spotify: Discord's Spotify connection, and
 *   "Apply to" set to "Any music app".
 */
"use strict";
(() => {
  // plugins/music-activity-above-games/src/index.ts
  var PLAYING = 0;
  var LISTENING = 2;
  var WATCHING = 3;
  var COMPETING = 5;
  var TYPE_FOR_MODE = {
    competing: COMPETING,
    watching: WATCHING,
    playing: PLAYING
  };
  var PEAR_GITHUB = "https://github.com/pear-devs/pear-desktop";
  var settings = phoenix.settings.define({
    pearGitHub: {
      type: "button",
      title: "Open Pear Desktop on GitHub",
      description: `${PEAR_GITHUB}, the YouTube Music desktop app this plugin is made for`,
      onPress() {
        try {
          if (phoenix.ui.openUrl) {
            phoenix.ui.openUrl(PEAR_GITHUB);
            return;
          }
        } catch {
        }
        phoenix.ui.copy(PEAR_GITHUB);
        phoenix.ui.toast("Pear Desktop's GitHub link copied to the clipboard");
      }
    },
    mode: {
      type: "select",
      title: "Show the song as",
      description: "Competing: the song shows above your game with an elapsed timer. Watching: the song shows below your game with a progress bar. Playing: the song takes your game's place and the game is hidden. Listening: Discord's normal card with a progress bar, below your game.",
      options: [
        { value: "competing", label: "Competing: above the game" },
        { value: "watching", label: "Watching: below the game" },
        { value: "playing", label: "Playing: replaces the game" },
        { value: "off", label: "Listening: Discord's default, below the game" }
      ],
      default: "competing"
    },
    scope: {
      type: "select",
      title: "Apply to",
      description: "YouTube Music only: changes just Pear Desktop's activity. Any music app: also changes Spotify and other apps that show as Listening.",
      options: [
        { value: "youtube-music", label: "YouTube Music only (Pear Desktop)" },
        { value: "all", label: "Any music app (Spotify too)" }
      ],
      default: "youtube-music"
    },
    whenPaused: {
      type: "switch",
      title: "Keep it while paused",
      description: "On: a paused song keeps its spot with a pause icon and a 0:00 timer. Off: a paused song goes back to a normal Listening card below your game.",
      default: false
    }
  });
  var isYouTubeMusic = (activity) => typeof activity.name === "string" && activity.name.toLowerCase().includes("youtube music");
  var isPlaying = (activity) => typeof activity.timestamps?.end === "number";
  var shouldChange = (activity) => activity.type === LISTENING && (settings.scope === "all" || isYouTubeMusic(activity)) && (settings.whenPaused || isPlaying(activity));
  phoenix.gateway.onSend(3, (payload) => {
    const type = TYPE_FOR_MODE[settings.mode];
    const activities = payload.activities;
    if (type === void 0 || !Array.isArray(activities) || !activities.some(shouldChange)) return;
    payload.activities = activities.map(
      (activity) => shouldChange(activity) ? { ...activity, type } : activity
    );
    return payload;
  });
})();