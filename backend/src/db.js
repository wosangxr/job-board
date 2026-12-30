// ต่อ PostgreSQL ที่ตั้งไว้ ถ้าไม่ได้ตั้ง ใช้ PGlite (PostgreSQL ที่รันในโปรแกรมนี้เอง) เก็บใน backend/data
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export async function connect(env = process.env) {
  if (env.DATABASE_URL || env.DB_HOST) {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({
      ...(env.DATABASE_URL ? { connectionString: env.DATABASE_URL }
        : { host: env.DB_HOST, port: Number(env.DB_PORT) || 5432, database: env.DB_NAME || "job_board", user: env.DB_USER || "postgres", password: env.DB_PASSWORD }),
      connectionTimeoutMillis: 5000,
    });
    pool.on("error", (e) => console.error("[db]", e.message));  // สายที่ว่างอยู่หลุด pool จะต่อใหม่เอง
    return { name: "PostgreSQL", query: (sql, values) => pool.query(sql, values), close: () => pool.end() };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const folder = env.DATA_DIR || fileURLToPath(new URL("../data", import.meta.url));
  const unlock = folder.startsWith("memory:") ? () => {} : lock(folder);
  const lite = await PGlite.create(folder);
  return { name: `ฐานข้อมูลในตัว ${folder}`, query: (sql, values) => lite.query(sql, values), close: async () => { await lite.close(); unlock(); } };
}

/** ข้อมูลเสียได้ถ้าสองโปรแกรมเปิดโฟลเดอร์เดียวกันพร้อมกัน */
function lock(folder) {
  const file = `${folder}.lock`;
  if (existsSync(file)) {
    const pid = Number(readFileSync(file, "utf8"));
    let running;
    try { process.kill(pid, 0); running = pid !== process.pid; } catch (e) { running = e.code === "EPERM"; }
    if (running) throw new Error(`ฐานข้อมูลในตัวเปิดอยู่ในโปรแกรมอื่น (PID ${pid}) ให้ปิดก่อน ถ้าแน่ใจว่าปิดแล้วให้ลบ ${file}`);
  }
  mkdirSync(folder, { recursive: true });
  writeFileSync(file, String(process.pid));
  return () => rmSync(file, { force: true });
}

/** สร้างหรือปรับตาราง รันซ้ำได้ คืน true เมื่อเพิ่งสร้างตารางครั้งแรก */
export async function migrate(db) {
  const { rows: [{ server_encoding: encoding }] } = await db.query("SHOW server_encoding");
  if (encoding !== "UTF8") throw new Error(`ฐานข้อมูลนี้เก็บภาษาไทยไม่ได้ (${encoding}) ให้สร้างใหม่ด้วย CREATE DATABASE job_board ENCODING 'UTF8' TEMPLATE template0`);
  const { rows } = await db.query("SELECT data_type FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'jobs' AND column_name = 'created_at'");
  if (!rows.length) {
    await db.query(`CREATE TABLE jobs (
      id           SERIAL PRIMARY KEY,
      title        VARCHAR(255) NOT NULL,
      company      VARCHAR(255) NOT NULL,
      location     VARCHAR(255) NOT NULL,
      type         VARCHAR(50)  NOT NULL CHECK (type IN ('Full-time', 'Part-time', 'Contract', 'Remote')),
      salary_min   INTEGER,
      salary_max   INTEGER,
      description  TEXT NOT NULL,
      requirements TEXT,
      created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
  } else if (rows[0].data_type === "timestamp without time zone") {  // ตารางจากเวอร์ชัน 1
    await db.query("ALTER TABLE jobs ALTER created_at TYPE TIMESTAMPTZ, ALTER updated_at TYPE TIMESTAMPTZ");
  }
  await db.query(`ALTER TABLE jobs
    ADD COLUMN IF NOT EXISTS contact TEXT,
    ADD COLUMN IF NOT EXISTS closes_on DATE,
    ADD COLUMN IF NOT EXISTS closed BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS manage_hash TEXT`);
  await db.query("CREATE INDEX IF NOT EXISTS jobs_newest ON jobs (created_at DESC, id DESC)");
  return !rows.length;
}
