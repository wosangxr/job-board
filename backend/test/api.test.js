// ใช้ฐานข้อมูลในหน่วยความจำ หรือ PostgreSQL จริงถ้าตั้ง TEST_DATABASE_URL (ตาราง jobs ในนั้นจะถูกลบ)
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { checkJob, contactLink, today } from "../../shared/job.js";
import { createApp } from "../src/app.js";
import { connect, migrate } from "../src/db.js";
import { newKey } from "../src/jobs.js";
import { addSamples } from "../src/samples.js";

const JOB = { title: "ช่างไฟ", company: "ร้านไฟฟ้า", location: "ระยอง", type: "Contract", description: "เดินสายไฟอาคารใหม่", contact: "081-234-5678" };
const DAY = 86_400_000, date = (days) => new Date(Date.parse(today()) + days * DAY).toISOString().slice(0, 10);
let db, server, base;

async function call(method, path, body, key) {
  const r = await fetch(base + path, { method, headers: { "Content-Type": "application/json", ...(key && { "X-Manage-Key": key }) }, body: typeof body === "string" ? body : body && JSON.stringify(body) });
  const text = await r.text();
  return { status: r.status, body: text ? JSON.parse(text) : null };
}
const add = async (more) => (await call("POST", "/jobs", { ...JOB, ...more })).body;
const titles = async (query) => (await call("GET", "/jobs?limit=50&" + query)).body.jobs.map((j) => j.title);

