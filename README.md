# Manideep Aedulapuram portfolio

Static site, no build step. Open `index.html`, or upload the whole folder to GitHub Pages, Netlify or Vercel.

- `index.html`: content, layout and styles
- `assets/backgrounds.js`: the four animated backgrounds
- `assets/scroll-effects.js` and `.css`: scroll reveals, timelines and progress bar
- `assets/system-theme.css`: System light and dark styling
- `assets/resume.js`: resume viewer
- `assets/resume-data.js`: resume.pdf as Base64
- `assets/vendor/`: PDF.js 3.11.174 (Apache 2.0)

## Updating the resume
Replace `resume.pdf`, then rebuild the embedded copy:

    python3 -c "import base64;open('assets/resume-data.js','w').write('window.RESUME_B64=\"'+base64.b64encode(open('resume.pdf','rb').read()).decode()+'\";\n')"

Then edit the text version inside `<div id="r-text">` in `index.html` to match.
