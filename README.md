# AgriConnect

AgriConnect is a rural-first direct crop marketplace reference app for farmers, buyers, verified service providers, admins, and warehouse/finance partners.

## What Is Included

- React + Vite frontend with role dashboards, marketplace, crop details, live negotiation, warehouse financing, escrow tracking, admin analytics, Hindi/English toggle, dark mode, minimal data mode, charts, and animated cards.
- Separate farmer and buyer registration flows at `/register/farmer` and `/register/buyer`, with Socket.io connection after signup/signin and role-specific dashboards.
- Node + Express backend with MongoDB/Mongoose models for users, farmer/buyer profiles, crop listings, bids, orders, escrow, warehouse receipts, logistics, chats, notifications, reviews, disputes, service providers, and market prices.
- Command Pattern backend commands: `CreateOrderCommand`, `AcceptBidCommand`, `ReleaseEscrowCommand`, `AssignLogisticsCommand`, and `ResolveDisputeCommand`.
- Data.gov.in mandi price proxy with 30 minute scheduled cache refresh.
- Socket.io JWT-authenticated live rooms for connection requests, negotiation, chat, delivery updates, typing indicators, and notifications.
- Simulated escrow workflow, warehouse receipt financing, seed data, API docs, Docker support, and Render/Vercel-friendly environment variables.

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `backend/.env` and adjust MongoDB/JWT values.

3. Start MongoDB locally or use Docker:

```bash
docker compose up mongo
```

4. Seed demo data:

```bash
npm run seed
```

5. Run the app:

```bash
npm run dev:all
```

Frontend: `http://localhost:5173`  
Backend: `http://localhost:5000`

## Demo Users

After seeding:

- `farmer@agriconnect.test` / `Password123`
- `buyer@agriconnect.test` / `Password123`
- `admin@agriconnect.test` / `Password123`

## Useful Commands

```bash
npm run dev        # frontend only
npm run dev:api    # backend only
npm run dev:all    # frontend + backend
npm run build      # production frontend build
npm run seed       # load dummy test data
```

See [API.md](./API.md) for endpoints and Socket.io events.
