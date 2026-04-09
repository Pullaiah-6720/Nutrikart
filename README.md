# 🥗 NutriKart — Nutrition-Aware Food Ordering Platform

<p align="center">
  <img src="https://img.shields.io/badge/React-18-blue?logo=react" />
  <img src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite" />
  <img src="https://img.shields.io/badge/Node.js-Express-green?logo=node.js" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase" />
  <img src="https://img.shields.io/badge/TailwindCSS-3-38BDF8?logo=tailwindcss" />
  <img src="https://img.shields.io/badge/Spoonacular-API-orange" />
</p>

> **NutriKart** is a full-stack food delivery and meal-planning web application that helps users make nutrition-aware food choices. It features role-based dashboards for Admins, Vendors, Customers, and Delivery agents, real-time cart management, smart dish search, and an integrated AI-powered Meal Planner.

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Role-Based Access](#-role-based-access)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [API Overview](#-api-overview)
- [Database Schema](#-database-schema)
- [Deployment](#-deployment)
- [Contributing](#-contributing)

---

## ✨ Features

### 🧑‍💼 Customer
- Browse restaurants and dishes with real-time search (300ms debounce)
- View detailed nutritional information for each dish
- Add to cart across multiple restaurants with conflict detection
- Smart cart drawer with live item count badge
- Place orders and track order history
- AI-powered **Meal Planner** (Spoonacular API integration)
- Dish detail pages with full macro/micro nutrient data

### 🏪 Vendor
- Register and await Admin approval
- Manage restaurant profile (name, cuisine types, description)
- Add, edit, and delete menu items with images and nutritional data
- Track incoming orders and update order status

### 🛡️ Admin
- Approve or reject Vendor registrations
- View all users, restaurants, orders, and system stats
- Manage user roles and permissions

### 🚴 Delivery Agent
- View assigned deliveries
- Update delivery status in real time

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite 5, TailwindCSS 3 |
| **Routing** | React Router DOM v6 |
| **State / Auth** | React Context API, Supabase Auth |
| **Backend** | Node.js, Express.js |
| **Database** | Supabase (PostgreSQL) |
| **External API** | Spoonacular (nutritional data & meal plans) |
| **Authentication** | Supabase JWT (Row-Level Security) |
| **HTTP Client** | Axios |
| **Dev Tools** | Nodemon, ESLint |

---

## 📁 Project Structure

```
Nutrikart/
├── backend/                        # Node.js + Express API
│   ├── server.js                   # Entry point
│   ├── .env                        # Backend environment variables
│   ├── package.json
│   └── src/
│       ├── config/
│       │   └── db.js               # Supabase client initialization
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── adminController.js
│       │   ├── vendorController.js
│       │   ├── orderController.js
│       │   └── foodController.js
│       ├── middleware/
│       │   ├── authMiddleware.js   # Supabase JWT verification
│       │   └── roleMiddleware.js  # Role-based access control
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── adminRoutes.js
│       │   ├── vendorRoutes.js
│       │   ├── orderRoutes.js
│       │   └── foodRoutes.js
│       └── services/
│           ├── spoonacularService.js
│           └── storageService.js
│
├── frontend/                       # React + Vite SPA
│   ├── index.html
│   ├── .env                        # Frontend environment variables
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── src/
│       ├── App.jsx                 # Root router & error boundary
│       ├── main.jsx
│       ├── index.css               # Global styles
│       ├── context/
│       │   ├── AuthContext.jsx     # Auth state & role management
│       │   └── CartContext.jsx     # Cart state management
│       ├── pages/
│       │   ├── Auth.jsx            # Login / Register
│       │   ├── CustomerDashboard.jsx
│       │   ├── VendorDashboard.jsx
│       │   ├── AdminDashboard.jsx
│       │   ├── DeliveryDashboard.jsx
│       │   ├── DishDetails.jsx     # Dish nutritional detail page
│       │   └── MealPlanner.jsx     # AI Meal Planner
│       ├── components/
│       │   ├── common/             # Buttons, Inputs, Modals
│       │   ├── layout/             # Navbar, Sidebar
│       │   └── cards/              # FoodCard, RestaurantCard
│       ├── services/
│       │   └── api.js              # Axios instance + API calls
│       └── lib/
│           └── supabaseClient.js   # Supabase JS client
│
├── db/
│   └── supabase_schema.sql         # Full database schema
│
└── docs/
    ├── project_structure.md
    ├── er_diagram_explanation.md
    ├── api_documentation.md
    ├── deployment_steps.md
    └── viva_explanation.md
```

---

## 👥 Role-Based Access

| Role | Default Route | Access |
|---|---|---|
| `customer` | `/home` | Browse, cart, orders, meal planner |
| `vendor` | `/vendor/dashboard` | Menu management, order tracking |
| `admin` | `/admin/dashboard` | Full system management |
| `delivery` | `/delivery/dashboard` | Delivery queue & status updates |

> Routes are protected using a `ProtectedRoute` component that checks the user's role from `AuthContext`. Unauthenticated users are redirected to `/login`.

---

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 18
- npm ≥ 9
- A [Supabase](https://supabase.com) project (free tier works)
- A [Spoonacular](https://spoonacular.com/food-api) API key

### 1. Clone the repository

```bash
git clone https://github.com/Pullaiah-6720/foodapp.git
cd foodapp
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

### 4. Configure environment variables

See the [Environment Variables](#-environment-variables) section below.

### 5. Run the Backend

```bash
cd backend
npm run dev
# Runs on http://localhost:5000
```

### 6. Run the Frontend

```bash
cd frontend
npm run dev
# Runs on http://localhost:5173
```

---

## 🔐 Environment Variables

### `backend/.env`

```env
PORT=5000
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
SPOONACULAR_API_KEY=<your-spoonacular-api-key>
JWT_SECRET=<your-jwt-secret>
```

### `frontend/.env`

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>
VITE_SPOONACULAR_API_KEY=<your-spoonacular-api-key>
```

> ⚠️ **Never commit `.env` files to version control.** They are listed in `.gitignore`.

---

## 📡 API Overview

All backend endpoints are prefixed with `/api`.

| Method | Endpoint | Role | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Log in and receive JWT |
| `GET` | `/api/food/restaurants` | Public | List all restaurants |
| `GET` | `/api/food/dishes` | Public | List dishes (filter by restaurant) |
| `GET` | `/api/food/dish/:id` | Public | Get dish details + nutrition |
| `POST` | `/api/vendor/dish` | Vendor | Add a new dish |
| `PUT` | `/api/vendor/dish/:id` | Vendor | Update dish |
| `DELETE` | `/api/vendor/dish/:id` | Vendor | Delete dish |
| `GET` | `/api/admin/vendors` | Admin | List pending vendor approvals |
| `POST` | `/api/admin/approve/:id` | Admin | Approve a vendor |
| `POST` | `/api/order` | Customer | Place an order |
| `GET` | `/api/order/history` | Customer | Get order history |
| `PUT` | `/api/order/:id/status` | Delivery | Update delivery status |

---

## 🗄️ Database Schema

Core tables in Supabase (PostgreSQL):

| Table | Description |
|---|---|
| `users` | User accounts with role field (`customer`, `vendor`, `admin`, `delivery`) |
| `user_roles` | Role mapping table used for RBAC middleware |
| `restaurants` | Vendor restaurants with cuisine types and metadata |
| `dishes` | Menu items linked to restaurants with nutritional data |
| `orders` | Customer orders with status tracking |
| `order_items` | Line items per order |
| `cart` | Persistent cart items per customer |

Full schema: [`db/supabase_schema.sql`](./db/supabase_schema.sql)

---

## 🌐 Deployment

### Frontend (Vercel)

The frontend includes a `vercel.json` for single-page app routing:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

```bash
cd frontend
npm run build
# Deploy dist/ to Vercel
```

### Backend (Railway / Render / VPS)

```bash
cd backend
npm start
```

Set all environment variables in your hosting provider's dashboard.

---

## 🍽️ Restaurants

The platform includes **20 pre-seeded restaurants** covering a wide range of Hyderabad and Indian cuisines:

| # | Restaurant | Cuisines |
|---|---|---|
| 1 | Nawabi Biryani House | Hyderabadi, Biryani, North Indian, Mughlai |
| 2 | Royal Spice Kitchen | Hyderabadi, North Indian, Chinese |
| 3 | Deccan Delight | Hyderabadi, Biryani, Chinese, South Indian |
| 4 | Biryani Adda | Biryani, Hyderabadi, Fast Food |
| 5 | Spice Route Restaurant | North Indian, Chinese, Biryani |
| 6 | Hyderabad Food Court | Hyderabadi, South Indian, Fast Food |
| 7 | Urban Tandoor | North Indian, Tandoor, Hyderabadi |
| 8 | Grand Nawabs | Mughlai, Hyderabadi, Biryani |
| 9 | Foodies Hub | Fast Food, Biryani, South Indian |
| 10 | Tasty Treats | Fast Food, South Indian, Chinese |
| 11 | Pizza & Biryani Junction | Italian, Pizza, Biryani, Fast Food |
| 12 | Fusion Feast | Fusion, Pizza, South Indian, Biryani |
| 13 | Andhra Spice Villa | Andhra, South Indian, Biryani |
| 14 | Delight Dine | North Indian, Mughlai, Chinese |
| 15 | Star Biryani Point | Biryani, Hyderabadi, Mughlai |
| 16 | Green Leaf Kitchen | Vegetarian, South Indian, North Indian |
| 17 | Mughal Darbar | Mughlai, North Indian, Hyderabadi |
| 18 | Express Eats | Fast Food, Quick Bites |
| 19 | Spice Bowl | Multi Cuisine, North Indian, Chinese |
| 20 | Classic Hyderabad Bites | Hyderabadi, Traditional, Biryani |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "feat: add your feature"`
4. Push to your branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is developed as a **Major Academic Project**. All rights reserved © 2026 NutriKart Team.

---

<p align="center">Made with ❤️ by the NutriKart Team</p>
