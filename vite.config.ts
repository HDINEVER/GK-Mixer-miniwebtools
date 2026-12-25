import path from 'path';
import fs from 'fs';
import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function copyPaintCatalog(): Plugin {
  const copy = () => {
    const src = path.resolve(__dirname, '../GK-Mixer/GK-Mixer/Resources/PaintCatalog.json');
    const destDir = path.resolve(__dirname, 'public');
    const dest = path.join(destDir, 'PaintCatalog.json');
    if (!fs.existsSync(src)) return;
    fs.mkdirSync(destDir, { recursive: true });
    fs.copyFileSync(src, dest);
  };
  return {
    name: 'copy-paint-catalog',
    buildStart: copy,
    configureServer: copy,
  };
}

/** 本地 dev / preview 下模拟 Cloudflare Pages Function：GET /api/dammiz-scheme?id=917 */
function dammizSchemeProxy(): Plugin {
  const handler = async (req: any, res: any) => {
    const url = new URL(req.url || '', 'http://localhost');
    const { fetchDammizScheme } = await import('./functions/_lib/dammiz.js');
    const { status, body } = await fetchDammizScheme(url.searchParams.get('id') ?? '');
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.end(JSON.stringify(body));
  };
  return {
    name: 'dammiz-scheme-proxy',
    configureServer(server) {
      server.middlewares.use('/api/dammiz-scheme', handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/dammiz-scheme', handler);
    },
  };
}

/** 本地 dev / preview 下模拟 Cloudflare Pages Function：POST /api/ai-render & /api/ai-wallet */
function aiStudioProxy(env: Record<string, string>): Plugin {
  const readJsonBody = (req: any): Promise<any> =>
    new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      req.on('data', (chunk: Buffer) => chunks.push(chunk));
      req.on('end', () => {
        try {
          const raw = Buffer.concat(chunks).toString('utf8');
          resolve(raw ? JSON.parse(raw) : {});
        } catch (e) {
          reject(e);
        }
      });
      req.on('error', reject);
    });

  const walletHandler = async (req: any, res: any) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      const body = await readJsonBody(req);
      const { processWalletAction } = await import('./functions/_lib/aiStudio.js');
      const listLocalStyleRefs = () => {
        const refDir = path.resolve(__dirname, 'public', 'ai-style-refs');
        if (!fs.existsSync(refDir)) return [];
        return fs
          .readdirSync(refDir)
          .filter((f) => /^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(f))
          .map((f) => `/ai-style-refs/${f}`);
      };
      const result = await processWalletAction(env, body, '127.0.0.1', { listLocalStyleRefs });
      res.statusCode = 200;
      res.end(JSON.stringify(result));
    } catch (err: any) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: err?.message || '请求失败' }));
    }
  };

  const renderHandler = async (req: any, res: any) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const loadStaticAsset = async (assetPath: string) => {
      if (!/^\/ai-style-(?:refs|thumbs)\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(assetPath)) {
        return null;
      }
      const cleanRel = assetPath.replace(/^\/+/, '');
      const fullPath = path.resolve(__dirname, 'public', cleanRel);
      const publicRoot = path.resolve(__dirname, 'public');
      if (!fullPath.startsWith(publicRoot) || !fs.existsSync(fullPath)) {
        return null;
      }
      const buf = fs.readFileSync(fullPath);
      const lower = cleanRel.toLowerCase();
      const mimeType = lower.endsWith('.png')
        ? 'image/png'
        : lower.endsWith('.webp')
        ? 'image/webp'
        : 'image/jpeg';
      return { buffer: buf, mimeType };
    };

    try {
      const body = await readJsonBody(req);
      const { processAiRenderRequest } = await import('./functions/_lib/aiStudio.js');
      const result = await processAiRenderRequest(env, body, '127.0.0.1', { loadStaticAsset });
      res.statusCode = 200;
      res.end(JSON.stringify(result));
    } catch (err: any) {
      res.statusCode =
        err?.code === 'INSUFFICIENT_CREDITS'
          ? 402
          : err?.code === 'OFFICIAL_NOT_CONFIGURED'
          ? 503
          : 400;
      res.end(
        JSON.stringify({
          ok: false,
          code: err?.code || 'RENDER_FAILED',
          error: err?.message || 'AI 渲染请求失败',
          wallet: err?.wallet || undefined,
        })
      );
    }
  };

  const poseCoachHandler = async (req: any, res: any) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      const body = await readJsonBody(req);
      const { processPoseCoachRequest } = await import('./functions/_lib/aiStudio.js');
      const result = await processPoseCoachRequest(env, body, '127.0.0.1');
      res.statusCode = 200;
      res.end(JSON.stringify(result));
    } catch (err: any) {
      res.statusCode =
        err?.code === 'INSUFFICIENT_CREDITS'
          ? 402
          : err?.code === 'OFFICIAL_NOT_CONFIGURED'
          ? 503
          : 400;
      res.end(
        JSON.stringify({
          ok: false,
          code: err?.code || 'POSE_COACH_FAILED',
          error: err?.message || '摆拍视觉诊断失败',
          wallet: err?.wallet || undefined,
        })
      );
    }
  };

  const shareApiHandler = async (req: any, res: any) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }
    const host = req.headers?.host || '127.0.0.1:5173';
    const origin = `http://${host}`;
    const url = new URL(req.url || '/', origin);
    try {
      const { createShareSnapshot, decodeBase64Bytes, getShareSnapshot } = await import(
        './functions/_lib/aiStudio.js'
      );
      if (req.method === 'GET') {
        const id = url.searchParams.get('id') || '';
        const raw = url.searchParams.get('raw') === '1';
        const snap = await getShareSnapshot(env, id);
        if (!snap) {
          res.statusCode = 404;
          res.end('Share not found');
          return;
        }
        if (raw && snap.imageBase64) {
          res.statusCode = 200;
          res.setHeader('Content-Type', snap.mimeType || 'image/jpeg');
          res.end(Buffer.from(decodeBase64Bytes(snap.imageBase64)));
          return;
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: true, id: snap.id, title: snap.title, subtitle: snap.subtitle }));
        return;
      }
      const body = await readJsonBody(req);
      const result = await createShareSnapshot(env, body, '127.0.0.1', origin);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(result));
    } catch (err: any) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: false, error: err?.message || '分享链接生成失败' }));
    }
  };

  const sharePageHandler = async (req: any, res: any, next: any) => {
    const cleanPath = String(req.url || '').split('?')[0].replace(/^\/+/, '');
    if (!cleanPath || cleanPath.includes('/')) {
      return next();
    }
    try {
      const host = req.headers?.host || '127.0.0.1:5173';
      const origin = `http://${host}`;
      const { getShareSnapshot } = await import('./functions/_lib/aiStudio.js');
      const { renderShareLandingHtml } = await import('./functions/s/[id].js');
      const snap = await getShareSnapshot(env, cleanPath);
      const html = renderShareLandingHtml(snap, origin);
      res.statusCode = snap ? 200 : 404;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(html);
    } catch {
      next();
    }
  };

  const sponsorsHandler = async (req: any, res: any) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      const { fetchAfdianSponsors } = await import('./functions/_lib/aiStudio.js');
      const result = await fetchAfdianSponsors(env);
      res.statusCode = 200;
      res.end(JSON.stringify(result));
    } catch (err: any) {
      res.statusCode = 200;
      res.end(JSON.stringify({ ok: true, configured: false, totalCount: 0, sponsors: [] }));
    }
  };

  const oauthHandler = async (req: any, res: any) => {
    const host = req.headers?.host || '127.0.0.1:5173';
    const origin = `http://${host}`;
    const url = new URL(req.url || '/', origin);
    try {
      const { startAfdianOAuth, completeAfdianOAuth } = await import('./functions/_lib/aiStudio.js');
      const action = url.searchParams.get('action') || '';
      const code = url.searchParams.get('code') || '';
      const state = url.searchParams.get('state') || '';
      if (action === 'start') {
        const redirectUrl = await startAfdianOAuth(env, url.searchParams.get('passkey') || '', origin);
        res.statusCode = 302;
        res.setHeader('Location', redirectUrl);
        res.end();
        return;
      }
      if (code && state) {
        const result = await completeAfdianOAuth(env, code, state, origin, '127.0.0.1');
        res.statusCode = 302;
        res.setHeader('Location', `${origin}/?afdian_passkey=${encodeURIComponent(result.passkey)}&afdian_bound=${result.newlyBound ? 'new' : 'sync'}`);
        res.end();
        return;
      }
      res.statusCode = 400;
      res.end('Missing OAuth2 parameters');
    } catch (err: any) {
      res.statusCode = 302;
      res.setHeader('Location', `${origin}/?afdian_oauth_err=${encodeURIComponent(err?.message || 'OAuth failed')}`);
      res.end();
    }
  };

  return {
    name: 'ai-studio-proxy',
    configureServer(server) {
      server.middlewares.use('/api/ai-wallet', walletHandler);
      server.middlewares.use('/api/ai-render', renderHandler);
      server.middlewares.use('/api/ai-pose-coach', poseCoachHandler);
      server.middlewares.use('/api/share', shareApiHandler);
      server.middlewares.use('/api/afdian-sponsors', sponsorsHandler);
      server.middlewares.use('/api/afdian-oauth', oauthHandler);
      server.middlewares.use('/s/', sharePageHandler);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/ai-wallet', walletHandler);
      server.middlewares.use('/api/ai-render', renderHandler);
      server.middlewares.use('/api/ai-pose-coach', poseCoachHandler);
      server.middlewares.use('/api/share', shareApiHandler);
      server.middlewares.use('/api/afdian-sponsors', sponsorsHandler);
      server.middlewares.use('/api/afdian-oauth', oauthHandler);
      server.middlewares.use('/s/', sharePageHandler);
    },
    closeBundle() {
      // Never ship full private style reference images into production dist/ai-style-refs/;
      // public UI only serves cropped macro texture thumbnails from dist/ai-style-thumbs/,
      // while full references are read privately from Cloudflare R2 (`STYLE_REFS_R2`).
      const distRefsDir = path.resolve(__dirname, 'dist', 'ai-style-refs');
      if (fs.existsSync(distRefsDir)) {
        for (const f of fs.readdirSync(distRefsDir)) {
          if (/\.(jpg|jpeg|png|webp)$/i.test(f)) {
            fs.unlinkSync(path.join(distRefsDir, f));
          }
        }
      }
    },
  };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 5173,
        host: '127.0.0.1',
        strictPort: false,
      },
      plugins: [react(), copyPaintCatalog(), dammizSchemeProxy(), aiStudioProxy(env)],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
          'lucide-react': path.resolve(__dirname, './components/lucide-shim.tsx'),
        }
      },
      css: {
        postcss: './postcss.config.js',
        preprocessorOptions: {
          scss: {
            // 可选的 SCSS 选项
          }
        }
      },
      build: {
        cssCodeSplit: false,
        rollupOptions: {
          input: {
            main: path.resolve(__dirname, 'index.html'),
          }
        }
      }
    };
});
