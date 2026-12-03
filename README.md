# Med One Lab - Phase 1

## Setup
1. MySQL mein `server/schema.sql` run karein (tables + sample data).
2. Server:
   cd server && cp .env.example .env   (DB password wagera bharein)
   npm install && npm run dev          (http://localhost:3001)
3. Client (naye terminal mein):
   cd client && npm install && npm run dev   (http://localhost:5173)

## Customize
- Lab ka naam, phone, WhatsApp, credentials: client/src/config.js
- Rang: client/src/index.css (@theme)
- Tests aur branches: schema.sql ke INSERT badlein (admin panel Phase 2 mein)
