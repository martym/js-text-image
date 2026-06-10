'use strict';

const path = require('path');
const express = require('express');
const multer = require('multer');

const {
  OCR_PROMPT,
  PATTERN_DESCRIPTIONS,
  LOCAL_PROMPT_TEMPLATE,
} = require('./prompts');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const PORT = parseInt(process.env.PORT, 10) || 3000;
const OCR_MODEL = 'gemma3:27b';
const EXTRACTION_MODEL = 'qwen3-coder-next:latest';

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

app.use(express.static(path.join(__dirname, 'public')));

async function callOllama(body) {
  const res = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    const err = new Error(`Ollama ${res.status}: ${text}`);
    err.status = 502;
    throw err;
  }
  return res.json();
}

function buildExtractionPrompt(artifact) {
  const today = new Date();
  const isoDate = today.toISOString().slice(0, 10);
  const year = String(today.getFullYear());
  const artifactSection = `Artifact:\n"""\n${artifact}\n"""\n`;
  return LOCAL_PROMPT_TEMPLATE
    .replace('{{patternDescriptions}}', PATTERN_DESCRIPTIONS)
    .replace('{{today}}', isoDate)
    .replace('{{year}}', year)
    .replace('{{artifactSection}}', artifactSection);
}

app.post('/api/process', upload.single('image'), async (req, res) => {
  try {
    const text = (req.body.text || '').trim();
    const image = req.file;

    if (!text && !image) {
      res.status(400).json({ error: 'Provide text, an image, or both.' });
      return;
    }

    let ocrText = null;
    if (image) {
      const base64 = image.buffer.toString('base64');
      const ocrResp = await callOllama({
        model: OCR_MODEL,
        prompt: OCR_PROMPT,
        images: [base64],
        stream: false,
      });
      ocrText = (ocrResp.response || '').trim();
    }

    const artifactParts = [];
    if (text) artifactParts.push(text);
    if (ocrText) artifactParts.push(ocrText);
    const artifact = artifactParts.join('\n\n');

    const extractionPrompt = buildExtractionPrompt(artifact);
    const extractionResp = await callOllama({
      model: EXTRACTION_MODEL,
      prompt: extractionPrompt,
      format: 'json',
      stream: false,
    });

    const raw = extractionResp.response || '';
    let extraction = null;
    let extractionRaw = null;
    try {
      extraction = JSON.parse(raw);
    } catch {
      extractionRaw = raw;
    }

    res.json({
      ocr: ocrText,
      extraction,
      extractionRaw,
      models: { ocr: OCR_MODEL, extraction: EXTRACTION_MODEL },
    });
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Listening on http://localhost:${PORT}`);
  console.log(`Ollama at ${OLLAMA_URL}`);
});
