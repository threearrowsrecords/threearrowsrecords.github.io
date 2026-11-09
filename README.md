# Three Arrows Records

Plain HTML + CSS + a few lines of JavaScript. No frameworks, no build step,
no tracking, no cookies, no outside fonts. Hosted on GitHub Pages.

```
index.html              the home page (flag + label tree + footer)
style.css               all the styling, shared by every page
site.js                 the tiny script that opens/closes tree nodes and lyrics
bands/_template/        copy this folder for each new band
.nojekyll               tells GitHub Pages to serve files as-is (leave it alone)
```

## How to add a new band

1. **Copy the template folder.**
   Duplicate `bands/_template` and rename the copy to the band's name in
   lowercase with dashes instead of spaces, e.g. `bands/curb-rats`.
   In Terminal, from this folder:

   ```
   cp -R bands/_template bands/curb-rats
   ```

2. **Drop in the files.** Put these into the new folder:
   - the cover art, named exactly `cover.jpg`
   - the songs, named `01.mp3`, `02.mp3`, `03.mp3`, ... in track order

   Keep file names lowercase with no spaces. GitHub Pages is case-sensitive:
   `Cover.JPG` is not the same as `cover.jpg`.

3. **Edit the names.** Open `bands/curb-rats/index.html` in any text editor and
   change everything marked `EDIT:`:
   - `BAND NAME` (appears twice: in `<title>` and in `<h1>`)
   - `RELEASE TITLE` and the imprint name
   - each track title, its mp3 file name, and its lyrics

   For more tracks, copy a whole `<li class="track"> ... </li>` block. Give each
   one a new number in **both** places it appears (`aria-controls="lyrics-4"` and
   `id="lyrics-4"`) — those two must match or the lyrics won't open.
   For fewer tracks, delete the extra blocks.

4. **Add a link in the tree.** Open `index.html`, find the `BANDS` node under
   the right imprint (cassette or vinyl), and add a line like this:

   ```html
   <li><a class="leaf" href="bands/curb-rats/index.html">CURB RATS</a></li>
   ```

   Delete the `(nothing here yet)` line the first time you add a band there.

5. **Check it, then publish.** Double-click `index.html` to open it in your
   browser and click through. Then commit and push:

   ```
   git add .
   git commit -m "Add Curb Rats"
   git push
   ```

## Putting it on GitHub Pages (first time only)

1. Make a new repository on github.com (empty, no README).
2. In Terminal, from this folder, run the two commands GitHub shows you under
   "push an existing repository" (`git remote add origin ...` and `git push -u origin main`).
3. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   pick `main` and `/ (root)`, save. The site appears at the address shown there
   after a minute or two.

## Notes

- Big audio files: GitHub warns at 50 MB per file and refuses over 100 MB.
  A normal 320 kbps mp3 song is well under that. A whole repo over ~1 GB is
  discouraged, so keep an eye on it as the catalog grows.
- Change the contact email in the footer of `index.html` (search for `you@example.com`).
