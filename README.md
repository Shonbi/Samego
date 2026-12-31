# SAMEGO — เว็บรีวิวและเครดิตวง (GitHub Pages + Supabase)

เว็บรีวิวและเครดิตผลงานของวงดนตรี **SAMEGO** แบบ Static Site สำหรับโฮสต์บน **GitHub Pages (`github.io`)** พร้อมฐานข้อมูล PostgreSQL, ระบบอัปโหลดรูปภาพ และระบบล็อกอินหลังบ้านบน **Supabase**

## โครงสร้างระบบใหม่
- **หน้าเว็บ (Hosting)**: Next.js Static Export (`output: "export"`) อัปขึ้น GitHub Pages อัตโนมัติผ่าน `.github/workflows/deploy.yml`
- **ฐานข้อมูล (Database)**: Supabase PostgreSQL (`public.gigs`, `public.reviews`, `public.admin_users`) พร้อม Row Level Security (RLS)
- **รูปภาพรีวิว (Storage)**: Supabase Storage Bucket ชื่อ `review-images`
- **ระบบหลังบ้าน (`/admin`)**: Supabase Auth (Email + Password) ตรวจสิทธิ์ผ่านตาราง `public.admin_users`

---

## ขั้นตอนที่ 1: ตั้งค่า Supabase

1. สร้างโปรเจกต์ใหม่ที่ [supabase.com](https://supabase.com/)
2. เปิด **SQL Editor → New query** แล้วคัดลอกโค้ดทั้งหมดจากไฟล์ `supabase/schema.sql` ไปรัน (**Run**)
   - สร้างตาราง `gigs`, `reviews`, `admin_users`
   - ตั้งค่า Row Level Security (RLS)
   - สร้าง Storage bucket `review-images` สำหรับเก็บรูปภาพรีวิว
3. *(ทางเลือก — ย้ายรีวิวเดิม 12 รายการ)* เปิด **SQL Editor → New query** แล้วรันไฟล์ `supabase/seed_existing_reviews.sql` เพื่อนำเข้ารีวิวเดิมทั้งหมด
4. สร้างบัญชีแอดมินสำหรับเข้าหน้า `/admin`:
   - ไปที่ **Authentication → Users → Add user → Create new user** ใส่อีเมลและรหัสผ่านที่ต้องการ (ติ๊ก **Auto Confirm User**)
   - ไปที่ **SQL Editor** แล้วรันคำสั่งนี้ (เปลี่ยนเป็นอีเมลของคุณ):
     ```sql
     insert into public.admin_users (email)
     values ('your-admin@example.com')
     on conflict (email) do nothing;
     ```
   - *(แนะนำ)* ไปที่ **Authentication → Sign In / Providers** แล้วปิด **Allow new users to sign up**
5. คัดลอกค่าเชื่อมต่อจาก **Project Settings → API**:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **Publishable / anon public key** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)

---

## ขั้นตอนที่ 2: อัปขึ้น GitHub Pages (`github.io`)

1. สร้าง Repository บน GitHub (เช่น `samego-review` หรือ `<username>.github.io`) แล้ว push โค้ดนี้ขึ้นสาขา `main`
2. ไปที่หน้า Repository บน GitHub → **Settings → Secrets and variables → Actions** → เพิ่ม **Repository secrets** 2 ค่า:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL จาก Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon public key จาก Supabase
3. ไปที่ **Settings → Pages → Build and deployment → Source** เลือกเป็น **GitHub Actions**
4. ทุกครั้งที่ push ขึ้น `main` (หรือกดรันเองในแท็บ **Actions → Deploy to GitHub Pages**) ระบบจะ build และเผยแพร่เว็บให้อัตโนมัติ:
   - ถ้าชื่อ repo ลงท้ายด้วย `.github.io` เว็บจะอยู่ที่ `https://<username>.github.io/`
   - ถ้าชื่อ repo ทั่วไป (เช่น `band-review`) เว็บจะอยู่ที่ `https://<username>.github.io/band-review/` (Workflow ตั้งค่า `basePath` ให้อัตโนมัติ)
   - ถ้าใช้ Custom Domain ให้เพิ่ม Actions Variable ชื่อ `NEXT_PUBLIC_BASE_PATH` โดยปล่อยค่าว่างไว้หรือใส่ `/`

---

## การรันทดสอบในเครื่อง (Local Development)

1. ใส่ค่า `NEXT_PUBLIC_SUPABASE_URL` และ `NEXT_PUBLIC_SUPABASE_ANON_KEY` ลงในไฟล์ `.env.local` (ดูตัวอย่างจาก `.env.example`)
2. รันคำสั่ง:
   ```bash
   npm install
   npm run dev
   ```
3. เปิดดูที่ `http://localhost:3000`
