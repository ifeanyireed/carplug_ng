# Database Models, Environment & Service Patterns

## Backend Configuration (`backend/config/config.go`)

- **Server**: `PORT` (default `8080`), `GIN_MODE` (`debug` | `release`), `ALLOWED_ORIGINS` (comma-separated, loopback `localhost`/`127.0.0.1` and `*.vercel.app` permitted in `CORSMiddleware`).
- **Database**: `DATABASE_URL` / `DATABASE_URL_UNPOOLED` (Neon/Postgres) or `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSLMODE`.
- **Startup Guards**: `AUTO_MIGRATE` and `AUTO_SEED` default to `false` (must remain `false` in release).
- **Auth**: `JWT_SECRET`, `JWT_EXPIRATION_HOURS` (default `72`).
- **Integrations**: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `BREVO_API_KEY`, `BREVO_SENDER_NAME`, `BREVO_SENDER_EMAIL`, `PAYSTACK_SECRET_KEY`.

## Frontend Environment (`web_app/.env.local`)

- `NEXT_PUBLIC_API_URL`: Backend API origin (e.g. `https://mycarsng-api-dev.onrender.com` or `http://localhost:8080`).
- `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`: Paystack public key (`pk_test_...` / `pk_live_...`).

## Core Database Tables (`backend/models/`)

1. **`users`**: `id`, `name`, `email` (unique), `phone`, `passwordHash` (bcrypt), `role` (`buyer`|`seller`|`dealer`|`technician`|`admin`), `isVerified`, `kycStatus`.
2. **`vehicles`**: `id`, `title`, `year`, `make`, `model`, `trim`, `bodyType`, `condition` (`Foreign Used (Tokunbo)`|`Nigerian Used`|`Brand New`), `mileage`, `transmission`, `fuelType`, `engineSize`, `vin` (unique), `price`, `marketPriceMin`, `marketPriceMax`, `priceRating` (`great`|`good`|`fair`|`high`), `trustTier` (1–5), `trustTierLabel`, `images` (JSON), `publicLocation`, `exactLocation`, `sellerId`, `sellerType`, `sellerPhone` (masked/hidden for free-tier dealers), `ownerPhone` (private, dashboard-only via `/api/seller/listings`), `healthScore`, `latestInspectionId`, `featured`, document flags (`customsDoc`, `registrationDoc`, `roadworthiness`, `tintPermit`, `policeExtracted`).
3. **`dealer_shops`**: `id`, `slug` (unique), `name`, `tagline`, `logo`, `banner`, `location`, `address`, `rating`, `reviewCount`, `verifiedCAC`, `plan`, `activeListingsCount`, `phone`, `whatsapp`, `email`, `operatingHours`.
4. **`subscriptions`**: `id`, `dealerId`, `plan`, `status` (`active`|`expired`|`grace_period`), `billingCycle`, `listingsLimit`, `price`, `expiresAt`.
5. **`technicians`**: `id`, `name`, `badge`, `avatar`, `rating`, `completedJobs`, `serviceAreas` (JSON), `specialties` (JSON), `workshopAddress`, `availability`, `hourlyRate`.
6. **`inspection_reports`**: `id`, `vehicleId`, `buyerId`, `technicianId`, `inspectionTier`, `status` (`requested`|`in_progress`|`completed`|`cancelled`), `overallScore` (0–100), `categories` (JSON 150-point checklist), `technicianSummary`, `repairCostMin`, `repairCostMax`, `media` (JSON).
7. **`leads`**: `id`, `buyerName`, `buyerPhone`, `buyerCity`, `vehicleId`, `type` (`inspection_request`|`viewing_schedule`|`direct_inquiry`|`concierge`|`whatsapp_click`|`car_swap_tradein`), `status`, `sellerId`, `technicianId`, `note`.
8. **`swap_requests`**: `id`, `customerName`, `customerPhone`, `currentCar`, `appraisedEquity`, `targetCar`, `targetCarPrice`, `platformDiscount`, `netTopUp`, `status`.
9. **`campaigns`**: `id`, `advertiser`, `placement`, `creativeImage`, `budget`, `impressionsDelivered`, `impressionGoal`, `clicks`, `status`, `targetCity`.
10. **`saved_vehicles`**: `id`, `userId`, `vehicleId`, `createdAt`.
11. **`conversations` & `messages`**: Vehicle-scoped buyer–seller threads (`lastMessage`, `lastMessageAt`, `unreadCount`, `readAt`), pushed in real time via `/api/ws` with 15s HTTP polling fallback.
12. **`verifications`**: `id`, `userId`, `entityType` (`customs_sgd`|`seller_nin`|`tech_license`|`dealer_cac`), `entityId`, `documentUrl`, `vin`, `status` (`pending`|`approved`|`rejected`), `notes`, `reviewedBy`.
13. **`transactions`**: `id`, `reference` (unique), `userId`, `type` (`inspection_escrow`|`dealer_subscription`|`ad_campaign`|`tech_payout`), `entityId`, `amount` (NGN), `currency`, `gateway` (`paystack`|`bank_transfer`|`wallet`), `status` (`pending`|`held_in_escrow`|`settled`|`refunded`|`failed`).
14. **`otp_verifications`**: `id`, `email`, `code`, `type` (`signup`|`password_reset`), `expiresAt` (15m), `attempts` (max 5), `isUsed`.

## Frontend Client Patterns (`web_app/src/services/api.ts` & `AuthContext`)

- **Auth Storage**: JWT stored under `localStorage` key `verza_auth_token`, sent as `Authorization: Bearer <token>`.
- **1-Click Role Upgrade**: `upgradeRole(role)` (`PATCH /api/auth/role`) updates `user` and `token` in-place; used in `RoleGuard.tsx`, `/settings`, and `/dealer/vehicles/new` so buyers can activate `seller` or `dealer` portals without re-registering.
- **Data Adapters**: `adaptVehicle` / `adaptInspectionReport` normalize JSON fields from Go models.
