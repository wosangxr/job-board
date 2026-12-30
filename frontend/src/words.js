// ข้อความทั้งหมดของหน้าเว็บ [ไทย, อังกฤษ]
import { stored } from "./store.js";

const WORDS = {
  app: ["บอร์ดหางาน", "Job board"],
  saved: ["ที่เก็บไว้", "Saved"], mine: ["ประกาศของฉัน", "My posts"], post: ["ติดประกาศงาน", "Post a job"], other_language: ["English", "ภาษาไทย"],
  open_jobs: ["เปิดรับ {0} ตำแหน่ง", "{0} open jobs"], matching: ["พบ {0} ตำแหน่ง", "{0} jobs found"],
  search: ["ค้นหาตำแหน่ง บริษัท หรือสถานที่", "Search title, company or place"], place: ["สถานที่", "Place"], any_place: ["ทุกที่", "Anywhere"],
  min_salary: ["เงินเดือนตั้งแต่", "Salary from"], any_salary: ["เท่าไรก็ได้", "Any"], sort: ["เรียงตาม", "Sort by"],
  sort_new: ["ใหม่ล่าสุด", "Newest"], sort_salary: ["เงินเดือนมากสุด", "Highest salary"], sort_closing: ["ใกล้ปิดรับ", "Closing soon"],
  all: ["ทุกแบบ", "All types"], "Full-time": ["งานประจำ", "Full-time"], "Part-time": ["พาร์ตไทม์", "Part-time"], Contract: ["สัญญาจ้าง", "Contract"], Remote: ["ทำทางไกล", "Remote"],
  clear: ["ล้างตัวกรอง", "Clear filters"], nothing: ["ไม่มีประกาศที่ตรงกับที่ค้น ลองใช้คำสั้นลงหรือล้างตัวกรอง", "No jobs match. Try a shorter word or clear the filters."],
  board_empty: ["ยังไม่มีประกาศบนบอร์ด", "The board is empty"], pages: ["หน้า", "Pages"], previous: ["ก่อนหน้า", "Previous"], next: ["ถัดไป", "Next"],
  baht_month: ["{0} บาท/เดือน", "{0} baht/month"], from: ["{0} ขึ้นไป", "from {0}"], up_to: ["ไม่เกิน {0}", "up to {0}"], negotiable: ["เงินเดือนตามตกลง", "Salary negotiable"],
  hiring: ["รับสมัคร", "Now hiring"], closes: ["ปิดรับ {0}", "Closes {0}"], closed: ["ปิดรับแล้ว", "Closed"], posted: ["ติดประกาศ {0}", "Posted {0}"],
  work: ["รายละเอียดงาน", "The job"], needs: ["คุณสมบัติ", "Requirements"], back: ["กลับไปที่บอร์ด", "Back to the board"],
  apply_email: ["ส่งอีเมลสมัคร", "Apply by email"], apply_phone: ["โทรสมัคร", "Call to apply"], apply_url: ["เปิดหน้าสมัคร", "Open application page"], email_subject: ["สมัครงาน {0}", "Application: {0}"],
  no_contact: ["ประกาศนี้ไม่ได้ใส่ช่องทางสมัคร", "This post has no contact details"], keep: ["ฉีกเก็บไว้", "Tear one off"], kept: ["เก็บไว้แล้ว", "Saved"], copy_link: ["คัดลอกลิงก์ประกาศ", "Copy link"], copied: ["คัดลอกแล้ว", "Copied"], copy_failed: ["คัดลอกไม่ได้ เลือกข้อความแล้วคัดลอกเอง", "Could not copy. Select the text and copy it."],
  warning: ["อย่าโอนเงินหรือส่งรูปบัตรประชาชนก่อนได้คุยกับนายจ้างจริง", "Never send money or a photo of your ID card before speaking with the employer."],
  yours: ["นี่คือประกาศของคุณ", "This is your post"], posted_ok: ["ติดประกาศแล้ว", "Your job is on the board"],
  link_help: ["เก็บลิงก์จัดการไว้ ใครมีลิงก์นี้จะแก้หรือลบประกาศได้ ถ้าล้างข้อมูลเบราว์เซอร์หรือเปลี่ยนเครื่อง ต้องใช้ลิงก์นี้", "Keep the manage link. Anyone with it can edit or delete this post. You need it after clearing your browser or on another device."],
  copy_manage: ["คัดลอกลิงก์จัดการ", "Copy manage link"], edit: ["แก้ไข", "Edit"], close: ["ปิดรับสมัคร", "Close applications"], reopen: ["เปิดรับใหม่", "Reopen"], remove: ["ลบประกาศ", "Delete post"],
  remove_ask: ["ลบประกาศนี้ไหม", "Delete this post?"], remove_note: ["ลบแล้วเอากลับมาไม่ได้ ถ้าได้คนแล้ว ปิดรับสมัครแทนก็ได้", "This cannot be undone. If you have filled the job, you can close applications instead."], cancel: ["ยกเลิก", "Cancel"], removed: ["ลบประกาศแล้ว", "Post deleted"],
  now_closed: ["ปิดรับสมัครแล้ว ประกาศหายจากบอร์ด", "Closed. The post is off the board."], now_open: ["เปิดรับสมัครใหม่แล้ว", "Open again"], link_ok: ["จัดการประกาศนี้จากเครื่องนี้ได้แล้ว", "You can now manage this post on this device"],
  post_title: ["ติดประกาศงาน", "Post a job"], edit_title: ["แก้ประกาศ", "Edit post"], post_help: ["ไม่ต้องสมัครสมาชิก ติดแล้วจะได้ลิงก์สำหรับแก้หรือลบ", "No account needed. You get a link to edit or delete it."],
  title: ["ตำแหน่งงาน", "Job title"], company: ["บริษัทหรือร้าน", "Company"], location: ["สถานที่ทำงาน", "Place of work"], location_help: ["เช่น เชียงใหม่ หรือ ทั่วประเทศ", "For example Chiang Mai, or Anywhere"], type: ["ประเภทงาน", "Job type"],
  salary_min: ["เงินเดือนต่ำสุด (บาท)", "Lowest salary (baht)"], salary_max: ["เงินเดือนสูงสุด (บาท)", "Highest salary (baht)"], salary_help: ["เว้นว่างได้", "Optional"],
  description: ["รายละเอียดงาน", "Description"], requirements: ["คุณสมบัติ", "Requirements"], requirements_help: ["บรรทัดละข้อ เว้นว่างได้", "One per line, optional"],
  contact: ["ช่องทางสมัคร", "How to apply"], contact_help: ["อีเมล เบอร์โทร หรือลิงก์ที่ขึ้นต้นด้วย https:// ทุกคนที่เปิดประกาศจะเห็น", "Email, phone or a link starting with https://. Everyone can see it."], closes_on: ["วันสุดท้ายที่รับ", "Last day to apply"], closes_help: ["เว้นว่างได้ เลยวันแล้วประกาศจะหายจากบอร์ดเอง", "Optional. The post leaves the board after this day."],
  submit: ["ติดประกาศ", "Post it"], save: ["บันทึก", "Save"], saving: ["กำลังบันทึก", "Saving"], changes_saved: ["บันทึกแล้ว", "Changes saved"],
  saved_title: ["งานที่เก็บไว้", "Saved jobs"], saved_empty: ["ยังไม่ได้เก็บงานไหนไว้ เปิดประกาศที่สนใจแล้วกด “ฉีกเก็บไว้”", "Nothing saved yet. Open a job and choose “Tear one off”."], mine_empty: ["ยังไม่มีประกาศที่ติดจากเครื่องนี้", "No posts from this device yet"], this_device: ["รายการนี้เก็บในเบราว์เซอร์นี้เท่านั้น", "This list is kept in this browser only"],
  not_found: ["ไม่พบหน้านี้", "Page not found"], job_gone: ["ไม่พบประกาศนี้ อาจถูกลบไปแล้ว", "This job was not found. It may have been deleted."], loading: ["กำลังโหลด", "Loading"], retry: ["ลองใหม่", "Try again"],
  offline: ["ต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่", "Cannot reach the server. Check your connection and try again."], server_error: ["ระบบมีปัญหา ลองใหม่อีกครั้ง", "Something went wrong. Try again."], too_many: ["ทำรายการบ่อยเกินไป รอหนึ่งชั่วโมงแล้วลองใหม่", "Too many attempts. Try again in an hour."],
  wrong_key: ["ลิงก์จัดการนี้ใช้ไม่ได้แล้ว", "This manage link no longer works"], invalid: ["มีช่องที่ต้องแก้", "Some fields need fixing"], too_large: ["ข้อความยาวเกินไป", "The text is too long"], bad_request: ["ข้อมูลที่ส่งไม่ถูกต้อง", "The request was not valid"], need_link: ["ต้องเปิดลิงก์จัดการของประกาศนี้ก่อนจึงจะแก้ได้", "Open this post's manage link first to edit it"],
  required: ["ต้องกรอกช่องนี้", "Required"], too_short: ["สั้นไป ใส่อย่างน้อย 10 ตัวอักษร", "Too short. Use at least 10 characters."], too_long: ["ยาวเกินไป", "Too long"], bad_text: ["ต้องเป็นข้อความ", "Must be text"], bad_salary: ["ใส่เป็นตัวเลขจำนวนเต็ม ไม่เกิน 10,000,000", "Use a whole number up to 10,000,000"], max_below_min: ["ต้องไม่น้อยกว่าเงินเดือนต่ำสุด", "Must not be below the lowest salary"], bad_contact: ["ใส่อีเมล เบอร์โทร หรือลิงก์ https:// ให้ถูกต้อง", "Enter a valid email, phone number or https:// link"], bad_date: ["วันที่ไม่ถูกต้อง", "Not a valid date"], past_date: ["วันนี้ผ่านไปแล้ว เลือกวันใหม่", "This date has passed. Choose another."],
};

export const lang = () => (stored("lang", "th") === "en" ? "en" : "th");
export const t = (key, ...values) => (WORDS[key]?.[lang() === "en" ? 1 : 0] ?? key).replace(/\{(\d)\}/g, (_all, i) => values[i]);

const locale = () => (lang() === "en" ? "en-GB" : "th-TH");
export const day = (value) => new Date(value).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });
export function ago(value) {
  const days = Math.floor((Date.now() - new Date(value)) / 86_400_000);
  return days > 30 ? day(value) : new Intl.RelativeTimeFormat(locale(), { numeric: "auto" }).format(-Math.max(0, days), "day");
}
export function salary({ salary_min: low, salary_max: high }) {
  const n = (x) => x.toLocaleString("en-US");
  if (low === null && high === null) return t("negotiable");
  return t("baht_month", low === null ? t("up_to", n(high)) : high === null ? t("from", n(low)) : low === high ? n(low) : `${n(low)}–${n(high)}`);
}
