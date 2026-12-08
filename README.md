# TECHITHON'27

Official Technical Festival Website & Registration Platform | Atharva College of Engineering

## Project Structure

- `frontend/` — React, Vite, TypeScript, and Tailwind CSS web application (UI, Google Sign-In, event discovery, and team/individual registration forms).
- `backend/` — Express.js, MongoDB Atlas, Firebase Admin, Cloudinary, and Nodemailer API server (event & sponsor APIs, registration validation, and automated confirmation receipt emails).

## Features

- **Modern Cybernetic UI**: Interactive 3D backdrop, scroll-driven festival timeline, responsive layout, and accessible cursor & loading states.
- **Google Authentication**: Student sign-in and verified account synchronization.
- **Live Events & Sponsors**: Dynamic competition tracks and official sponsor showcase backed by database APIs and Cloudinary-hosted partner logos.
- **Individual & Team Registration**: Dynamic team member validation and automated HTML confirmation receipts sent to the team leader and all team members.

## Local Setup

1. **Frontend**: Copy `frontend/.env.example` to `frontend/.env`, fill in your public client keys, and run `npm run dev` from the repository root (or inside `frontend/`).
2. **Backend**: Copy `backend/.env.example` to `backend/.env`, add your MongoDB, Firebase Admin, Cloudinary, and SMTP credentials, install dependencies (`cd backend && npm install`), and run `npm run dev`.
