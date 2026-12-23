const http = require('http');
const fs = require('fs');
const path = require('path');

const PREFERRED_PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...CORS_HEADERS
  });
  res.end(JSON.stringify(data));
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

async function translateWithGoogleFree(text, source, target) {
  const sl = source || 'auto';
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(target)}&dt=t&dt=bd&q=${encodeURIComponent(text)}`;
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0'
    }
  });

  if (!response.ok) {
    throw new Error(`Google Translate returned status ${response.status}`);
  }

  const data = await response.json();
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error('Unexpected response format from Google Translate');
  }

  const translatedText = data[0]
    .map(segment => (Array.isArray(segment) ? segment[0] : ''))
    .join('');

  const detectedSource = typeof data[2] === 'string' ? data[2] : sl;

  const alternatives = [];
  if (Array.isArray(data[1])) {
    for (const entry of data[1]) {
      if (Array.isArray(entry) && Array.isArray(entry[1])) {
        alternatives.push({
          pos: entry[0] || '',
          terms: entry[1].slice(0, 5)
        });
      }
    }
  }

  return {
    translatedText,
    detectedSource,
    provider: 'Google Translate',
    alternatives
  };
}

async function translateWithMyMemory(text, source, target) {
  const sl = !source || source === 'auto' ? 'en' : source;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${sl}|${target}`)}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`MyMemory returned status ${response.status}`);
  }

  const data = await response.json();
  if (data.responseStatus !== 200 || !data.responseData?.translatedText) {
    throw new Error(data.responseDetails || 'MyMemory translation failed');
  }

  return {
    translatedText: data.responseData.translatedText,
    detectedSource: sl,
    provider: 'MyMemory',
    alternatives: []
  };
}

async function translateWithGoogleOfficial(text, source, target, apiKey) {
  if (!apiKey) {
    throw new Error('Google Cloud Translation API key is required');
  }
  const url = `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`;
  const payload = { q: text, target, format: 'text' };
  if (source && source !== 'auto') {
    payload.source = source;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  if (!response.ok || data.error) {
    throw new Error(data.error?.message || `Google Cloud API returned status ${response.status}`);
  }

  const translation = data.data?.translations?.[0];
  return {
    translatedText: translation?.translatedText || '',
    detectedSource: translation?.detectedSourceLanguage || source,
    provider: 'Google Cloud Translation API',
    alternatives: []
  };
}

async function translateWithMicrosoft(text, source, target, apiKey, region) {
  if (!apiKey) {
    throw new Error('Microsoft Translator API key is required');
  }

  let url = `https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&to=${encodeURIComponent(target)}`;
  if (source && source !== 'auto') {
    url += `&from=${encodeURIComponent(source)}`;
  }

  const headers = {
    'Ocp-Apim-Subscription-Key': apiKey,
    'Content-Type': 'application/json'
  };
  if (region) {
    headers['Ocp-Apim-Subscription-Region'] = region;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify([{ Text: text }])
  });

  const data = await response.json();
  if (!response.ok || data.error) {
    throw new Error(data.error?.message || `Microsoft Translator returned status ${response.status}`);
  }

  const item = data[0];
  return {
    translatedText: item?.translations?.[0]?.text || '',
    detectedSource: item?.detectedLanguage?.language || source,
    provider: 'Microsoft Translator',
    alternatives: []
  };
}

async function handleTranslate(req, res) {
  try {
    const rawBody = await readRequestBody(req);
    let body;
    try {
      body = JSON.parse(rawBody || '{}');
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON request body.' });
    }
    const { text, source = 'auto', target = 'es', provider = 'google-free', apiKey, region } = body;

    if (typeof text !== 'string' || !text.trim()) {
      return sendJson(res, 400, { error: 'Please enter text to translate.' });
    }
    if (text.length > 5000) {
      return sendJson(res, 400, { error: 'Text exceeds the 5,000 character limit.' });
    }
    if (!target || typeof target !== 'string') {
      return sendJson(res, 400, { error: 'Please select a target language.' });
    }

    if (source !== 'auto' && source === target) {
      return sendJson(res, 200, {
        translatedText: text,
        detectedSource: source,
        provider: 'Direct',
        alternatives: []
      });
    }

    let result;
    if (provider === 'google-official') {
      result = await translateWithGoogleOfficial(text, source, target, apiKey);
    } else if (provider === 'microsoft') {
      result = await translateWithMicrosoft(text, source, target, apiKey, region);
    } else if (provider === 'mymemory') {
      result = await translateWithMyMemory(text, source, target);
    } else {
      try {
        result = await translateWithGoogleFree(text, source, target);
      } catch (primaryErr) {
        result = await translateWithMyMemory(text, source, target);
        result.fallbackFrom = primaryErr.message;
      }
    }

    return sendJson(res, 200, result);
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Translation failed.' });
  }
}

function serveStaticFile(req, res) {
  let cleanUrl = (req.url || '/').split('?')[0];
  try {
    cleanUrl = decodeURIComponent(cleanUrl);
  } catch {
    res.writeHead(400);
    return res.end('Bad Request');
  }
  const relativePath = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
  const filePath = path.resolve(PUBLIC_DIR, relativePath);
  const publicRoot = path.resolve(PUBLIC_DIR) + path.sep;

  if (filePath !== path.resolve(PUBLIC_DIR) && !filePath.startsWith(publicRoot)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

const server = http.createServer((req, res) => {
  const reqPath = (req.url || '/').split('?')[0];
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    return res.end();
  }
  if (req.method === 'GET' && reqPath === '/api/health') {
    return sendJson(res, 200, { ok: true });
  }
  if (req.method === 'POST' && reqPath === '/api/translate') {
    return handleTranslate(req, res);
  }
  if (req.method === 'GET') {
    return serveStaticFile(req, res);
  }
  res.writeHead(405);
  res.end('Method Not Allowed');
});

function startServer(port, attemptsLeft = 10) {
  const onError = err => {
    server.removeListener('listening', onListening);
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      console.warn(`Port ${port} is already in use. Trying port ${port + 1}...`);
      startServer(port + 1, attemptsLeft - 1);
    } else {
      console.error(`Failed to start server: ${err.message}`);
      process.exit(1);
    }
  };

  const onListening = () => {
    server.removeListener('error', onError);
    console.log(`LinguaFlow Translator running at http://localhost:${server.address().port}`);
  };

  server.once('error', onError);
  server.once('listening', onListening);
  server.listen(port);
}

startServer(PREFERRED_PORT);
