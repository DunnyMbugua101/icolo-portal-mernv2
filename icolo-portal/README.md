# iColo Innovation Portal — MERN (Step 1)

A clean MERN rebuild of the iColo portal. **This is Step 1: no authentication yet.**
Users are just `name + password` stored in MongoDB, and you "log in" by picking who
you are. Auth, corporate-email checks (`@icolo.io`) and 2FA come in the next step.

**Stack:** MongoDB · Express · React (Vite) · Node.js

## What's included
- Innovation Hub — submit ideas, rate them 1–5 stars, admins award official stars
- **Idea chat** — a private thread between the submitter and admins, unlocked once an admin reviews the idea
- Projects — create a project, request to join, owner approves/rejects participants
- Gig Center — post internal gigs, apply, and (as owner) **chat each applicant privately then pick one**
- Calendar — milestones / meetings / deadlines
- Team Chat — multi-channel group messaging (polling)
- **Notifications** — a bell in the top bar with an unread count, polling, click-to-open
- Admin Panel — manage people, review ideas, award stars

---

## 1. Prerequisites
- **Node.js 18+** — https://nodejs.org (LTS)
- **MongoDB** — either local, or a free MongoDB Atlas cluster (see below)

## 2. Get MongoDB

### Option A — MongoDB Atlas (cloud, recommended)
1. Go to https://www.mongodb.com/atlas and create a free account
2. Create a free **M0** cluster
3. **Database Access** → add a user (username + password)
4. **Network Access** → add your IP (or `0.0.0.0/0` while testing)
5. **Connect → Drivers** → copy the connection string, e.g.
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/icolo`

### Option B — Local MongoDB
Install MongoDB Community Edition and use:
`mongodb://127.0.0.1:27017/icolo`
sudo systemctl start mongod

## 3. Backend
```bash
cd backend
cp .env.example .env        # then paste your MONGO_URI into .env
npm install
npm run seed                # optional: sample users/ideas/projects
npm run dev                 # starts API on http://localhost:5000
```
The seed creates an admin: **name `Admin`, password `admin`**.

## 4. Frontend
```bash
cd frontend
npm install
npm run dev                 # opens http://localhost:5173
```
Vite proxies `/api` to the backend automatically (see `vite.config.js`).

## 5. Use it
1. Open http://localhost:5173
2. Pick a user (or create one) — this stands in for login
3. Explore the hub, projects, gigs, calendar, chat
4. Sign in as **Admin** to see the Admin Panel and award stars

---

## Project structure
```
icolo-portal/
├── backend/
│   ├── server.js              # Express entry
│   ├── seed.js                # sample data
│   ├── config/db.js           # Mongo connection
│   ├── models/                # User, Idea, Project, Gig, Event, Message
│   ├── middleware/currentUser.js
│   └── routes/                # users, ideas, projects, gigs, events, messages
└── frontend/
    ├── vite.config.js
    └── src/
        ├── api.js             # axios instance
        ├── context/UserContext.jsx
        ├── components/        # Layout, Stars
        └── pages/             # Dashboard, Ideas, Projects, Gigs, Calendar, Chat, Admin
```

## Coming in Step 2
- Real authentication (hashed passwords + JWT)
- Restrict registration to `@icolo.io` emails
- Two-factor authentication
- Replace the `x-user-id` header stand-in with verified tokens
