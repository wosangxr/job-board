// กติกาของประกาศงาน ใช้ชุดเดียวกันทั้งหน้าเว็บและ API
export const TYPES = ["Full-time", "Part-time", "Contract", "Remote"];
export const MAX_SALARY = 10_000_000;
const TEXT = { title: [1, 150], company: [1, 150], location: [1, 150], description: [10, 10_000], requirements: [0, 5_000], contact: [1, 300] };
const OPTIONAL = ["requirements"];

/** วันนี้ตามเวลาไทย รูปแบบ YYYY-MM-DD */
export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });

/** แปลงช่องทางสมัครเป็นลิงก์ที่กดได้ คืน null ถ้าไม่ใช่อีเมล เบอร์โทร หรือลิงก์เว็บ */
export function contactLink(contact) {
  const text = (contact || "").trim();
  if (/^https?:\/\//i.test(text)) return URL.canParse(text) ? { kind: "url", href: text } : null;
  if (/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&.]{2,}$/.test(text)) return { kind: "email", href: `mailto:${text}` };
  const digits = text.replace(/[\s().-]/g, "");
  if (/^(\+\d{8,15}|0\d{8,9})$/.test(digits)) return { kind: "phone", href: `tel:${digits}` };
  return null;
}

/** คืน { errors: { ช่อง: รหัสข้อผิดพลาด }, job: ข้อมูลที่จัดรูปแล้ว } */
export function checkJob(input) {
  const source = input && typeof input === "object" ? input : {}, errors = {}, job = {};
  for (const [name, [min, max]] of Object.entries(TEXT)) {
    const raw = source[name] ?? "";
    if (typeof raw !== "string") { errors[name] = "bad_text"; continue; }
    const value = raw.replaceAll("\0", "").replaceAll("\r\n", "\n").trim();
    if (!value && !OPTIONAL.includes(name)) errors[name] = "required";
    else if (value.length < min) errors[name] = "too_short";
    else if (value.length > max) errors[name] = "too_long";
    job[name] = value || null;
  }
  if (!errors.contact && !contactLink(job.contact)) errors.contact = "bad_contact";

  job.type = source.type;
  if (!TYPES.includes(source.type)) errors.type = "required";

  for (const name of ["salary_min", "salary_max"]) {
    const raw = source[name];
    job[name] = null;
    if (raw === undefined || raw === null || raw === "") continue;
    const value = typeof raw === "string" && /^\d+$/.test(raw.trim()) ? Number(raw) : raw;
    if (!Number.isInteger(value) || value < 0 || value > MAX_SALARY) errors[name] = "bad_salary";
    else job[name] = value;
  }
  if (job.salary_min !== null && job.salary_max !== null && job.salary_min > job.salary_max) errors.salary_max = "max_below_min";

  job.closes_on = source.closes_on || null;
  if (job.closes_on !== null) {
    const date = typeof job.closes_on === "string" && /^\d{4}-\d{2}-\d{2}$/.test(job.closes_on) ? new Date(job.closes_on + "T00:00:00Z") : NaN;
    if (Number.isNaN(+date) || date.toISOString().slice(0, 10) !== job.closes_on) errors.closes_on = "bad_date";
    else if (job.closes_on < today()) errors.closes_on = "past_date";
  }
  return { errors, job };
}
