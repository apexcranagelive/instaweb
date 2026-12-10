import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  createSessionToken,
  getAuthStatus,
  hasEnvAdminPassword,
  hashPassword,
  requireAdmin,
  verifyPassword,
  type AdminAuthenticatedRequest,
} from './server/auth.ts';
import { store } from './server/store.ts';
import {
  buildRequestsCsv,
  isValidStatus,
  normalizeRequestId,
  validateSubmission,
  validateUid,
} from './src/utils/validation.ts';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Basic security headers for API responses
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Public aggregate stats (no UIDs or PII exposed)
  app.get('/api/stats/public', (_req, res) => {
    res.json(store.getPublicStats());
  });

  // Minimal 3-step UID submission endpoint: validates numeric UID and stores generated request record
  app.post('/api/submissions', (req, res) => {
    const rawUid = typeof req.body?.uid === 'string' ? req.body.uid : String(req.body?.uid ?? '');
    const uidCheck = validateUid(rawUid);
    if (!uidCheck.valid) {
      res.status(400).json({ error: uidCheck.error || 'Enter a valid numeric Free Fire UID.' });
      return;
    }

    const created = store.createRequest({
      uid: uidCheck.cleaned,
      nickname: '',
      region: 'Global / Other',
      issueType: 'Unspecified Suspension / Other',
      details: 'Visual simulation UID submission',
    });

    res.status(201).json({
      requestId: created.requestId,
      uid: created.uid,
      createdAt: created.createdAt,
    });
  });

  // Submit a new Free Fire ID Unban Request
  app.post('/api/requests', (req, res) => {
    const body = req.body ?? {};
    const validation = validateSubmission({
      uid: typeof body.uid === 'string' ? body.uid : String(body.uid ?? ''),
      nickname: typeof body.nickname === 'string' ? body.nickname : '',
      region: typeof body.region === 'string' ? body.region : '',
      issueType: typeof body.issueType === 'string' ? body.issueType : '',
      details: typeof body.details === 'string' ? body.details : '',
    });

    if (!validation.valid) {
      res.status(400).json({
        error: 'Please correct the highlighted fields before submitting.',
        fieldErrors: validation.errors,
      });
      return;
    }

    const existingDuplicate = store.findActiveDuplicate(validation.sanitized.uid);
    if (existingDuplicate) {
      res.status(409).json({
        error: `An active unban request already exists for UID ${validation.sanitized.uid}.`,
        existingRequestId: existingDuplicate.requestId,
        existingStatus: existingDuplicate.status,
      });
      return;
    }

    const created = store.createRequest(validation.sanitized);
    res.status(201).json({ request: created });
  });

  // Public Request Tracking by exact Request ID
  app.get('/api/requests/:requestId', (req, res) => {
    const requestId = normalizeRequestId(req.params.requestId ?? '');
    if (!requestId) {
      res.status(400).json({ error: 'Please enter a valid Request ID.' });
      return;
    }

    const found = store.getRequestByRequestId(requestId);
    if (!found) {
      res.status(404).json({
        error: `No unban request was found with Request ID "${requestId}".`,
      });
      return;
    }

    res.json({ request: found });
  });

  // Admin auth status check
  app.get('/api/admin/auth/status', (_req, res) => {
    res.json(getAuthStatus());
  });

  // One-time secure first-run Admin Setup (locked permanently once claimed or when ADMIN_PASSWORD env is set)
  app.post('/api/admin/auth/setup', (req, res) => {
    if (hasEnvAdminPassword() || store.getAdminAccount()) {
      res.status(403).json({
        error: 'Administrator credentials are already configured. Please sign in instead.',
      });
      return;
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (username.length < 3 || username.length > 40 || !/^[a-zA-Z0-9._@-]+$/.test(username)) {
      res.status(400).json({
        error: 'Admin username must be 3–40 characters (letters, numbers, ., _, @, -).',
      });
      return;
    }

    if (password.length < 8 || password.length > 128) {
      res.status(400).json({
        error: 'Admin password must be at least 8 characters long.',
      });
      return;
    }

    const { passwordHash, salt } = hashPassword(password);
    const saved = store.setAdminAccountOnce({
      username,
      passwordHash,
      salt,
      createdAt: new Date().toISOString(),
    });

    if (!saved) {
      res.status(403).json({ error: 'Administrator account was already initialized.' });
      return;
    }

    store.addActivityLog({
      adminUsername: username,
      action: 'ADMIN_SETUP',
      targetRequestId: null,
      details: 'Initialized administrator credentials for portal dashboard.',
    });

    const token = createSessionToken(username);
    res.status(201).json({
      token,
      admin: { username },
    });
  });

  // Admin login
  app.post('/api/admin/auth/login', (req, res) => {
    const status = getAuthStatus();
    if (status.setupRequired) {
      res.status(409).json({
        error: 'Administrator account has not been initialized yet.',
        setupRequired: true,
      });
      return;
    }

    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const verification = verifyPassword(username, password);
    if (!verification.valid) {
      res.status(401).json({ error: 'Invalid administrator username or password.' });
      return;
    }

    store.addActivityLog({
      adminUsername: verification.resolvedUsername,
      action: 'ADMIN_LOGIN',
      targetRequestId: null,
      details: 'Administrator signed in to dashboard.',
    });

    const token = createSessionToken(verification.resolvedUsername);
    res.json({
      token,
      admin: { username: verification.resolvedUsername },
    });
  });

  // Verify current admin session
  app.get('/api/admin/me', requireAdmin, (req: AdminAuthenticatedRequest, res) => {
    res.json({ admin: { username: req.admin!.username } });
  });

  // Admin: List, search, and filter all requests + KPI summary
  app.get('/api/admin/requests', requireAdmin, (req, res) => {
    const queryText = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : 'All';

    const allRequests = store.getAllRequests();
    const filtered = allRequests.filter((item) => {
      const matchesStatus =
        !statusFilter || statusFilter === 'All' || item.status === statusFilter;
      const matchesQuery =
        !queryText ||
        item.uid.toLowerCase().includes(queryText) ||
        item.requestId.toLowerCase().includes(queryText) ||
        item.nickname.toLowerCase().includes(queryText) ||
        item.region.toLowerCase().includes(queryText);
      return matchesStatus && matchesQuery;
    });

    res.json({
      requests: filtered,
      stats: store.getDashboardStats(),
    });
  });

  // Admin: Update request status & review note
  app.patch('/api/admin/requests/:requestId', requireAdmin, (req: AdminAuthenticatedRequest, res) => {
    const requestId = normalizeRequestId(req.params.requestId ?? '');
    const status = req.body?.status;
    const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote : undefined;

    if (!isValidStatus(status)) {
      res.status(400).json({
        error: 'Status must be one of: Pending, Under Review, Approved, Rejected.',
      });
      return;
    }

    const previous = store.getRequestByRequestId(requestId);
    if (!previous) {
      res.status(404).json({ error: 'Request record not found.' });
      return;
    }

    const updated = store.updateRequestStatus(requestId, { status, adminNote });
    if (!updated) {
      res.status(404).json({ error: 'Request record not found.' });
      return;
    }

    store.addActivityLog({
      adminUsername: req.admin!.username,
      action: 'STATUS_UPDATED',
      targetRequestId: updated.requestId,
      details: `Updated status from ${previous.status} to ${updated.status}${
        adminNote !== undefined && adminNote.trim() ? ' (note updated)' : ''
      }.`,
    });

    res.json({
      request: updated,
      stats: store.getDashboardStats(),
    });
  });

  // Admin: Delete a request record
  app.delete('/api/admin/requests/:requestId', requireAdmin, (req: AdminAuthenticatedRequest, res) => {
    const requestId = normalizeRequestId(req.params.requestId ?? '');
    const removed = store.deleteRequest(requestId);
    if (!removed) {
      res.status(404).json({ error: 'Request record not found.' });
      return;
    }

    store.addActivityLog({
      adminUsername: req.admin!.username,
      action: 'REQUEST_DELETED',
      targetRequestId: removed.requestId,
      details: `Deleted request for UID ${removed.uid} (previous status: ${removed.status}).`,
    });

    res.json({
      deletedRequestId: removed.requestId,
      stats: store.getDashboardStats(),
    });
  });

  // Admin: Export CSV
  app.get('/api/admin/export', requireAdmin, (req: AdminAuthenticatedRequest, res) => {
    const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : 'All';
    const queryText = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const filtered = store.getAllRequests().filter((item) => {
      const matchesStatus =
        !statusFilter || statusFilter === 'All' || item.status === statusFilter;
      const matchesQuery =
        !queryText ||
        item.uid.toLowerCase().includes(queryText) ||
        item.requestId.toLowerCase().includes(queryText) ||
        item.nickname.toLowerCase().includes(queryText);
      return matchesStatus && matchesQuery;
    });

    const csv = buildRequestsCsv(filtered);
    store.addActivityLog({
      adminUsername: req.admin!.username,
      action: 'CSV_EXPORTED',
      targetRequestId: null,
      details: `Exported ${filtered.length} request record(s) to CSV.`,
    });

    const dateStamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="freefire-unban-requests-${dateStamp}.csv"`,
    );
    res.send(csv);
  });

  // Admin: Fetch audit logs
  app.get('/api/admin/logs', requireAdmin, (_req, res) => {
    res.json({ logs: store.getActivityLogs(80) });
  });

  // Unknown API route guard
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Mount Vite middleware in development or static dist in production
  const distDir = path.resolve(process.cwd(), 'dist');
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Booyah Shield server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Fatal server startup error:', error);
  process.exit(1);
});
