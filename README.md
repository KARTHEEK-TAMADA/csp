# Civic Issue Reporter

A full-stack web application built for villagers to report local infrastructure issues, Grama Sachivalayam staff to resolve and manage complaints with transparent fund tracking, and Administrators to oversee villages, users, complaints, funds, and analytics.

## Tech Stack

- **Frontend:** React.js (Vite), React Router DOM, Tailwind CSS, Axios, Lucide React, Leaflet & OpenStreetMap (`react-leaflet`), Recharts
- **Backend:** Node.js, Express.js, JWT, bcryptjs, Multer, Cloudinary (with local disk fallback in development), Helmet, express-validator, express-rate-limit
- **Database:** MongoDB & Mongoose (includes automatic in-memory MongoDB fallback in local dev if `MONGODB_URI` is unreachable)

## Project Structure

```
civic-issue-reporter/
  backend/
    config/
    controllers/
    middleware/
    models/
    routes/
    services/
    tests/
    utils/
  frontend/
    src/
      assets/
      components/
      context/
      dashboards/
      hooks/
      layouts/
      pages/
      services/
      utils/
  README.md
  .gitignore
```

## Setup Instructions

### 1. Backend Setup

```bash
cd civic-issue-reporter/backend
cp .env.example .env
npm install
```

Update `backend/.env`:
- `MONGODB_URI`: Your local MongoDB or MongoDB Atlas connection string.
- `JWT_SECRET`: A strong random secret key.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (optional): Add Cloudinary credentials from your Cloudinary Console (`Settings -> Access Keys`). If left blank in development, uploaded photos and bills are saved locally in `backend/uploads/`.

Seed sample data (if using a persistent MongoDB database):
```bash
npm run seed
```

Start the backend API:
```bash
npm run dev
```
The API runs on `http://localhost:5000`.

### 2. Frontend Setup

```bash
cd civic-issue-reporter/frontend
cp .env.example .env
npm install
npm run dev
```
The React app runs on `http://localhost:5173`.

## Seeded Demo Accounts

- **Admin:** `admin@gramaseva.gov.in` / `Admin@12345`
- **Staff (Mangalagiri Rural):** `staff.mangalagiri@gramaseva.gov.in` / `Staff@12345`
- **Staff (Tadepalli Panchayat):** `staff.tadepalli@gramaseva.gov.in` / `Staff@12345`
- **Citizen (Mangalagiri Rural):** `ravi.citizen@example.com` / `Citizen@123`
- **Citizen (Tadepalli Panchayat):** `lakshmi.citizen@example.com` / `Citizen@123`

## Automated Backend Verification

Run the end-to-end API integration test suite:
```bash
cd civic-issue-reporter/backend
npm test
```
