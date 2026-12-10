# TECHITHON'27 — Official Tech Fest Website

A modern, full-stack event management and registration platform developed for **TECHITHON'27**, a technical festival at Atharva University.

The platform provides students with a centralized place to explore technical events, view event details, register individually or as teams, and complete registrations through an integrated online payment workflow.

---

## 🚀 Live Demo

- **Frontend:** https://techithon-27-pearl.vercel.app
- **Backend API:** https://techithon-27.onrender.com

---

## ✨ Features

### 🎨 Modern User Interface
- Responsive design for desktop, tablet, and mobile devices.
- Modern cyber-inspired visual theme.
- Interactive hero section and animated UI elements.
- Smooth scrolling and section-based navigation.
- Custom cursor effects for supported devices.
- Interactive event cards and modal interfaces.
- Dark-themed campus location map.

### 🔐 Authentication
- Firebase Authentication integration.
- Secure user authentication and protected registration flows.
- Backend JWT-based authentication infrastructure.
- Authentication-aware registration experience.

### 🎯 Event Discovery
- Dynamic event data fetched from the backend API.
- Event categories:
  - Hardware
  - Software
  - Arena
- Category-based event filtering.
- Detailed event information through interactive modals.
- Dynamic event content rather than hardcoded event listings.

### 📝 Event Registration
- Interactive multi-step registration workflow.
- Registration authentication and verification gates.
- Dynamic team registration form.
- Team leader and member details collection.
- Registration and payment status handling.
- Registration confirmation interface.

### 💳 Online Payments
- Razorpay Checkout integration.
- Backend-supported payment order workflow.
- Payment processing and registration status management.
- Payment-related registration states.

### 📍 Campus Location
- Google Maps integration using `@vis.gl/react-google-maps`.
- Interactive campus location map.
- Custom map styling.

### ⚡ Performance & Accessibility
- Responsive layouts and mobile-aware components.
- Animation optimizations using requestAnimationFrame where appropriate.
- Reduced-motion support in the shared 3D infrastructure.
- WebGL support detection and visual fallback infrastructure.
- Component-based React architecture.

---

## 🛠️ Tech Stack

### Frontend

| Technology | Purpose |
|---|---|
| React 19 | UI development |
| TypeScript | Type-safe development |
| Vite | Development server and build tool |
| Tailwind CSS v4 | Styling and responsive layouts |
| Framer Motion / Motion | UI animations |
| Three.js | 3D visual effects |
| React Three Fiber | React-based Three.js infrastructure |
| React Three Drei | 3D utilities |
| GSAP | Animation and scroll choreography infrastructure |
| Firebase Authentication | User authentication |
| Razorpay Checkout | Online payment interface |
| Lucide React | Icons |
| Google Maps | Campus location |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API development |
| MongoDB Atlas | Cloud database |
| Mongoose | Database modeling |
| JSON Web Tokens (JWT) | Authentication |
| Razorpay | Payment gateway integration |

### Deployment & Development Tools

- Vercel — Frontend deployment.
- Render — Backend deployment.
- MongoDB Atlas — Database hosting.
- Firebase Console — Authentication configuration.
- Google Cloud Console — Google Maps configuration.
- Git & GitHub — Version control.
- Postman — API testing.

---

## 🏗️ Project Architecture

The project follows a client-server architecture.

```text
TECHITHON-27/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── sections/
│   │   ├── modals/
│   │   ├── scene/
│   │   ├── services/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── assets/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── app.js
│   ├── server.js
│   └── package.json
│
└── README.md
```

*The directory structure above represents the main architectural areas; individual filenames may vary.*

### Application Workflow

1. A student visits the TECHITHON'27 website.
2. Available events are retrieved from the backend.
3. The student explores event categories and event details.
4. The student authenticates before proceeding with registration.
5. Registration details are submitted through the registration interface.
6. For paid events, the payment process uses Razorpay Checkout.
7. The backend handles registration and payment-related operations.

---

## ⚙️ Getting Started

Follow these instructions to run the project locally.

### Prerequisites

Make sure you have installed:

- Node.js (LTS recommended)
- npm
- Git
- MongoDB Atlas account or an accessible MongoDB instance
- Firebase project
- Razorpay account
- Google Maps API credentials

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd Techithon-27
```

### 2. Frontend Setup

Navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Configure the frontend environment variables using the variable names expected by the frontend configuration and your project's environment template.

Start the development server:

```bash
npm run dev
```

The frontend will generally be available at:

```text
http://localhost:5173
```

### 3. Backend Setup

Open another terminal and navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file using the backend environment template.

Configure the required database, authentication, payment, and other service credentials.

Start the backend using the development script defined in `backend/package.json`.

The backend is configured to run on its configured application port (commonly port 5000 in local development).

### 4. Configure Environment Variables

The application requires credentials for its external services.

Typical configuration categories include:

| Configuration | Purpose |
|---|---|
| MongoDB connection URI | Database connectivity |
| JWT secret | Token signing |
| Firebase configuration | Frontend authentication |
| Razorpay Key ID | Payment initialization |
| Razorpay Key Secret | Secure backend payment operations |
| Google Maps API key | Campus map |
| Frontend application URL | CORS and application communication |
| Email service credentials | Email functionality, if enabled |

**Important:** Use the exact environment variable names referenced in the frontend and backend source code or their `.env.example` files. Never commit actual API keys, passwords, or secrets to GitHub.

---

## 🔌 API Integration

The frontend communicates with the backend through REST APIs.

The event discovery interface uses:

```http
GET /api/events
```

The backend also provides the authentication, registration, and payment-related API functionality used by the application.

For the complete endpoint list, refer to the backend route definitions.

---

## 💳 Payment Security

The payment integration uses Razorpay Checkout with backend payment processing.

Important security practices:

- Keep the Razorpay Key Secret on the backend.
- Never expose private credentials in frontend code.
- Verify payment details on the backend.
- Do not trust payment success reported only by the browser.
- Keep payment and registration status synchronized.

---

## 🌐 Deployment

The application uses separate deployment environments for the frontend and backend.

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |
| Authentication | Firebase |
| Payment Gateway | Razorpay |

Make sure the production frontend URL is configured in backend CORS settings and the frontend API configuration points to the deployed backend.

---

## 🔒 Security Considerations

- Environment variables are used for sensitive configuration.
- Backend authentication uses JWT-based mechanisms.
- Firebase Authentication handles frontend user authentication.
- Payment credentials are maintained on the server side.
- Backend APIs handle database operations.
- Production deployments should use HTTPS.

Never publish `.env` files, private API keys, database credentials, or payment secrets.

---

## 👨‍💻 Development

The project is organized into independent frontend and backend applications to keep UI development, business logic, and database operations separated.

Contributions and improvements should preserve existing API contracts and payment workflows.

---

## 🎓 Project Information

**Project:** TECHITHON'27 Official Website  
**Institution:** Atharva University  
**Project Type:** Full-Stack Web Application  
**Domain:** Event Management & Online Registration  
**Frontend:** React, TypeScript, Tailwind CSS  
**Backend:** Node.js, Express.js, MongoDB  

---

## 📄 License

This project was developed for the TECHITHON'27 technical festival.

Unless a separate license is provided in the repository, all rights to the original project code and design remain with their respective owners.

---

**Built with passion for TECHITHON'27.** 🚀