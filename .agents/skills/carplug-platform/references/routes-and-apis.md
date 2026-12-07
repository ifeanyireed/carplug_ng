# Verified Routes & API Endpoints

## Frontend App Router (`web_app/src/app`)

- **Public & Marketplace**: `/`, `/buyer/search`, `/buyer/vehicles/[id]`, `/buyer/compare`, `/buyer/map`, `/buyer/concierge`, `/buyer/imports`, `/buyer/swap`, `/swap`, `/dealers`, `/shops`, `/shops/[slug]`, `/blog`, `/blog/[slug]`, `/pricing`, `/advertise`, `/saved`, `/vehicle-collection`, `/settings`
- **Legal**: `/terms`, `/privacy`, `/cookies`, `/acceptable-use`, `/refund-policy`, `/returns-and-refunds`, `/shipping`, `/shipping-policy`
- **Buyer**: `/buyer/garage`, `/buyer/messages`, `/buyer/messages/[id]`, `/buyer/inspections/book/[vehicleId]`, `/buyer/inspections/book/[vehicleId]/technicians`, `/buyer/inspections/[id]/tracker`, `/buyer/inspections/[id]/report`
- **Private Seller**: `/seller/onboard`, `/seller/dashboard`, `/seller/listings`, `/seller/sell`, `/seller/messages`
- **Dealer**: `/dealer/dashboard`, `/dealer/shop`, `/dealer/vehicles`, `/dealer/vehicles/new`, `/dealer/leads`, `/dealer/messages`, `/dealer/subscription`
- **Technician**: `/technician/onboard`, `/technician/dashboard`, `/technician/inspections`, `/technician/inspections/[id]/checklist`, `/technician/inspections/[id]/composer`, `/technician/earnings`
- **Admin**: `/admin/dashboard`, `/admin/users`, `/admin/design`, `/admin/listings`, `/admin/verifications`, `/admin/leads`, `/admin/swaps`, `/admin/payments`, `/admin/blog`, `/admin/advertising`

## Backend API (`backend/routes/routes.go`, `/api` prefix)

- **Health**: `GET /health`
- **Auth**: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PUT /auth/profile`, `PUT /auth/password`, `PATCH /auth/role`, `POST /auth/upgrade-role`, `POST /auth/verify-otp`, `POST /auth/resend-otp`, `POST /auth/forgot-password`, `POST /auth/reset-password`
- **Vehicles & Seller Portfolio**: `GET /vehicles`, `GET /vehicles/:id`, `GET /vehicles/:id/contact`, `POST /vehicles`, `PUT /vehicles/:id`, `DELETE /vehicles/:id`, `GET /seller/listings`, `DELETE /seller/listings/:id`
- **Valuation**: `GET|POST /valuation/estimate`
- **Dealers**: `GET /dealers`, `GET /dealers/me`, `GET /dealers/me/subscription`, `POST /dealers/subscription/upgrade`, `GET /dealers/:id`, `GET /dealers/:id/inventory`, `POST /dealers`, `PUT /dealers/:id`
- **Technicians & Inspections**: `GET /technicians`, `GET /technicians/me/inspections`, `GET /technicians/:id`, `GET /inspections`, `GET /inspections/:id`, `POST /inspections/ai-summary`, `POST /inspections`, `PATCH /inspections/:id/status`, `POST /inspections/:id/report`
- **Leads, Swaps, Campaigns**: `POST /leads`, `POST /leads/concierge-match`, `GET /leads`, `PATCH /leads/:id/status`, `GET /swaps`, `POST /swaps`, `PATCH /swaps/:id/status`, `GET /campaigns`, `POST /campaigns`, `PATCH /campaigns/:id/status`
- **Saved Vehicles & Uploads**: `GET /saved-vehicles`, `GET /saved-vehicles/ids`, `POST /saved-vehicles/:vehicleId`, `DELETE /saved-vehicles/:vehicleId`, `POST /saved-vehicles/toggle/:vehicleId`, `POST /upload/images`
- **Messaging & WebSocket**: `GET /ws`, `POST /conversations`, `GET /conversations`, `GET /conversations/:id`, `GET /conversations/:id/messages`, `POST /conversations/:id/messages`
- **KYC & Payments**: `POST /verifications`, `GET /verifications/me`, `GET /verifications`, `PATCH /verifications/:id/status`, `POST /payments/webhook`, `GET /payments/verify/:reference`, `GET /payments/transactions`, `GET /payments/wallet`, `POST /payments/initialize`, `POST /payments/payout`, `PATCH /payments/payouts/:id/status`
- **Blog**: `GET /blog/posts`, `GET /blog/posts/:slug`, `GET /blog/categories`, `GET /blog/tags`
- **Site Config (Landing & Footer CMS)**: `GET /site-config/landing`, `PUT /admin/site-config/landing`
- **Admin**: `GET /admin/metrics`, `GET /admin/users`, `PATCH /admin/users/:id/subscription`, `GET /admin/flagged-listings`, `PATCH /admin/listings/:id/status`, plus CRUD under `/admin/blog/{posts,categories,tags}`
