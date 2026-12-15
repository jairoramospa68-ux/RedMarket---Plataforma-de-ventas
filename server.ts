import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd && process.env.VITE_DEV !== 'false') {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (e) {
      console.warn('Vite middleware initialization fallback to static:', e);
      serveStatic(app);
    }
  } else {
    serveStatic(app);
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

function serveStatic(app: express.Express) {
  const distPath = path.resolve(__dirname, 'dist');
  const staticPath = fs.existsSync(distPath) ? distPath : __dirname;
  app.use(express.static(staticPath));
  app.get('*', (_req, res) => {
    const indexPath = path.resolve(staticPath, 'index.html');
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(404).send('Application build not found.');
    }
  });
}

startServer().catch((err) => {
  console.error('Error starting server:', err);
  process.exit(1);
});
