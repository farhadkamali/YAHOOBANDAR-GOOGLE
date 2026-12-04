import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const UPSTREAM_API_BASE = (process.env.YAHOO_BANDAR_API_BASE || 'https://farhadkamalii.ir/api/').replace(/\/+$/, '') + '/';
const MAX_BODY_BYTES = 12 * 1024 * 1024; // 12 MB cap to accommodate 10 MB uploads + multipart overhead

function readRawBody(req: Request): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', (err) => reject(err));
  });
}

async function startServer() {
  const app = express();

  app.use('/api', async (req: Request, res: Response) => {
    const relativePath = req.url.replace(/^\/+/, '');
    if (!relativePath || relativePath.includes('..')) {
      res.status(400).json({ success: false, message: 'Invalid API path' });
      return;
    }

    const targetUrl = UPSTREAM_API_BASE + relativePath;
    const headers: Record<string, string> = {};

    const acceptHeader = req.headers.accept;
    if (typeof acceptHeader === 'string' && acceptHeader.length > 0) {
      headers['Accept'] = acceptHeader;
    }
    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.length > 0) {
      headers['Authorization'] = authHeader;
    }
    const contentTypeHeader = req.headers['content-type'];
    if (typeof contentTypeHeader === 'string' && contentTypeHeader.length > 0) {
      headers['Content-Type'] = contentTypeHeader;
    }

    let bodyBuffer: Buffer | undefined;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      try {
        bodyBuffer = await readRawBody(req);
      } catch (err) {
        const isTooLarge = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE';
        res.status(isTooLarge ? 413 : 400).json({
          success: false,
          message: isTooLarge ? 'File must be 10 MB or smaller' : 'Invalid request body',
        });
        return;
      }
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: bodyBuffer && bodyBuffer.length > 0 ? new Uint8Array(bodyBuffer) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeout);
      res.status(upstream.status);

      const upstreamType = upstream.headers.get('content-type');
      if (upstreamType) {
        res.setHeader('Content-Type', upstreamType);
      }
      const upstreamDisposition = upstream.headers.get('content-disposition');
      if (upstreamDisposition) {
        res.setHeader('Content-Disposition', upstreamDisposition);
      }

      const arrayBuf = await upstream.arrayBuffer();
      res.send(Buffer.from(arrayBuf));
    } catch {
      clearTimeout(timeout);
      res.status(502).json({
        success: false,
        message: 'Could not connect to the server. Check your internet connection.',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yahoo bandar server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
