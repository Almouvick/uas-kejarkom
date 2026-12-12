# UAS Kejarkom — Brute Force Detector

Sistem deteksi dan mitigasi serangan brute force pada aplikasi web dengan notifikasi real-time berbasis Telegram.

**Demo:** https://uas-kejarkom-mzz2.vercel.app

---

## Konsep Sistem

Serangan brute force adalah teknik penyerangan di mana penyerang mencoba banyak kombinasi password secara otomatis dan berulang dalam waktu singkat. Sistem ini mendeteksi pola tersebut, memblokir sumber serangan secara otomatis, dan mengirim peringatan ke administrator melalui Telegram.

---

## Komponen Utama

| Komponen | Teknologi | Fungsi |
|---|---|---|
| Website | Next.js 16, TypeScript | Halaman login, dashboard monitoring |
| Database | Supabase (PostgreSQL) | Menyimpan log login dan daftar IP diblokir |
| Autentikasi | Supabase Auth | Verifikasi email & password |
| Deteksi | `lib/brute-force.ts` | Hitung percobaan gagal, blokir IP |
| Notifikasi | Telegram Bot API | Kirim alert ke HP administrator |
| Simulasi | Python (`attack_simulator.py`) | Simulasi serangan untuk pengujian |

---