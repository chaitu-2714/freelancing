# Freelance AI Platform - Full Stack MERN

This is a comprehensive, production-ready implementation of the Freelance Platform with AI capabilities.

## Architecture & Features

- **Frontend**: React 19, Tailwind CSS 4, Framer Motion, Socket.io-client. Features modern landing zone, gradient dynamic backgrounds, and dynamic app routing.
- **Backend**: Express, MongoDB + Mongoose, JWT Auth, Socket.io for chat, ready for Razorpay and OpenAI integrations.
- **Database**: Models configured for `Users`, `Jobs`, `Proposals`, `Messages`, `Payments`, and `Ratings`.
- **Security**: Password hashing via Bcrypt, JWT verification, Role-based route protection.

## Setup Instructions

### 1. Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally on `mongodb://127.0.0.1:27017/freelance_db` or replace the `MONGO_URI` in `.env`.

### 2. Backend Setup
\`\`\`bash
cd backend
npm install
npm run dev
\`\`\`
*(Server will start on port 5000)*

### 3. Frontend Setup
\`\`\`bash
cd frontend
npm install
npm run dev
\`\`\`
*(Vite Dev Server will start on port 5173)*

### 4. Core Implemented Models & Routes
- **/api/auth/register**: Register as `Client` or `Freelancer`.
- **/api/auth/login**: JWT token generation.
- **Socket.io endpoint**: Integrated in server logic for instant messaging rooms.

Enjoy the modern UI and full-stack integration!
