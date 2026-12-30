/* In-page resume viewer: PDF.js rendering of the embedded PDF, with an HTML text version as fallback. */
(() => {
  const $ = id => document.getElementById(id);
  const dialog = $('resume-dialog');
  if (!dialog || !dialog.showModal) return;      // old browser: the plain resume.pdf link still works

  const FILE = 'Manideep Aedulapuram Resume.pdf';
  const bytes = () => Uint8Array.from(atob(window.RESUME_B64), c => c.charCodeAt(0));
  const say = msg => { $('r-status').textContent = msg; };
  let rendered = false, opener = null, downloads = null;

  // Inside Claude, saving a file goes through the viewer's downloads feature.
  if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { downloads = d; }).catch(() => {});
  else $('r-newtab').hidden = false;             // new tabs are only offered on a normal web host

  function view(name) {
    $('r-pdf').hidden = name !== 'pdf';
    $('r-text').hidden = name !== 'text';
    dialog.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === name));
  }
  const load = src => new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => { s.remove(); fail(new Error('Could not load ' + src)); };
    document.head.appendChild(s);
  });

  async function render() {
    if (rendered) return;
    rendered = true;
    const box = $('r-pdf');
    box.textContent = 'Loading the PDF…';
    try {
      // The worker is loaded as a normal script so PDF.js runs on the main thread (works on file:// and sandboxes).
      await load('assets/vendor/pdf.worker.min.js');
      await load('assets/vendor/pdf.min.js');
      const doc = await pdfjsLib.getDocument({ data: bytes(), isEvalSupported: false }).promise;
      const pages = [];
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        const vp = page.getViewport({ scale: 2 });
        const c = document.createElement('canvas');
        c.width = vp.width; c.height = vp.height;
        c.setAttribute('role', 'img');
        c.setAttribute('aria-label', 'Resume page ' + n + '. The text version has the same content.');
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        pages.push(c);
      }
      box.replaceChildren(...pages);
    } catch (e) {
      console.warn(e);
      rendered = false;
      view('text');
      say('The PDF preview is not available here, so the text version is shown.');
    }
  }

  document.querySelectorAll('[data-resume]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    opener = a; say('');
    const start = innerWidth < 600 ? 'text' : 'pdf';   // a full A4 page is too small to read on a phone
    view(start);
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden';
    if (start === 'pdf') render();
  }));
  dialog.addEventListener('close', () => { document.documentElement.style.overflow = ''; if (opener) opener.focus(); });
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });   // backdrop
  $('r-close').onclick = () => dialog.close();
  dialog.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { view(b.dataset.view); if (b.dataset.view === 'pdf') render(); });

  $('r-download').onclick = async () => {
    try {
      const blob = new Blob([bytes()], { type: 'application/pdf' });
      if (downloads) { await downloads.save({ filename: FILE, data: blob }); say('Resume saved.'); return; }
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = FILE; dialog.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      say('Download started. If nothing happens, this preview may block downloads.');
    } catch (e) {
      say('The download did not complete. You can still read the resume here.');
    }
  };
  $('r-newtab').onclick = () => {
    const url = URL.createObjectURL(new Blob([bytes()], { type: 'application/pdf' }));
    const tab = window.open(url, '_blank');
    if (tab) tab.opener = null;
    else say('Your browser blocked the new tab. Use Download PDF instead.');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
})();
