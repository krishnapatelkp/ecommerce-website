# 🛒 ShopSwift — Full-Stack E-Commerce Platform & Admin Dashboard

🔗 **Live Demo:** [https://vercel.app  ](https://ecommerce-website-iota-livid.vercel.app/)
*(Note: Backend API is hosted on Render's free tier—please allow ~30 seconds for the server to wake up on the initial request.)*

A full-stack E-Commerce storefront and inventory management platform built with **React**, **Node.js**, **Express**, and **PostgreSQL**. Features a searchable product catalogue, interactive shopping cart, atomic PostgreSQL checkout transactions, and role-based Admin product/order management.

## 🚀 Key Features
* **Storefront Catalogue & Filtering:** Real-time product search, category filtering pills, and live stock availability indicators.
* **Atomic Checkout Transactions:** Uses PostgreSQL transactions (`BEGIN` / `SELECT ... FOR UPDATE` / `COMMIT`) to validate inventory and deduct stock safely during order placement.
* **Role-Based Access (`Customer` vs. `Admin`):** Customers can place orders and track fulfillment status (`Processing` → `Shipped` → `Delivered`), while Admins publish/delete products and manage customer orders.

## 🛠️ Tech Stack
* **Frontend:** React (Vite), JavaScript (ES6+), REST API Integration
* **Backend:** Node.js, Express.js, `pg` (node-postgres), JWT, bcrypt
* **Database:** PostgreSQL (Hosted on Neon Serverless Postgres)
* **Deployment:** Vercel (Frontend) & Render (Backend)
