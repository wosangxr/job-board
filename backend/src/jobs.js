// คำสั่งฐานข้อมูลของประกาศงาน
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const OPEN = "(NOT closed AND (closes_on IS NULL OR closes_on >= (now() AT TIME ZONE 'Asia/Bangkok')::date))";
const COLUMNS = `id, title, company, location, type, salary_min, salary_max, description, requirements, contact,
  closes_on::text AS closes_on, closed, ${OPEN} AS is_open, created_at, updated_at`;
const FIELDS = ["title", "company", "location", "type", "salary_min", "salary_max", "description", "requirements", "contact", "closes_on"];
const SORTS = {
  new: "created_at DESC, id DESC",
  salary: "COALESCE(salary_max, salary_min) DESC NULLS LAST, id DESC",
  closing: "closes_on ASC NULLS LAST, id DESC",
};
const hash = (key) => createHash("sha256").update(key).digest("hex");
const like = (text) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

export async function list(db, { search, location, type, min_salary, sort, page, limit }) {
  const where = [OPEN], values = [];
  const add = (sql, value) => { values.push(value); where.push(sql.replaceAll("?", `$${values.length}`)); };
  for (const word of search.split(/\s+/).filter(Boolean).slice(0, 8)) add("(title ILIKE ? OR company ILIKE ? OR location ILIKE ?)", like(word));
  if (location) add("location ILIKE ?", like(location));
  if (type) add("type = ?", type);
  if (min_salary) add("COALESCE(salary_max, salary_min) >= ?", min_salary);

  const { rows: [{ total }] } = await db.query(`SELECT COUNT(*)::int AS total FROM jobs WHERE ${where.join(" AND ")}`, values);
  const totalPages = Math.ceil(total / limit), at = Math.min(page, Math.max(1, totalPages));
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM jobs WHERE ${where.join(" AND ")} ORDER BY ${Object.hasOwn(SORTS, sort) ? SORTS[sort] : SORTS.new}
    LIMIT $${values.length + 1} OFFSET $${values.length + 2}`, [...values, limit, (at - 1) * limit]);
  return { jobs: rows, total, page: at, totalPages };
}

/** ประกาศตามหมายเลข รวมที่ปิดแล้ว ใช้กับรายการที่เก็บไว้ในเครื่องผู้ใช้ */
export async function byIds(db, ids) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM jobs WHERE id = ANY($1::int[]) ORDER BY ${SORTS.new}`, [ids]);
  return rows;
}

export async function places(db) {
  const { rows } = await db.query(`SELECT location, COUNT(*)::int AS count FROM jobs WHERE ${OPEN} GROUP BY location ORDER BY count DESC, location LIMIT 100`);
  return rows;
}

export async function get(db, id) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM jobs WHERE id = $1`, [id]);
  return rows[0];
}

export async function create(db, job) {
  const key = randomBytes(24).toString("base64url");
  const { rows } = await db.query(`INSERT INTO jobs (${FIELDS}, manage_hash) VALUES (${FIELDS.map((_, i) => `$${i + 1}`)}, $${FIELDS.length + 1}) RETURNING ${COLUMNS}`,
    [...FIELDS.map((f) => job[f]), hash(key)]);
  return { job: rows[0], key };
}

export async function update(db, id, job) {
  const { rows } = await db.query(`UPDATE jobs SET ${FIELDS.map((f, i) => `${f} = $${i + 2}`)}, updated_at = now() WHERE id = $1 RETURNING ${COLUMNS}`, [id, ...FIELDS.map((f) => job[f])]);
  return rows[0];
}

/** เปิดรับใหม่จะล้างวันปิดที่ผ่านไปแล้ว ไม่อย่างนั้นประกาศยังปิดอยู่ */
export async function setClosed(db, id, closed) {
  const { rows } = await db.query(`UPDATE jobs SET closed = $2, updated_at = now(),
    closes_on = CASE WHEN NOT $2 AND closes_on < (now() AT TIME ZONE 'Asia/Bangkok')::date THEN NULL ELSE closes_on END
    WHERE id = $1 RETURNING ${COLUMNS}`, [id, closed]);
  return rows[0];
}

export const remove = (db, id) => db.query("DELETE FROM jobs WHERE id = $1", [id]);

export async function isOwner(db, id, key) {
  const { rows } = await db.query("SELECT manage_hash FROM jobs WHERE id = $1", [id]);
  return Boolean(key && rows[0]?.manage_hash) && timingSafeEqual(Buffer.from(rows[0].manage_hash), Buffer.from(hash(key)));
}

/** ออกกุญแจใหม่ กุญแจเดิมใช้ไม่ได้อีก */
export async function newKey(db, id) {
  const key = randomBytes(24).toString("base64url");
  const { rows } = await db.query("UPDATE jobs SET manage_hash = $2 WHERE id = $1 RETURNING id", [id, hash(key)]);
  return rows.length ? key : null;
}
