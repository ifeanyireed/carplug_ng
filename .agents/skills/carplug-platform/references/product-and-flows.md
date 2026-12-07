# Product Vocabulary & Operational Flows

## Domain Vocabulary

- **Trust Tier**: Five-level verification ladder for listings (not "verification badge").
- **Vehicle Health Report**: Technician-filed, scored, media-backed inspection output (not "inspection report").
- **Price Score**: Vehicle price rated against comparable market range (`Great Deal`, `Fair Price`, `High`).
- **Garage**: Buyer's saved cars, collections, and alerts (`/buyer/garage`).
- **Shop**: Dealer's public storefront (`/shops/[slug]`).
- **Lead**: Tracked, routable buyer interest unit (in-app chat, WhatsApp click, swap trade-in, concierge).
- **Concierge Request**: Buyer's "Find It For Me" brief matched against live inventory (`/buyer/concierge`).

## 12 Operational Verification Flows

1. **Auth, Onboarding & RBAC**: Brevo 6-digit OTP verification, privilege-escalation defense (`role` forced to `buyer` on public signup), dev-only `DemoRoleSwitcher`, and frontend `RoleGuard`.
2. **Discovery, Search & Valuation**: Homepage category tabs (All, Brand New, Tokunbo, Nigerian Used), `/buyer/search` parametric filters, Price Score comps, `/saved`, and `/buyer/compare`.
3. **Private Seller Listing & Ownership**: `/seller/sell` algorithmic valuation estimate, Cloudinary image upload, and `PUT /api/vehicles/:id` cross-tenant `403` protection.
4. **Dealer Storefronts & Quotas**: `/dealers`, `/shops/[slug]`, `/dealer/shop` editor, `SubscriptionHelper.ts` quota enforcement, Paystack plan upgrade, and `whatsapp_click` lead logging.
5. **Car Swaps & Trade-In Routing**: `/swap` equity & net top-up calculation, `car_swap_tradein` lead creation, and `/admin/swaps` moderation.
6. **150-Point Inspection & Escrow**: `POST /api/payments/initialize` (`held_in_escrow`), `/technician/inspections/[id]/checklist`, and atomic `POST /api/inspections/:id/report` (escrow release + Trust Tier 5 + health score), plus `/technician/earnings` payout requests.
7. **In-App Messaging & WebSocket**: Masked seller contact -> `/buyer/messages` thread -> Gorilla WebSocket (`/api/ws`) real-time broadcast.
8. **KYC & Document Verification**: Seller NIN / Dealer CAC / Customs SGD uploads -> `/admin/verifications` approval side-effects (`CustomsStatus`, `VerifiedCAC`, `KYCStatus`).
9. **Financial Ledger & Webhooks**: `POST /api/payments/webhook` HMAC SHA-512 validation, `GET /api/payments/verify/:reference`, and `/admin/payments` payout governance.
10. **VIP Concierge & District Map**: `/buyer/concierge` (`POST /api/leads/concierge-match`) and `/buyer/map` district clustering (Lekki Phase 1, Victoria Island, Ikeja GRA).
11. **Editorial Blog & Advertising**: `/blog`, `/blog/[slug]`, `/admin/blog` CMS, `/advertise`, and `/admin/advertising`.
12. **Admin Governance & Health**: `GET /api/health`, `/admin/dashboard` metrics, `/admin/listings` moderation, and Next.js error boundaries.
