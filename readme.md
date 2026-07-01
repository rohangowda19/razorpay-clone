# ⚡ Razorpay Clone — Full Stack

> Node.js + Express + MongoDB + Razorpay SDK

---

## 📁 Folder Structure

```
razorpay-clone/
│
├── backend/
│   ├── config/
│   │   ├── db.js                 # MongoDB connection
│   │   └── razorpay.js           # Razorpay instance
│   │
│   ├── controllers/
│   │   ├── authController.js     # Register, Login, Profile
│   │   └── paymentController.js  # Orders, Verify, Refund, Analytics
│   │
│   ├── middleware/
│   │   └── auth.js               # JWT protect middleware
│   │
│   ├── models/
│   │   ├── User.js               # Merchant schema
│   │   ├── Order.js              # Razorpay order schema
│   │   └── Payment.js            # Captured payment schema
│   │
│   ├── routes/
│   │   ├── auth.js               # /api/auth/*
│   │   └── payments.js           # /api/payments/*
│   │
│   └── server.js                 # Express entry point
│
├── frontend/
│   ├── css/
│   │   └── style.css             # Shared styles
│   │
│   ├── js/
│   │   └── app.js                # API helper, toast, auth utils
│   │
│   └── pages/
│       ├── home.html             # Landing page
│       ├── login.html            # Merchant login
│       ├── register.html         # Merchant registration
│       ├── dashboard.html        # Analytics dashboard
│       ├── payment.html          # Create payment / checkout
│       ├── success.html          # Post-payment success
│       └── transactions.html     # Payments + Orders table
│
├── .env.example                  # Environment variables template
├── .gitignore
├── package.json
└── README.md
```

---

## 🚀 Setup (Step by Step)

### Step 1 — Clone / Download

```bash
cd razorpay-clone
```

### Step 2 — Install Dependencies

```bash
npm install
```

### Step 3 — Create `.env` File

```bash
cp .env.example .env
```

Open `.env` and fill in:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/razorpay_clone
JWT_SECRET=any_long_random_string_here
RAZORPAY_KEY_ID=rzp_test_XXXXXXXXXXXXXXXX
RAZORPAY_KEY_SECRET=XXXXXXXXXXXXXXXXXXXXXXXX
```

### Step 4 — Get Razorpay Test Keys

1. Go to [dashboard.razorpay.com](https://dashboard.razorpay.com)
2. Sign up for free
3. Settings → API Keys → Generate Test Key
4. Copy **Key ID** and **Key Secret** into your `.env`

### Step 5 — Start MongoDB

```bash
# Option A: local MongoDB
mongod

# Option B: MongoDB Atlas (cloud) — just paste the URI in .env
```

### Step 6 — Run the Server

```bash
# Development (auto-restart)
npm run dev

# Production
npm start
```

### Step 7 — Open the App

| Page          | URL                              |
|---------------|----------------------------------|
| Home          | http://localhost:5000            |
| Register      | http://localhost:5000/register   |
| Login         | http://localhost:5000/login      |
| Dashboard     | http://localhost:5000/dashboard  |
| Make Payment  | http://localhost:5000/payment    |
| Transactions  | http://localhost:5000/transactions |

---

## 💳 Test Payment Details

| Field   | Value                    |
|---------|--------------------------|
| Card    | 4111 1111 1111 1111      |
| Expiry  | Any future date (12/26)  |
| CVV     | Any 3 digits (123)       |
| OTP     | 1234                     |
| UPI     | success@razorpay         |

---

## 🌐 API Endpoints

### Auth
| Method | Endpoint            | Description         | Auth |
|--------|---------------------|---------------------|------|
| POST   | /api/auth/register  | Create account      | ❌   |
| POST   | /api/auth/login     | Login               | ❌   |
| GET    | /api/auth/me        | Get profile         | ✅   |
| PUT    | /api/auth/profile   | Update profile      | ✅   |

### Payments
| Method | Endpoint                        | Description         | Auth |
|--------|---------------------------------|---------------------|------|
| POST   | /api/payments/create-order      | Create RZP order    | ✅   |
| POST   | /api/payments/verify            | Verify & capture    | ✅   |
| POST   | /api/payments/refund/:paymentId | Issue refund        | ✅   |
| GET    | /api/payments/                  | List payments       | ✅   |
| GET    | /api/payments/orders            | List orders         | ✅   |
| GET    | /api/payments/analytics         | Dashboard data      | ✅   |
| POST   | /api/payments/webhook           | RZP webhook handler | ❌   |

---

## 🔒 Payment Flow

```
Frontend              Backend                  Razorpay
   │                     │                        │
   │  POST /create-order │                        │
   │────────────────────►│  orders.create()       │
   │                     │───────────────────────►│
   │                     │◄───────────────────────│
   │◄────────────────────│  { order_id, key }     │
   │                     │                        │
   │  Razorpay Checkout  │                        │
   │◄──────────────────────────────────────────►  │
   │                     │                        │
   │  POST /verify       │                        │
   │  { payment_id,      │                        │
   │    order_id,        │  HMAC verification     │
   │    signature }      │  payments.fetch()      │
   │────────────────────►│  Save to MongoDB       │
   │◄────────────────────│  { success: true }     │
   │                     │                        │
   │  Redirect /success  │                        │
```

---

## 🛠 Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB + Mongoose
- **Auth**: JWT + bcryptjs
- **Payments**: Razorpay Node SDK
- **Security**: Helmet, CORS, Rate Limiting, HMAC Signature Verification
- **Frontend**: Vanilla HTML + CSS + JavaScript (no framework)