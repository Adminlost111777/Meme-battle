# Adding a Unity game

1. In Unity, switch the platform to **Web** (called WebGL in older versions) and build.
2. Make a folder here. Its name becomes the web address, so use small letters, numbers and dashes: `games/my-game/`.
3. Copy the whole build into `games/my-game/unity/`, so that `games/my-game/unity/index.html` exists.
4. Put a few pictures in `games/my-game/screenshots/`. They show in name order, and the first one is the cover.
5. Add `games/my-game/game.json`. Only `title` is required; copy `meme-battle/game.json` to see the rest.
   Add `"width": 960, "height": 600` if the game isn't 16:9.
6. Restart the server. The game appears on Home and Play Games by itself.

Gzip and Brotli compression in Unity's Publishing Settings both work. Brotli needs https (or your own computer).
