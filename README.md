# 💼 WorkFlow: Premium Full-Stack Freelancer Marketplace

A premium, enterprise-grade full-stack freelancer marketplace platform built with **React, Vite, TypeScript, TailwindCSS, Express.js, Prisma ORM, and PostgreSQL**. 

This system features **real-time chat with typing indicators, a multi-round budget negotiation engine, milestone-based escrow payments, disputes, reviews, and a full-featured admin management panel**.

---

## 🏗️ Technical Architecture

WorkFlow is structured into a clean monorepo architecture with optimized Docker containerization:

```
                          ┌───────────────────────────┐
                          │    Vite React + TS +      │
                          │   Tailwind CSS Client     │
                          └─────────────┬─────────────┘
                                        │ HTTP / WebSockets
                                        ▼
                          ┌───────────────────────────┐
                          │   Express.js + TS Server  │
                          └─────────────┬─────────────┘
                                        │ Prisma Client
                                        ▼
                          ┌───────────────────────────┐
                          │    PostgreSQL Database    │
                          └───────────────────────────┘
```

---

## ⚡ Core Technical Features

### 1. 💬 Real-Time Chat & Typing Indicators
* **WebSockets Integration:** Built with Socket.IO on the backend and client-side listeners, offering instant message delivery.
* **Typing Indicators:** Dynamically emits `typing` and `stopTyping` socket events so users see live status indicators.
* **Message History:** Automatically persists messages in a PostgreSQL database with an optimized query index on room/timestamp, featuring an `isRead` flag for real-time unread badges.

### 2. 💰 Dynamic Multi-Round Budget Negotiation
* Bypasses static bidding systems to introduce an active negotiation cycle.
* Implements a state-machine based `Negotiation` entity supporting: `PENDING`, `ACCEPTED`, `REJECTED`, and `COUNTERED` actions.
* Clients and freelancers can make counter-proposals to agree on a final amount before project activation.

### 3. 💳 Milestone Escrow Payments & Transactions
* Projects are split into key **Milestones** that require funding.
* Simulates an **Escrow Ledger** system, updating transaction status: `PENDING`, `FUNDED`, `DELIVERED`, and `APPROVED`.
* Releasing funds dynamically recalculates user metrics like total earnings, spends, average ratings, and project success scores.

### 4. ⚖️ Dispute Center & Reviews
* Features a built-in resolution mechanism (`Dispute` entity) to handle project conflicts.
* Offers a detailed rating and review system post-project completion to update public profile success rates.

### 5. 🛡️ Robust Security & Middleware
* **Secure Auth:** JWT session tracking, password hashing, and cookie-parser integrations.
* **Rate Limiting:** Employs rate-limiting on API routes to block brute-force attempts and spam.
* **Security Headers:** Integrated **Helmet** to set appropriate HTTP response headers to secure client interactions.

---

## 🛠️ Technology Stack

* **Frontend:** React 18, Vite, TypeScript, TailwindCSS, Zustand (State Management), React Query / TanStack Query (Server-state synchronization).
* **Backend:** Node.js, Express, TypeScript, Socket.IO, Swagger UI API (interactive docs).
* **Database & ORM:** PostgreSQL, Prisma ORM.
* **Testing:** Playwright (E2E testing), Jest & React Testing Library.
* **DevOps:** Docker, Docker Compose.

---

## 🚀 Getting Started

### 1. Setup Database Container
Spin up the local PostgreSQL database using Docker:
```bash
docker compose up -d
```

### 2. Run the Backend Server
Navigate to the `server` folder, set up your `.env` (using `.env.example`), and run:
```bash
cd server
npm install
npx prisma db push
npm run dev
```
*API documentation is interactively accessible at `http://localhost:5000/api-docs`.*

### 3. Run the Client Frontend
Navigate to the `client` folder, install dependencies, and run:
```bash
cd client
npm install
npm run dev
```
*Open your browser and navigate to `http://localhost:5173`.*
