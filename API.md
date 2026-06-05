# AgriConnect API

Base URL: `http://localhost:5000`

## Auth

- `POST /api/auth/signup` creates farmer, buyer, service provider, admin, warehouse partner, or finance partner users.
- `POST /api/auth/signin` returns JWT and refresh token.
- `POST /api/auth/refresh` exchanges a valid refresh token for a new JWT.
- `POST /api/auth/otp/verify` simulates OTP verification for mobile rural onboarding.
- `POST /api/auth/signout` clears the auth cookie.

## Marketplace

- `GET /api/marketplace/crops` lists active crop listings. Supports `commodity`, `district`, and `limit`.
- `GET /api/marketplace/crops/:cropId` returns a crop listing with farmer trust/KYC summary.
- `POST /api/marketplace/crops` creates a farmer crop listing.
- `POST /api/marketplace/connections` sends a buyer-farmer connection request.
- `POST /api/marketplace/connections/:requestId/respond` accepts or rejects a connection request.
- `POST /api/marketplace/bids` creates a buyer bid.
- `POST /api/marketplace/bids/:bidId/accept` executes `AcceptBidCommand` and creates an order.
- `POST /api/marketplace/orders/:orderId/escrow/fund` simulates buyer escrow deposit.
- `POST /api/marketplace/orders/:orderId/escrow/release` executes `ReleaseEscrowCommand`.
- `POST /api/marketplace/orders/:orderId/escrow/refund` simulates admin-mediated refund.
- `POST /api/marketplace/orders/:orderId/logistics` executes `AssignLogisticsCommand`.

## Profiles

- `GET /api/profile/me` returns the authenticated user and role profile.
- `PATCH /api/profile/me` updates user fields.
- `PUT /api/profile/me/profile` upserts farmer, buyer, or service provider profile data.
- `POST /api/profile/me/kyc` submits Aadhaar/PAN/KYC document URLs.

## Orders

- `GET /api/orders` lists orders for the active user role.
- `GET /api/orders/:orderId` returns order detail.
- `GET /api/orders/:orderId/invoice` returns a downloadable invoice/receipt payload.
- `POST /api/orders/:orderId/tracking` appends logistics tracking events.

## Market Prices

- `GET /api/market-prices` returns cached mandi/MSP-style data.
- `GET /api/market-prices/recommendation?commodity=Soybean` returns the best mandi by modal price.
- `POST /api/market-prices/sync` forces a live sync from Data.gov.in. Admin only.

The server syncs Data.gov.in mandi prices every 30 minutes and emits `market:prices` over Socket.io.

## Warehouse

- `GET /api/warehouse/receipts` lists digital warehouse receipts.
- `POST /api/warehouse/receipts` creates receipts and financing eligibility.
- `GET /api/warehouse/financing-requests` lists WRS financing requests.
- `POST /api/warehouse/financing-requests` creates a financing request.
- `POST /api/warehouse/deferred-selling-calculator` estimates premium gain after storage costs.

## Engagement

- `GET /api/engagement/chats/:roomId` returns chat history.
- `POST /api/engagement/chats/messages` persists a chat message with optional image/file/voice attachments.
- `GET /api/engagement/notifications` lists notifications.
- `PATCH /api/engagement/notifications/:notificationId/read` marks one notification read.
- `POST /api/engagement/reviews` creates a rating/review and updates target rating.

## Service Providers

- `GET /api/service-providers` lists transformed middlemen by service/district.
- `PATCH /api/service-providers/:profileId/verify` verifies or suspends a service provider.
- `PATCH /api/service-providers/fee-cap` updates capped service fee percentage.

## Disputes

- `GET /api/disputes` lists user/admin disputes.
- `POST /api/disputes` raises a dispute and marks the order disputed.
- `PATCH /api/disputes/:disputeId` updates dispute state. Admin only.

## Smart Features

- `GET /api/smart/farmer-recommendations?commodity=Soybean` returns best mandi and trusted buyers.
- `POST /api/smart/fraud-scan/:listingId` writes fraud flags for a crop listing.
- `GET /api/smart/price-prediction?commodity=Soybean` returns a 7-day prediction series.
- `POST /api/smart/route-optimization` returns a simulated optimized logistics route.

## Uploads

- `POST /api/uploads/intent` creates a Cloudinary/Firebase-ready simulated upload intent.

## Admin

- `GET /api/admin/analytics` returns user, trade, and dispute metrics.
- `GET /api/admin/users` lists users by optional role.
- `PATCH /api/admin/users/:userId` updates user status/KYC/trust fields.
- `POST /api/admin/disputes/:disputeId/resolve` executes `ResolveDisputeCommand`.

## Socket.io Events

Authenticate with `io(API_URL, { auth: { token } })`.

- `socket:ready`
- `auth:joinRole`
- `auth:userRegistered`
- `connection:request`
- `connection:response`
- `bid:update`
- `chat:message`
- `chat:typing`
- `delivery:update`
- `notification:new`
- `market:prices`
