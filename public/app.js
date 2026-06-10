(() => {
  const form = document.getElementById('capture-form');
  const textInput = document.getElementById('text');
  const fileInput = document.getElementById('image');
  const attachBtn = document.getElementById('attach-btn');
  const attachments = document.getElementById('attachments');
  const thumb = document.getElementById('thumb');
  const filenameEl = document.getElementById('filename');
  const clearFileBtn = document.getElementById('clear-file');
  const submitBtn = document.getElementById('submit-btn');
  const statusEl = document.getElementById('status');
  const results = document.getElementById('results');
  const ocrOut = document.getElementById('ocr-out');
  const extractionOut = document.getElementById('extraction-out');

  attachBtn.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) {
      attachments.hidden = true;
      thumb.removeAttribute('src');
      return;
    }
    filenameEl.textContent = file.name;
    const url = URL.createObjectURL(file);
    thumb.src = url;
    attachments.hidden = false;
  });

  clearFileBtn.addEventListener('click', () => {
    fileInput.value = '';
    attachments.hidden = true;
    if (thumb.src) URL.revokeObjectURL(thumb.src);
    thumb.removeAttribute('src');
  });

  function setStatus(msg, kind) {
    if (!msg) {
      statusEl.hidden = true;
      statusEl.textContent = '';
      statusEl.classList.remove('error');
      return;
    }
    statusEl.hidden = false;
    statusEl.textContent = msg;
    statusEl.classList.toggle('error', kind === 'error');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const text = textInput.value.trim();
    const file = fileInput.files && fileInput.files[0];
    if (!text && !file) {
      setStatus('Type something or attach an image first.', 'error');
      return;
    }

    const fd = new FormData();
    fd.append('text', text);
    if (file) fd.append('image', file);

    submitBtn.disabled = true;
    results.hidden = true;
    setStatus(file ? 'Running OCR, then extracting…' : 'Extracting…');

    try {
      const res = await fetch('/api/process', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || `Error ${res.status}`, 'error');
        return;
      }
      setStatus('');
      ocrOut.textContent = data.ocr ?? '(no image)';
      const extractionBody = data.extraction !== null
        ? JSON.stringify(data.extraction, null, 2)
        : (data.extractionRaw || '(no extraction)');
      extractionOut.textContent = extractionBody;
      results.hidden = false;
    } catch (err) {
      setStatus(err.message || 'Request failed', 'error');
    } finally {
      submitBtn.disabled = false;
    }
  });
})();
