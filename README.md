# บอร์ดหางาน

เว็บติดประกาศรับสมัครงาน ค้นหาและลงประกาศได้โดยไม่ต้องสมัครสมาชิก

![หน้าบอร์ด](docs/board.png)

สีกระดาษบอกประเภทงาน เปิดประกาศแล้วฉีกแถบท้ายใบเก็บไว้ดูทีหลังได้

![หน้าประกาศ](docs/job.png)

## เริ่มใช้

ต้องมี Node.js 22.22 ขึ้นไป ไม่ต้องลงฐานข้อมูล

```bash
npm install
npm run build
npm start
```

เปิด <http://localhost:3000> ครั้งแรกจะมีประกาศตัวอย่าง 10 ใบ

ข้อมูลเก็บใน `backend/data` ถ้าจะเริ่มใหม่ ให้ปิดโปรแกรมแล้วลบโฟลเดอร์นี้

### ใช้ Docker กับ PostgreSQL

```bash
docker compose up --build
```

ก่อนเปิดให้คนอื่นใช้ สร้างไฟล์ `.env` ที่โฟลเดอร์นี้:

```ini
DB_PASSWORD=รหัสที่เดายาก
SAMPLE_JOBS=0
```

รหัสผ่านมีผลตอนสร้างฐานข้อมูลครั้งแรกเท่านั้น

### ใช้ PostgreSQL ที่มีอยู่แล้ว

```sql
CREATE DATABASE job_board ENCODING 'UTF8' TEMPLATE template0;
```

คัดลอก `backend/.env.example` เป็น `backend/.env` แล้วใส่ค่า ตารางสร้างให้เองตอนเปิด

## ใช้งาน

- **หางาน:** ค้นหลายคำพร้อมกันได้ กรองตามสถานที่ ประเภท เงินเดือน และส่งลิงก์ผลค้นหาให้คนอื่นได้
- **สมัคร:** ปุ่มสมัครเปิดอีเมล โทรศัพท์ หรือหน้าสมัครของนายจ้าง
- **ลงประกาศ:** ติดแล้วจะได้ **ลิงก์จัดการ** ใครมีลิงก์นี้แก้ ปิดรับ หรือลบประกาศได้ เก็บไว้ให้ดี
- **ลิงก์หาย หรือผู้ดูแลต้องการลบประกาศ:** ออกลิงก์ใหม่ด้วยคำสั่งนี้ ถ้าใช้ฐานข้อมูลในตัวให้ปิดโปรแกรมก่อน

```bash
npm run manage-link -- 12 https://ที่อยู่เว็บ
```

## พัฒนา

| คำสั่ง | ทำอะไร |
|---|---|
| `npm run dev` | เปิด API และเว็บ แก้แล้วเห็นผลทันทีที่ <http://localhost:5173> |
| `npm test` | ทดสอบ API ด้วยฐานข้อมูลในหน่วยความจำ |
| `npm run lint` | ตรวจโค้ด |

```text
shared/job.js      กติกาของประกาศ ใช้ทั้งเว็บและ API
backend/src/       Express: app.js เส้นทาง, jobs.js คำสั่ง SQL, db.js ฐานข้อมูล
frontend/src/      React: pages/ หน้าเว็บ, words.js ข้อความไทยและอังกฤษ
```

## API

| เส้นทาง | ทำอะไร |
|---|---|
| `GET /api/jobs` | รายการ รับ `search` `location` `type` `min_salary` `sort` (`new` `salary` `closing`) `page` `limit` (ไม่เกิน 50) |
| `GET /api/jobs/:id` | ประกาศเดียว |
| `POST /api/jobs` | ลงประกาศ คำตอบมี `manage_key` ให้ครั้งเดียว |
| `PUT /api/jobs/:id` | แก้ทั้งใบ |
| `PATCH /api/jobs/:id` | `{"closed": true}` ปิดรับ หรือ `false` เปิดใหม่ |
| `DELETE /api/jobs/:id` | ลบ |

สามเส้นทางท้ายต้องส่งกุญแจในหัว `X-Manage-Key`

ช่องที่ต้องมี: `title` `company` `location` `type` (`Full-time` `Part-time` `Contract` `Remote`) `description` `contact` ถ้าข้อมูลผิดจะได้ `400` พร้อม `fields` บอกว่าช่องไหน

## สัญญาอนุญาต

MIT ส่วนฟอนต์ Bai Jamjuree และ IBM Plex Sans Thai Looped ใช้ SIL Open Font License
