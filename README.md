# Screenshot YouTube (fork)

A Chrome extension that takes a screenshot of any YouTube video with one click.

![Speed buttons and camera control on the YouTube player](_dev/player-controls.png)

This is a fork of [FutureMillennium/Screenshot-YouTube](https://github.com/FutureMillennium/Screenshot-YouTube) by [Zdeněk Gromnica (FutureMillennium)](http://futuremillennium.com/). The original extension is also on the [Chrome Web Store](https://chrome.google.com/webstore/detail/screenshot-youtube/gjoijpfmdhbjkkgnmahganhoinjjpohk). Consider supporting the original author on [Patreon](https://www.patreon.com/FutureMillennium).

Current version: **3.1.0**

## Changes in this fork

- **JPEG by default.** Screenshots are saved as `.jpg` files. PNG and WebP remain available in the options page.
- **Camera icon.** The player control is a centered camera icon, not a “Screenshot” text label.
- **Filenames.** `{video title} {timestamp}.{ext}` — for example `Never Gonna Give You Up 03-45.jpg`. Titles come from the YouTube player API. Illegal filename characters are stripped. The word `screenshot` is not in the name.
- **Speed buttons.** Optional controls are `1x`, `1.25x`, `1.5x`, and `2x` (shortcuts `Q` `A` `S` `W`). Changing speed with these buttons updates YouTube’s playback speed setting, and changing YouTube’s setting updates the buttons.
- **Hide extra controls.** A `>` button to the left of the speed buttons hides the speed and screenshot buttons. `<` shows them again. That choice is remembered.
- **Stays on the player.** The camera control is re-attached after YouTube’s in-page navigation. Options apply without refreshing the tab.
- **Save to file** is the default (copy to clipboard, or both, still available).

## Original features

- One-click screenshot of the current video frame
- Save to file, copy to clipboard, or both
- Optional `P` keyboard shortcut to capture
- Optional playback-rate buttons

## Load unpacked

1. Open `chrome://extensions`
2. Enable Developer mode
3. Click **Load unpacked** and select the `extension` folder
