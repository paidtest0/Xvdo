import { Hono } from 'hono';
import type { Env } from './types';
import { seoMiddleware } from './middleware/seoMiddleware';
import { publicRoutes } from './routes/public';
import { adminRoutes } from './routes/admin';
import { runEnterpriseSeoAudit } from './cron/dailyAudit';

const app = new Hono<{ Bindings: Env }>();

app.use('*', seoMiddleware);

// Secure Daily Audit Endpoint (Triggered FREE by GitHub Actions Cron)
app.post('/api/internal/daily-audit', async (c) => {
  const auth = c.req.header('x-audit-secret') || '';
  if (!c.env.SESSION_SECRET || auth !== c.env.SESSION_SECRET) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  const report = await runEnterpriseSeoAudit(c.env, 'daily_auto');
  return c.json({ ok: true, reportId: report?.id || null });
});

app.route('/admin', adminRoutes);
app.route('/', publicRoutes);

app.notFound((c) => {
  c.header('X-Robots-Tag', 'noindex, nofollow');
  return c.html(
    '<!DOCTYPE html><html><head><title>404 Not Found</title><meta name="robots" content="noindex"></head><body style="background:#0a0a0e;color:#fff;font-family:sans-serif;padding:48px;text-align:center;"><h1>404 · Page Not Found</h1><p>The page you requested does not exist.</p><a href="/" style="color:#e11d48;font-weight:700;">Go to Homepage</a></body></html>',
    404
  );
});

export default {
  fetch: app.fetch
};
