# GLOWÉ — Full-Stack Skincare E-Commerce Store

A modern skincare e-commerce demo built to demonstrate full-stack web development skills, from responsive frontend design to backend APIs, database integration, and secure admin management.

## Live Demo

- **Live Website:** https://glowe-skincare-store.vercel.app/
- **Admin Dashboard:** https://glowe-skincare-store.vercel.app/admin
- **GitHub Repository:** https://github.com/NadaMohamad-24/glowe-skincare-store-

## Project Overview

GLOWÉ is a skincare online store concept featuring a product catalogue, shopping cart, demo checkout experience, order tracking, and a protected admin dashboard.

This project was developed as a portfolio project to demonstrate practical full-stack development skills.

## Features

### Customer Storefront
- Responsive skincare storefront.
- Dynamic product catalogue.
- Shopping cart management.
- Checkout form and demo payment options.
- Order confirmation.
- Order tracking using order number and customer email.
- Dedicated product browsing experience.

### Admin Dashboard
- Admin authentication using JWT.
- Protected admin API endpoints.
- Product management (Create, Read, Update, Delete).
- Order management and status updates.
- Shipping and tracking information management.
- Payment status management for demo orders.
- Order history and dashboard statistics.

## Tech Stack

**Frontend**
- React
- JavaScript
- Vite
- CSS

**Backend**
- Node.js
- Express.js
- REST API

**Database**
- MongoDB Atlas
- Mongoose

**Authentication & Security**
- JSON Web Tokens (JWT)
- bcryptjs
- Protected admin routes
- Environment variables for sensitive configuration

**Deployment**
- Vercel — Frontend
- Render — Backend

## Project Structure

```text
glowe-skincare-store-/
│
├── public/
├── src/
│   ├── App.jsx
│   ├── Admin.jsx
│   ├── TrackOrder.jsx
│   ├── Admin.css
│   └── ...
│
├── server/
│   ├── models/
│   │   ├── Order.js
│   │   └── Product.js
│   ├── server.js
│   └── package.json
│
├── screenshots/
├── package.json
├── README.md
└── .gitignore
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/NadaMohamad-24/glowe-skincare-store-.git
cd glowe-skincare-store-
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd server
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the `server` folder.

Add the required variables:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
CLIENT_ORIGIN=http://localhost:5173

ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD_HASH=your_bcrypt_password_hash
JWT_SECRET=your_random_secret
```

Never commit your `.env` file or share your secret values.

### 5. Run the backend

From the `server` folder:

```bash
npm run dev
```

### 6. Run the frontend

Open another terminal in the project root:

```bash
npm run dev
```

Open the local URL provided by Vite.

## Demo Notes

GLOWÉ is a portfolio demonstration project.

- Checkout uses demo payment options.
- No real payment is collected or processed.
- Product and order data are stored in MongoDB.
- Admin access requires configured credentials.
- The admin dashboard is protected and intended for authorized access.

## Screenshots

### Storefront

![GLOWÉ Storefront](screenshots/storefront.png)

### Admin Dashboard

![Admin Dashboard](screenshots/admin-dashboard.png)

### Order Tracking

![Order Tracking](screenshots/order-tracking.png)

## Author

**Nada Mohammad**

Computer Science Engineering Student

Interested in Full-Stack Development, Software Engineering, and building practical web applications.

- **GitHub:** https://github.com/NadaMohamad-24
- **Portfolio:** https://nada-portfolio-brown.vercel.app/