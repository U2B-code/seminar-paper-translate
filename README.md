# Seminar Paper Translate — Frailty Paper Reader

อ่าน paper **"Real-Time Frailty Detection for Elderly Care in Indoor Environments"** (ECTI-CIT Vol.20 No.4, 2026) ในหน้าตาเหมือนต้นฉบับ 100% พร้อมคลิกแปลได้ทุกคำ

- **คลิกคำ** → ความหมายตามบริบทของ paper + ความหมายทั่วไป + คำแปลทั้งประโยค
- **EN ⇄ ไทย** (ปุ่มขวาบน หรือกด `T`) → สลับทั้ง paper เป็นภาษาไทยในเลย์เอาต์เดิม
- **คำเฉพาะบริบท** → ขีดเส้นประใต้คำที่ความหมายใน paper ต่างจากความหมายทั่วไป
- ปุ่ม **อธิบาย** บนทุกรูป/ตาราง, คลิกแถวในตารางที่ 1 และบรรทัด pseudocode ในรูปที่ 3 ได้

## เปิดใช้งาน
- ออนไลน์: GitHub Pages ของ repo นี้
- ออฟไลน์: ดาวน์โหลด แล้วดับเบิลคลิก `site/index.html`

## แก้คำแปลแล้ว build ใหม่
- คำแปลประโยค: `build/th/*.tsv` · คำศัพท์: `build/gloss/*.tsv`
```bash
pip install pymupdf
python3 build/extract.py && python3 build/segment.py && python3 build/assemble.py
```
