# Simon's Library

A static site listing movies and TV shows Simon owns. Each title links to IMDb. Visitors can search the shelves and leave viewing suggestions.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Update the collection

Edit `library.json`:

- `titles` — add a movie or TV show with year, IMDb id, and service badges
- `rtUrl`, `tomatometer`, `audienceScore` — Rotten Tomatoes page and scores; use `null` when a score is unavailable
- `mustWatch` — set to `true` to show the Must-Watch flag
- `interests` — add or change the interests shown above the suggestions box
- `profilePhoto` — path to the header photo; the photo stays hidden until that file exists
- `profileCaption` — short caption under the header photo

No build step is required.

## GitHub Pages

This site is plain HTML, CSS, and JavaScript, so it can be published from the repository root on GitHub Pages.

All site paths are relative, so the pages work when served from `https://baystreamedia.github.io/simons-library/`.

Suggestions use a GitHub issue fallback at `https://github.com/baystreamedia/simons-library/issues/new`.
