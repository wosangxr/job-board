import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { checkJob, TYPES } from "../../shared/job.js";
import * as jobs from "./jobs.js";

const fail = (status, error, more) => Object.assign(new Error(error), { status, body: { error, ...more } });
const text = (value) => (typeof value === "string" ? value.replaceAll("\0", "").trim().slice(0, 150) : "");
const number = (value, low, high, otherwise) => (/^\d{1,9}$/.test(value) ? Math.min(high, Math.max(low, Number(value))) : otherwise);
const isId = (value) => /^[1-9]\d{0,9}$/.test(value) && Number(value) <= 2147483647;
const escape = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export function createApp(db, { postsPerHour = 20, trustProxy = 0, web = "" } = {}) {
  const app = express(), api = express.Router();
  app.disable("x-powered-by");
  app.set("trust proxy", trustProxy);
  app.use((_req, res, next) => {
    res.set({
      "Content-Security-Policy": "default-src 'self'; font-src 'self' data:; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    });
    next();
  });
  api.use(express.json({ limit: "60kb" }));

  const limiter = (limit) => rateLimit({ windowMs: 3_600_000, limit, standardHeaders: true, legacyHeaders: false, handler: (_req, _res, next) => next(fail(429, "too_many")) });
  const checked = (body) => {
    const { errors, job } = checkJob(body);
    if (Object.keys(errors).length) throw fail(400, "invalid", { fields: errors });
    return job;
  };

  api.get("/health", async (_req, res) => { await db.query("SELECT 1"); res.json({ status: "ok" }); });

  api.get("/jobs", async (req, res) => {
    const q = req.query;
    if (q.ids !== undefined) {
      const found = await jobs.byIds(db, text(q.ids) ? String(q.ids).split(",").filter(isId).slice(0, 200).map(Number) : []);
      return res.json({ jobs: found, total: found.length, page: 1, totalPages: 1 });
    }
    res.json(await jobs.list(db, {
      search: text(q.search), location: text(q.location), type: TYPES.includes(q.type) ? q.type : "", sort: text(q.sort),
      min_salary: number(q.min_salary, 0, 1e8, 0), page: number(q.page, 1, 1e6, 1), limit: number(q.limit, 1, 50, 10),
    }));
  });
  api.get("/jobs/places", async (_req, res) => res.json(await jobs.places(db)));
  api.post("/jobs", limiter(postsPerHour), async (req, res) => {
    const { job, key } = await jobs.create(db, checked(req.body));
    res.status(201).location(`/api/jobs/${job.id}`).json({ ...job, manage_key: key });
  });

  api.param("id", async (req, _res, next, id) => {
    req.job = isId(id) ? await jobs.get(db, Number(id)) : null;
    next(req.job ? undefined : fail(404, "not_found"));
  });
  const wrongKeys = rateLimit({ windowMs: 3_600_000, limit: 50, skipSuccessfulRequests: true, standardHeaders: false, legacyHeaders: false, handler: (_req, _res, next) => next(fail(429, "too_many")) });
  const owner = async (req, _res, next) => next(await jobs.isOwner(db, req.job.id, req.get("X-Manage-Key")) ? undefined : fail(403, "wrong_key"));

  api.get("/jobs/:id", (req, res) => res.json(req.job));
  api.get("/jobs/:id/owner", wrongKeys, owner, (_req, res) => res.json({ owner: true }));
  api.put("/jobs/:id", wrongKeys, owner, async (req, res) => res.json(await jobs.update(db, req.job.id, checked(req.body))));
  api.patch("/jobs/:id", wrongKeys, owner, async (req, res) => {
    if (typeof req.body?.closed !== "boolean") throw fail(400, "invalid", { fields: { closed: "required" } });
    res.json(await jobs.setClosed(db, req.job.id, req.body.closed));
  });
  api.delete("/jobs/:id", wrongKeys, owner, async (req, res) => { await jobs.remove(db, req.job.id); res.status(204).end(); });
  api.use((_req, _res, next) => next(fail(404, "not_found")));
  app.use("/api", api);

  if (web && existsSync(path.join(web, "index.html"))) {
    const page = readFileSync(path.join(web, "index.html"), "utf8");
    app.use("/assets", express.static(path.join(web, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
    app.use(express.static(web, { index: false }));
    app.get("/{*path}", async (req, res) => {
      // ลิงก์ประกาศที่ส่งในแชตขึ้นชื่องานและบริษัท
      const id = /^\/jobs\/(\d+)\/?$/.exec(req.path)?.[1], job = id && isId(id) ? await jobs.get(db, Number(id)) : null;
      const html = job ? page.replace(/<title>.*?<\/title>/s, () => `<title>${escape(`${job.title} - ${job.company}`)}</title>`)
        .replace(/(<meta name="description" content=")[^"]*/, (_all, start) => start + escape(`${job.location} ${job.description.slice(0, 150)}`)) : page;
      res.status(id && !job ? 404 : 200).type("html").set("Cache-Control", "no-cache").send(html);
    });
  }

  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(err);
    res.status(status).json(err.body || { error: status === 413 ? "too_large" : status < 500 ? "bad_request" : "server_error" });
  });
  return app;
}
