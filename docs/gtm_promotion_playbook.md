# Eirady (`إيرادي`) — Micro‑SaaS Go‑to‑Market & Promotion Playbook

> [!TIP]
> **Core Positioning:** *"إيرادي — دفتر إيجارات مالي ذكي لملاك العقارات في مصر"* (Eirady — Smart financial rent ledger for landlords in Egypt). Lead with **financial accuracy** (oldest-first payment splitting, isolated security deposits, instant WhatsApp/PDF receipts, and accountant-ready Excel reports) rather than generic "property ERP" buzzwords.

---

## 1. Paymob Production Go‑Live Checklist

Before switching `BILLING_PROVIDER=paymob` in production:

1. **Merchant Verification**: Submit your Paymob Egypt merchant profile with your domain and the three live bilingual compliance pages shipped in this branch:
   - `/terms` (شروط الاستخدام)
   - `/privacy` (سياسة الخصوصية)
   - `/refund-policy` (سياسة الإلغاء والاسترداد)
   *(Have a local lawyer review the templates against your commercial entity details before going live.)*
2. **Enable Three Egyptian Payment Integrations in Paymob Dashboard**:
   - **Online Card (3DS)**: Visa, Mastercard, and **Meeza** cards.
   - **Mobile Wallets**: Vodafone Cash, Orange Cash, Etisalat Cash.
   - **Aggregator / Kiosk**: Fawry / Aman reference codes.
3. **Configure Webhook & Secrets**:
   - Set Paymob Processed Callback URL to `https://<api-domain>/api/v1/billing/webhooks/paymob` and Redirection URL to `https://<app-domain>/billing/return`.
   - Populate `PAYMOB_SECRET_KEY`, `PAYMOB_PUBLIC_KEY`, `PAYMOB_HMAC_SECRET`, and comma-separated `PAYMOB_INTEGRATION_IDS` in `.env.prod`.

---

## 2. Tiered Packaging & Unit Economics (`EGP`)

| Tier | Monthly | Annual (2 mo free) | Target Segment | Conversion Trigger |
|---|---:|---:|---|---|
| **Free** | 0 EGP | 0 EGP | 1–2 units (individual apartment owners) | Hits 3rd unit, wants Excel export, or wants custom office branding |
| **Starter** | 149 EGP | 1,490 EGP | 3–6 units (small family houses & growing landlords) | Outgrows 6 units / 3 properties, or wants upcoming WhatsApp reminders & tenant portal |
| **Pro** ⭐ | 349 EGP | 3,490 EGP | 7–25 units (family building owners & multi-building landlords) | Outgrows 25 units, or needs 1,500 msgs/mo & utility meter re-billing |
| **Business** | 799 EGP | 7,990 EGP | 26–100 units (towers, property managers & family offices) | High-volume portfolio ceiling |

- **Founding 100 Offer**: Offer the first 100 annual subscribers a locked-in founding rate ("سعر المؤسسين مدى الحياة") to generate upfront cash flow and loyal case-study landlords.

---

## 3. Built‑In Product-Led Growth Loops

```mermaid
flowchart LR
  A["New Landlord Signup"] --> B["14-Day Free Pro Trial (No Card)"]
  B --> C["Adds Units + Sends WhatsApp/PDF Receipt"]
  C --> D{"Converts to Paid?"}
  D -->|Yes| E["Branded Office Receipts + Excel Exports"]
  D -->|Stays on Free| F["Receipts Carry 'Powered by Eirady' Badge"]
  F --> G["Tenants & Co-Owners Discover Eirady"]
  G --> A
```

1. **Viral Receipt Footer Loop**: Every Free-tier payment receipt and WhatsApp receipt summary automatically appends *"مدعوم بواسطة إيرادي (Eirady)"*. Many Egyptian tenants are themselves small apartment landlords — turning routine monthly rent collection into zero-cost acquisition.
2. **48-Hour Activation Milestone**: Focus onboarding on getting new trial users to complete **1 Property → 1 Active Lease → 1 Recorded Payment + WhatsApp Receipt** within their first session.
3. **Zero-Hostage Soft Downgrade**: Highlighting *"بياناتك ملكك دائماً حتى لو انتهى اشتراكك"* directly on `/pricing` removes the #1 fear preventing spreadsheet users from migrating to a SaaS ledger.

---

## 4. High‑ROI Egyptian Acquisition Channels

### A. Short-Form Video (TikTok, Instagram Reels, Facebook Reels)
Record 45–60 second screen-walkthrough clips in plain Egyptian Arabic showing real problems:
1. *"مستأجر حولك 20,000 إنستاباي وعليه متأخر من الشهر اللي فات — إزاي تقسمها صح في 5 ثواني؟"* (Demoing FIFO payment allocation + advance credit).
2. *"ليه غلط تحسب تأمين الشقة مع إيراد الإيجار الشهري؟"* (Demoing the isolated Deposit Vault vs. Net Profit).
3. *"إزاي تبعت إيصال إيجار رسمي للمستأجر على واتساب بضغطة زر."*

### B. Targeted Communities & Partnerships
- **Egyptian Real-Estate & Landlord Facebook Groups**: Share the free **Arabic Landlord User Guide PDF** (`/docs/eirady-user-guide-ar.pdf`) and a free Excel-vs-Eirady checklist in Maadi, Nasr City, New Cairo, Sheikh Zayed, Smouha, and Mansoura property groups.
- **Accountants & Real-Estate Brokers**: Partner with local neighborhood brokers (*سماسرة ومكاتب عقارات*) and CPAs — give them a 25% recurring referral commission or free `Pro` account when they onboard landlord clients who want clean monthly Excel statements.

### C. High-Intent Arabic SEO Pages
Target low-competition, high-intent Arabic queries:
- `برنامج إدارة عقارات وإيجارات في مصر`
- `نموذج إيصال استلام إيجار شقة PDF`
- `حساب متأخرات الإيجار والمصروفات للعمارات`

---

## 5. Next Roadmap Releases as Marketing Launches

Treat each upcoming roadmap phase (`Phases B–F`) as a dedicated product launch event to re-engage expired trials:
1. **Launch 2 (Phase B)**: *"أخيراً: تذكيرات الإيجار التلقائية على واتساب قبل ميعاد القسط"* (Strongest Pro upgrade driver).
2. **Launch 3 (Phase C)**: *"جدّد عقد الإيجار واطبع عقد عربي جاهز في دقيقة"* (Strongest Starter/Pro hook).
3. **Launch 4 (Phase D)**: *"بوابة المستأجر: خلي المستأجر يرفع صورة تحويل إنستاباي بنفسه"*.