before(async () => {
  db = await connect(process.env.TEST_DATABASE_URL ? { DATABASE_URL: process.env.TEST_DATABASE_URL } : { DATA_DIR: "memory://" });
  await db.query("DROP TABLE IF EXISTS jobs");
});
beforeEach(async () => {
  server?.close();
  await migrate(db);
  await db.query("TRUNCATE jobs RESTART IDENTITY");
  server = createApp(db, { postsPerHour: 30 }).listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => { server.close(); await db.close(); });

test("ลงประกาศแล้วอ่านได้ และไม่ส่งกุญแจออกไปกับประกาศ", async () => {
  const made = await call("POST", "/jobs", { ...JOB, salary_min: 0, salary_max: "20000", closes_on: date(3), requirements: " ก\r\nข " });
  assert.equal(made.status, 201);
  assert.ok(made.body.manage_key.length >= 32);
  const { body } = await call("GET", "/jobs/1");
  assert.deepEqual([body.salary_min, body.salary_max, body.closes_on, body.requirements, body.is_open], [0, 20000, date(3), "ก\nข", true]);
  assert.ok(!Object.keys(body).some((k) => k.startsWith("manage")));
  assert.ok(Math.abs(Date.parse(body.created_at) - Date.now()) < 60_000);
});

test("ข้อมูลผิดได้ 400 พร้อมบอกช่อง ไม่ใช่ 500", async () => {
  const cases = [[{}, "title"], [{ ...JOB, requirements: 5 }, "requirements"], [{ ...JOB, salary_min: 3e9 }, "salary_min"], [{ ...JOB, salary_min: true }, "salary_min"], [{ ...JOB, salary_min: [] }, "salary_min"],
    [{ ...JOB, salary_min: 1.5 }, "salary_min"], [{ ...JOB, salary_min: 5, salary_max: 4 }, "salary_max"], [{ ...JOB, type: "Boss" }, "type"], [{ ...JOB, title: "ก".repeat(151) }, "title"],
    [{ ...JOB, description: "สั้น" }, "description"], [{ ...JOB, contact: "javascript:alert(1)" }, "contact"], [{ ...JOB, closes_on: "2026-02-31" }, "closes_on"], [{ ...JOB, closes_on: date(-1) }, "closes_on"], [[], "title"]];
  for (const [body, field] of cases) {
    const r = await call("POST", "/jobs", body);
    assert.equal(r.status, 400, JSON.stringify(body).slice(0, 80));
    assert.ok(r.body.fields[field], field);
  }
  assert.equal((await call("POST", "/jobs", "{bad")).status, 400);
  assert.equal((await call("POST", "/jobs", { ...JOB, description: "x".repeat(70_000) })).status, 413);
});

test("หมายเลขแปลกๆ และเส้นทางที่ไม่มีได้ 404", async () => {
  await add();
  for (const id of ["99999999999", "0x1", "1e0", "0", "-1", "abc", "2"]) assert.equal((await call("GET", "/jobs/" + id)).status, 404, id);
  assert.equal((await call("GET", "/nothing")).status, 404);
});

test("ค้นหา กรอง และเรียง", async () => {
  await add({ title: "ก", company: "ABC", salary_min: 10, salary_max: 20 });
  await add({ title: "ข 100%", type: "Remote", salary_min: 50, closes_on: date(9) });
  await add({ title: "ค", location: "Bangkok", closes_on: date(2) });
  assert.deepEqual(await titles(""), ["ค", "ข 100%", "ก"]);
  assert.deepEqual(await titles("search=abc"), ["ก"]);
  assert.deepEqual(await titles("search=%25"), ["ข 100%"]);
  assert.deepEqual(await titles("search=_"), []);
  assert.deepEqual(await titles("search=" + encodeURIComponent("ก ระยอง")), ["ก"]);
  assert.deepEqual(await titles("location=bang"), ["ค"]);
  assert.deepEqual(await titles("type=Remote"), ["ข 100%"]);
  assert.deepEqual(await titles("min_salary=20"), ["ข 100%", "ก"]);
  assert.deepEqual(await titles("sort=salary"), ["ข 100%", "ก", "ค"]);
  assert.deepEqual(await titles("sort=closing"), ["ค", "ข 100%", "ก"]);
  for (const odd of ["search[]=a", "search=a&search=b", "page=x&limit=-4", "sort=__proto__", "sort=constructor", "min_salary=99999999999", "search=%00"]) assert.equal((await call("GET", "/jobs?" + odd)).status, 200, odd);
  assert.deepEqual((await call("GET", "/jobs/places")).body, [{ location: "ระยอง", count: 2 }, { location: "Bangkok", count: 1 }]);
});

test("แบ่งหน้า ขอเกินหน้าสุดท้ายได้หน้าสุดท้าย", async () => {
  for (let i = 0; i < 5; i++) await add({ title: "งาน" + i });
  const r = (await call("GET", "/jobs?limit=2&page=99")).body;
  assert.deepEqual([r.page, r.totalPages, r.total, r.jobs.map((j) => j.title)], [3, 3, 5, ["งาน0"]]);
});

test("แก้ ปิด เปิด และลบ ต้องมีกุญแจของประกาศนั้น", async () => {
  const a = await add(), b = await add({ title: "อื่น" });
  for (const key of [undefined, "wrong", b.manage_key]) {
    assert.equal((await call("PUT", "/jobs/1", JOB, key)).status, 403);
    assert.equal((await call("PATCH", "/jobs/1", { closed: true }, key)).status, 403);
    assert.equal((await call("DELETE", "/jobs/1", undefined, key)).status, 403);
    assert.equal((await call("GET", "/jobs/1/owner", undefined, key)).status, 403);
  }
  assert.equal((await call("GET", "/jobs/1/owner", undefined, a.manage_key)).status, 200);
  assert.equal((await call("PUT", "/jobs/1", { ...JOB, title: "ใหม่" }, a.manage_key)).body.title, "ใหม่");
  assert.equal((await call("PUT", "/jobs/1", {}, a.manage_key)).status, 400);
  assert.equal((await call("PATCH", "/jobs/1", { closed: "yes" }, a.manage_key)).status, 400);
  assert.equal((await call("PATCH", "/jobs/1", { closed: true }, a.manage_key)).body.is_open, false);
  assert.deepEqual(await titles(""), ["อื่น"]);
  assert.equal((await call("GET", "/jobs/1")).body.is_open, false);
  assert.equal((await call("PATCH", "/jobs/1", { closed: false }, a.manage_key)).body.is_open, true);
  assert.equal((await call("DELETE", "/jobs/1", undefined, a.manage_key)).status, 204);
  assert.equal((await call("GET", "/jobs/1")).status, 404);
});

test("ออกกุญแจใหม่แล้วกุญแจเดิมใช้ไม่ได้", async () => {
  const a = await add(), key = await newKey(db, 1);
  assert.equal((await call("GET", "/jobs/1/owner", undefined, a.manage_key)).status, 403);
  assert.equal((await call("GET", "/jobs/1/owner", undefined, key)).status, 200);
  assert.equal(await newKey(db, 99), null);
});

test("เลยวันปิดรับแล้วหายจากรายการ เปิดใหม่ได้", async () => {
  const a = await add({ closes_on: date(0) });
  assert.equal((await titles("")).length, 1);
  await db.query("UPDATE jobs SET closes_on = $1", [date(-1)]);
  assert.equal((await titles("")).length, 0);
  const r = (await call("PATCH", "/jobs/1", { closed: false }, a.manage_key)).body;
  assert.deepEqual([r.is_open, r.closes_on], [true, null]);
});

test("ขอหลายประกาศตามหมายเลข รวมที่ปิดแล้ว", async () => {
  const a = await add();
  await add();
  await call("PATCH", "/jobs/1", { closed: true }, a.manage_key);
  assert.deepEqual((await call("GET", "/jobs?ids=1,2,x,77")).body.jobs.map((j) => j.id), [2, 1]);
  assert.deepEqual((await call("GET", "/jobs?ids=")).body.jobs, []);
});

test("จำกัดจำนวนประกาศต่อชั่วโมง", async () => {
  const results = await Promise.all(Array.from({ length: 33 }, () => call("POST", "/jobs", JOB)));
  assert.equal(results.filter((r) => r.status === 429).length, 3);
});

test("ฐานข้อมูลเวอร์ชัน 1 ใช้ต่อได้ ข้อมูลไม่หาย และไม่ใส่ตัวอย่างซ้ำ", async () => {
  await db.query("DROP TABLE jobs");
  await db.query(`CREATE TABLE jobs (id SERIAL PRIMARY KEY, title VARCHAR(255) NOT NULL, company VARCHAR(255) NOT NULL, location VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('Full-time', 'Part-time', 'Contract', 'Remote')), salary_min INTEGER DEFAULT NULL, salary_max INTEGER DEFAULT NULL,
    description TEXT NOT NULL, requirements TEXT DEFAULT NULL, created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW())`);
  await db.query("INSERT INTO jobs (title, company, location, type, description) VALUES ('เก่า', 'c', 'l', 'Remote', 'd')");
  assert.equal(await migrate(db), false);
  assert.equal(await migrate(db), false);
  const [job] = (await call("GET", "/jobs")).body.jobs;
  assert.deepEqual([job.title, job.contact, job.is_open], ["เก่า", null, true]);
  assert.ok(Math.abs(Date.parse(job.created_at) - Date.now()) < 60_000);
});

test("ประกาศตัวอย่างผ่านกติกาเดียวกับของจริง", async () => {
  await addSamples(db);
  const { jobs } = (await call("GET", "/jobs?limit=50")).body;
  assert.equal(jobs.length, 10);
  for (const job of jobs) assert.deepEqual(checkJob(job).errors, {}, job.title);
});

test("ช่องทางสมัคร", () => {
  const kind = (c) => contactLink(c)?.kind;
  assert.deepEqual(["a@b.co", "02-123-4567", "+66 81 234 5678", "https://x.co/a", "http://localhost:3000"].map(kind), ["email", "phone", "phone", "url", "url"]);
  for (const bad of ["", "a@b", "a@b.co?bcc=x@y.co", "12345", "javascript:alert(1)", "https://", "โทรมาเลย", null]) assert.equal(contactLink(bad), null, bad);
});
