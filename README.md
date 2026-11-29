# Lesezeit

A small, free German graded-reader app: short illustrated stories from A1 to B2, tap-to-translate words with gender colours, plurals and memory hooks, grammar notes with practice, and spaced-repetition review. Progress syncs through each reader's own Google Drive (hidden app-data folder).

- Live: https://suhridsaha.github.io/Lesezeit/
- New stories: four (A1, A2, B1, B2) every three days, added with `node tools/add_story.mjs story.json …`, which validates every story before writing `stories/<id>.json`, `stories/<id>.svg` and `stories/index.json`.
- Stories are only ever added, never removed.
