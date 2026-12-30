// ออกลิงก์จัดการใหม่ให้ประกาศ ใช้เมื่อเจ้าของทำลิงก์หาย หรือผู้ดูแลต้องการลบประกาศ
//   npm run manage-link -- หมายเลขประกาศ [ที่อยู่เว็บ]
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { connect, migrate } from "../src/db.js";
import { newKey } from "../src/jobs.js";

const [id, site = `http://localhost:${process.env.PORT || 3000}`] = process.argv.slice(2);
if (!/^[1-9]\d{0,8}$/.test(id || "")) {
  console.log("วิธีใช้: npm run manage-link -- หมายเลขประกาศ [ที่อยู่เว็บ]");
  process.exit(1);
}
const file = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(file)) process.loadEnvFile(file);
try {
  const db = await connect();
  await migrate(db);
  const key = await newKey(db, Number(id));
  console.log(key ? `${site.replace(/\/$/, "")}/jobs/${id}#key=${key}\nลิงก์เดิมของประกาศนี้ใช้ไม่ได้แล้ว` : `ไม่พบประกาศหมายเลข ${id}`);
  await db.close();
} catch (e) {
  console.error(`ต่อฐานข้อมูลไม่ได้: ${e.message || e.code}`);
  process.exitCode = 1;
}
