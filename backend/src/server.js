import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { connect, migrate } from "./db.js";
import { addSamples } from "./samples.js";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
if (existsSync(here("../.env"))) process.loadEnvFile(here("../.env"));
const { PORT = 3000, SAMPLE_JOBS = "1", POSTS_PER_HOUR = 20, TRUST_PROXY = 0 } = process.env;

let db;
try {
  db = await connect();
  if (await migrate(db) && SAMPLE_JOBS !== "0") await addSamples(db);
} catch (e) {
  console.error(`ต่อฐานข้อมูลไม่ได้: ${e.message || e.code}\nตรวจค่าใน backend/.env หรือลบไฟล์นั้นเพื่อใช้ฐานข้อมูลในตัว`);
  process.exit(1);
}

const web = here("../../frontend/dist");
const server = createApp(db, { postsPerHour: Number(POSTS_PER_HOUR), trustProxy: Number(TRUST_PROXY), web }).listen(PORT, (e) => {
  if (e) { console.error(e.code === "EADDRINUSE" ? `พอร์ต ${PORT} มีโปรแกรมอื่นใช้อยู่ ตั้ง PORT เป็นเลขอื่น` : e.message); process.exit(1); }
  console.log(`ฐานข้อมูล: ${db.name}\n${existsSync(web) ? "เปิด" : "API อยู่ที่"} http://localhost:${PORT}`);
});

let stopping = false;
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => {
  if (stopping) return;
  stopping = true;
  server.close(async () => { await db.close(); process.exit(0); });
  server.closeIdleConnections();
  setTimeout(() => process.exit(0), 5000).unref();
});
