# 🍴 Restaurant Management System

A full-stack **Restaurant Management System** built with a **Django REST Framework** backend and a **React + Vite** frontend. Covers the complete restaurant workflow — menus, orders, tables, reservations, inventory tracking, and analytics reporting.

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#️-project-structure)
- [Database Models](#-database-models)
- [Quick Start — Backend](#-quick-start--backend)
- [Quick Start — Frontend](#-quick-start--frontend)
- [API Reference](#-api-reference)
- [Business Logic](#-business-logic)
- [Frontend Pages](#️-frontend-pages)
- [Environment Variables](#-environment-variables)

---

## ✨ Features

| Module | Details |
|---|---|
| 🍕 **Menu Management** | Categories + items, availability toggle, image upload, prep time |
| 🪑 **Table Management** | Real-time status (available / occupied / reserved / maintenance), location tagging |
| 📅 **Reservations** | Conflict-free bookings with capacity validation and status lifecycle |
| 🛒 **Order Processing** | Nested item creation, full status lifecycle, price snapshot at order time |
| 📦 **Inventory** | Stock tracking, restock logging, low-stock threshold alerts |
| 📊 **Reports** | Daily sales revenue, popular items, stock alerts with date-range filtering |
| 🔐 **JWT Auth** | Token-based authentication with auto-refresh on all protected endpoints |
| 📖 **Swagger Docs** | Interactive OpenAPI documentation at `/api/docs/` |
| ⚙️ **Django Admin** | Full admin panel at `/admin/` |
| 🖥️ **React Dashboard** | Dark-themed SPA with charts, modals, and live status updates |

---

## 🛠️ Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| **Python 3.x** | Core language |
| **Django 5.x** | Web framework |
| **Django REST Framework** | RESTful API layer |
| **Simple JWT** | JWT token authentication |
| **drf-spectacular** | OpenAPI 3 / Swagger UI |
| **django-cors-headers** | Cross-Origin Resource Sharing |
| **Pillow** | Menu item image uploads |
| **python-decouple** | Environment variable management |
| **SQLite** | Development database (swap to PostgreSQL for production) |

### Frontend
| Technology | Purpose |
|---|---|
| **React 19** | UI framework |
| **Vite** | Build tool & dev server |
| **React Router v6** | Client-side routing |
| **Axios** | HTTP client with JWT interceptors |
| **Recharts** | Revenue, popularity & comparison charts |
| **React Hot Toast** | Toast notifications |
| **Vanilla CSS** | Custom dark-theme design system |

---

## 🗂️ Project Structure

```
CodeAlpha_Resturent_Management_System/
│
├── restaurant/              # Django project config
│   ├── settings.py          # CORS, JWT, installed apps
│   ├── urls.py              # Root URL router
│   └── auth_urls.py         # JWT token endpoints
│
├── menu/                    # Menu management app
│   ├── models.py            # Category, MenuItem
│   ├── serializers.py
│   ├── views.py             # CategoryViewSet, MenuItemViewSet
│   └── urls.py
│
├── tables/                  # Table management app
│   ├── models.py            # Table (available/occupied/reserved/maintenance)
│   ├── views.py             # TableViewSet
│   └── urls.py
│
├── reservations/            # Reservation app
│   ├── models.py            # Reservation with status lifecycle
│   ├── serializers.py       # Conflict & capacity validation
│   ├── views.py             # ReservationViewSet
│   └── urls.py
│
├── orders/                  # Order processing app
│   ├── models.py            # Order, OrderItem
│   ├── serializers.py       # Nested create, status update
│   ├── views.py             # OrderViewSet + status action
│   ├── signals.py           # Auto table-status sync
│   └── urls.py
│
├── inventory/               # Inventory management app
│   ├── models.py            # InventoryItem, StockTransaction
│   ├── serializers.py       # Item + transaction serializers
│   ├── views.py             # CRUD + restock + alerts actions
│   └── urls.py
│
├── reports/                 # Analytics & reporting app
│   ├── views.py             # DailySales, StockAlerts, PopularItems
│   └── urls.py
│
├── fixtures/
│   └── seed_data.json       # Sample data for development
│
├── frontend/                # React + Vite frontend
│   ├── src/
│   │   ├── api/             # Axios API modules per resource
│   │   ├── context/         # AuthContext (JWT + localStorage)
│   │   ├── components/      # Sidebar, StatCard, badges, spinner
│   │   ├── pages/           # One file per page/route
│   │   ├── App.jsx          # Router + protected route wrapper
│   │   ├── main.jsx
│   │   └── index.css        # Complete CSS design system
│   └── vite.config.js       # Dev proxy → Django :8000
│
├── manage.py
├── requirements.txt
├── .env.example
└── README.md
```

---

## 🗃️ Database Models

### `Category`
| Field | Type | Notes |
|---|---|---|
| `name` | CharField | Unique category name (e.g. Starters, Mains) |
| `description` | TextField | Optional description |

### `MenuItem`
| Field | Type | Notes |
|---|---|---|
| `category` | FK → Category | Nullable |
| `name` | CharField | Item name |
| `description` | TextField | |
| `price` | DecimalField | 2 d.p. |
| `is_available` | BooleanField | Controls ordering eligibility |
| `image` | ImageField | Uploaded to `media/menu_images/` |
| `preparation_time_minutes` | PositiveIntegerField | |

### `Table`
| Field | Type | Notes |
|---|---|---|
| `number` | PositiveIntegerField | Unique table number |
| `capacity` | PositiveIntegerField | Max guests |
| `status` | CharField | `available` / `occupied` / `reserved` / `maintenance` |
| `location` | CharField | e.g. Indoor, Patio, Bar Area |

### `Reservation`
| Field | Type | Notes |
|---|---|---|
| `table` | FK → Table | |
| `customer_name` | CharField | |
| `customer_phone` | CharField | |
| `customer_email` | EmailField | Optional |
| `party_size` | PositiveIntegerField | Validated ≤ table capacity |
| `reservation_date` | DateField | |
| `reservation_time` | TimeField | |
| `duration_hours` | DecimalField | Default 2.0 |
| `status` | CharField | `pending` / `confirmed` / `cancelled` / `completed` / `no_show` |
| `notes` | TextField | Special requests |

### `Order`
| Field | Type | Notes |
|---|---|---|
| `table` | FK → Table | Nullable (takeaway) |
| `status` | CharField | `pending` → `confirmed` → `preparing` → `ready` → `served` → `paid` / `cancelled` |
| `notes` | TextField | Kitchen notes |
| `total_amount` | DecimalField | Auto-calculated (read-only) |
| `created_by` | FK → User | |

### `OrderItem`
| Field | Type | Notes |
|---|---|---|
| `order` | FK → Order | |
| `menu_item` | FK → MenuItem | |
| `quantity` | PositiveIntegerField | |
| `unit_price` | DecimalField | **Snapshotted at order time** |
| `special_instructions` | TextField | Per-item kitchen notes |

### `InventoryItem`
| Field | Type | Notes |
|---|---|---|
| `name` | CharField | |
| `unit` | CharField | kg, L, pcs, etc. |
| `quantity_in_stock` | DecimalField | |
| `minimum_threshold` | DecimalField | Triggers low-stock alert |
| `cost_per_unit` | DecimalField | |
| `supplier` | CharField | |
| `last_restocked` | DateTimeField | Auto-updated on restock |

### `StockTransaction`
| Field | Type | Notes |
|---|---|---|
| `item` | FK → InventoryItem | |
| `transaction_type` | CharField | `restock` / `consumption` / `adjustment` |
| `quantity` | DecimalField | |
| `note` | TextField | |
| `created_by` | FK → User | |

---

## 🚀 Quick Start — Backend

### 1. Clone the repository
```bash
git clone <repo-url>
cd CodeAlpha_Resturent_Management_System
```

### 2. Create and activate virtual environment
```bash
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure environment variables
```bash
cp .env.example .env
```
Edit `.env` and set your values (see [Environment Variables](#-environment-variables)).

### 5. Run database migrations
```bash
python manage.py migrate
```

### 6. Create a superuser (required for admin login and JWT auth)
```bash
python manage.py createsuperuser
```

### 7. (Optional) Load sample data
```bash
python manage.py loaddata fixtures/seed_data.json
```

### 8. Start the development server
```bash
python manage.py runserver
```

The API is now available at **http://127.0.0.1:8000**

| URL | Description |
|---|---|
| `http://127.0.0.1:8000/admin/` | Django Admin Panel |
| `http://127.0.0.1:8000/api/docs/` | Swagger / OpenAPI UI |
| `http://127.0.0.1:8000/api/redoc/` | ReDoc API docs |

---

## 🖥️ Quick Start — Frontend

The frontend lives in the `frontend/` directory and requires Node.js ≥ 18.

### 1. Install frontend dependencies
```bash
cd frontend
npm install
```

### 2. Start the React dev server
```bash
npm run dev
```

The frontend is now available at **http://localhost:5173**

> **Note:** The Vite dev server automatically proxies all `/api/*` requests to `http://127.0.0.1:8000`, so no CORS configuration is needed during development. Make sure the Django server is running first.

### 3. Sign in
Use the superuser credentials you created with `createsuperuser`.

---

## 📖 API Reference

### Authentication

All endpoints require a valid JWT Bearer token (except `/api/docs/`).

**Obtain tokens:**
```http
POST /api/auth/token/
Content-Type: application/json

{
  "username": "admin",
  "password": "yourpassword"
}
```

Response:
```json
{
  "access": "<access_token>",
  "refresh": "<refresh_token>"
}
```

**Use the token:**
```http
Authorization: Bearer <access_token>
```

**Refresh an expired token:**
```http
POST /api/auth/token/refresh/
Content-Type: application/json

{ "refresh": "<refresh_token>" }
```

---

### Menu Endpoints

| Method | URL | Description | Role |
|--------|-----|-------------|------|
| `GET` | `/api/menu/categories/` | List all categories | Authenticated |
| `POST` | `/api/menu/categories/` | Create a category | Admin |
| `GET` | `/api/menu/items/` | List all menu items | Authenticated |
| `GET` | `/api/menu/items/?category=1` | Filter items by category | Authenticated |
| `GET` | `/api/menu/items/available/` | Available items only | Authenticated |
| `POST` | `/api/menu/items/` | Create a menu item | Admin |
| `PATCH` | `/api/menu/items/{id}/` | Update a menu item | Admin |
| `DELETE` | `/api/menu/items/{id}/` | Delete a menu item | Admin |

---

### Table Endpoints

| Method | URL | Description | Role |
|--------|-----|-------------|------|
| `GET` | `/api/tables/` | List all tables | Authenticated |
| `GET` | `/api/tables/?status=available` | Filter by status | Authenticated |
| `GET` | `/api/tables/available/` | Available tables only | Authenticated |
| `POST` | `/api/tables/` | Add a table | Admin |
| `PATCH` | `/api/tables/{id}/` | Update table details | Admin |
| `PATCH` | `/api/tables/{id}/status/` | Update table status | Admin |
| `DELETE` | `/api/tables/{id}/` | Remove a table | Admin |

---

### Reservation Endpoints

| Method | URL | Description | Role |
|--------|-----|-------------|------|
| `GET` | `/api/reservations/` | List all reservations | Authenticated |
| `GET` | `/api/reservations/?date=2025-12-25` | Filter by date | Authenticated |
| `POST` | `/api/reservations/` | Create a reservation | Authenticated |
| `PATCH` | `/api/reservations/{id}/` | Update a reservation | Admin |
| `POST` | `/api/reservations/{id}/cancel/` | Cancel a reservation | Authenticated |
| `DELETE` | `/api/reservations/{id}/` | Delete a reservation | Admin |

**Create reservation example:**
```json
POST /api/reservations/
{
  "table": 3,
  "customer_name": "Jane Smith",
  "customer_phone": "+1 555 0100",
  "customer_email": "jane@example.com",
  "party_size": 4,
  "reservation_date": "2025-12-25",
  "reservation_time": "19:00:00",
  "duration_hours": 2.0,
  "notes": "Vegetarian menu please"
}
```

---

### Order Endpoints

| Method | URL | Description | Role |
|--------|-----|-------------|------|
| `GET` | `/api/orders/` | List all orders | Authenticated |
| `GET` | `/api/orders/?status=preparing` | Filter by status | Authenticated |
| `GET` | `/api/orders/?table=2` | Filter by table | Authenticated |
| `GET` | `/api/orders/?date=2025-12-25` | Filter by date | Authenticated |
| `POST` | `/api/orders/` | Place a new order | Authenticated |
| `GET` | `/api/orders/{id}/` | Order detail | Authenticated |
| `GET` | `/api/orders/{id}/items/` | List order items | Authenticated |
| `PATCH` | `/api/orders/{id}/status/` | Advance order status | Authenticated |
| `DELETE` | `/api/orders/{id}/` | Delete an order | Admin |

**Order status lifecycle:**
```
pending → confirmed → preparing → ready → served → paid
                                                  ↘ cancelled
```

**Place order example:**
```json
POST /api/orders/
{
  "table": 2,
  "notes": "No nuts please",
  "items": [
    { "menu_item": 3, "quantity": 1, "special_instructions": "Well done" },
    { "menu_item": 8, "quantity": 2, "special_instructions": "" }
  ]
}
```

**Update order status:**
```json
PATCH /api/orders/5/status/
{ "status": "preparing" }
```

---

### Inventory Endpoints

| Method | URL | Description | Role |
|--------|-----|-------------|------|
| `GET` | `/api/inventory/` | List all inventory items | Authenticated |
| `GET` | `/api/inventory/?low_stock=true` | Items below threshold | Authenticated |
| `GET` | `/api/inventory/alerts/` | Low-stock summary | Authenticated |
| `GET` | `/api/inventory/transactions/` | Full transaction log | Authenticated |
| `GET` | `/api/inventory/transactions/?item=2` | Transactions for one item | Authenticated |
| `POST` | `/api/inventory/` | Add an inventory item | Admin |
| `PATCH` | `/api/inventory/{id}/` | Update an item | Admin |
| `POST` | `/api/inventory/{id}/restock/` | Add stock + log transaction | Admin |
| `DELETE` | `/api/inventory/{id}/` | Remove an item | Admin |

**Restock example:**
```json
POST /api/inventory/4/restock/
{
  "quantity": 20.5,
  "note": "Weekly delivery from Supplier Co."
}
```

---

### Report Endpoints

| Method | URL | Description | Role |
|--------|-----|-------------|------|
| `GET` | `/api/reports/daily-sales/` | Daily revenue breakdown | **Admin** |
| `GET` | `/api/reports/daily-sales/?from_date=2025-01-01&to_date=2025-01-31` | Date range filter | **Admin** |
| `GET` | `/api/reports/stock-alerts/` | Items below threshold | Authenticated |
| `GET` | `/api/reports/popular-items/` | Top ordered items | Authenticated |
| `GET` | `/api/reports/popular-items/?limit=5&from_date=2025-01-01` | Filtered + limited | Authenticated |

**Daily sales response shape:**
```json
{
  "from_date": "2025-11-01",
  "to_date": "2025-11-30",
  "summary": { "total_revenue": 12480.50, "total_orders": 342 },
  "daily_breakdown": [
    { "day": "2025-11-01", "total_revenue": 480.00, "order_count": 14 }
  ]
}
```

---

## ⚙️ Business Logic

| Rule | Description |
|---|---|
| **Order → Table sync** | Placing an order on a table automatically marks that table `occupied`. Marking an order as `paid` or `cancelled` frees the table back to `available`. This is done via Django signals (`orders/signals.py`). |
| **Reservation conflict check** | Creating a reservation validates that no other confirmed/pending reservation overlaps the same table for the requested date/time window. |
| **Capacity validation** | `party_size` cannot exceed the table's `capacity`. Returns HTTP 400 if violated. |
| **Price snapshot** | `OrderItem.unit_price` is captured from `MenuItem.price` at order creation time — later menu price changes never retroactively affect existing orders. |
| **Unavailability guard** | Ordering a menu item with `is_available = False` is rejected at the serializer level with a validation error. |
| **Stock alerts** | Items where `quantity_in_stock ≤ minimum_threshold` appear in both `/api/inventory/alerts/` and the frontend dashboard banner. |
| **Transaction audit log** | Every stock change (restock, consumption, adjustment) creates a `StockTransaction` record with user, timestamp, and note for full auditability. |

---

## 🖥️ Frontend Pages

| Page | Route | Description |
|---|---|---|
| **Login** | `/login` | JWT authentication form |
| **Dashboard** | `/` | KPI cards, daily revenue area chart, top-items bar chart, recent orders, table grid overview |
| **Menu** | `/menu` | Card grid with category filtering, add/edit/delete modal, availability toggle |
| **Orders** | `/orders` | Sortable list with status filter, cart-based order creation modal, inline status updates, detail view |
| **Tables** | `/tables` | Colored visual grid by status, one-click status change buttons, filter pills, CRUD modal |
| **Reservations** | `/reservations` | Full table list, create/edit modal with all customer and time fields, inline status dropdown |
| **Inventory** | `/inventory` | Color-coded stock level bars, low-stock alert banner, restock modal, full CRUD |
| **Reports** | `/reports` | Date range picker, revenue trend area chart, popular items bar + pie charts, stock alerts table |

---

## 🌍 Environment Variables

### Backend (`.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `SECRET_KEY` | ✅ | — | Django secret key |
| `DEBUG` | ❌ | `True` | Set `False` in production |
| `ALLOWED_HOSTS` | ❌ | `*` | Comma-separated hosts |
| `DATABASE_URL` | ❌ | SQLite | PostgreSQL connection string |
| `CORS_ALLOWED_ORIGINS` | ❌ | `*` | Frontend origin(s) |

Copy `.env.example` to `.env` for the full list of supported variables.

### Frontend (`frontend/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_URL` | ❌ | `''` (proxy) | Backend base URL (for production deployment) |

---

## 🔒 Permissions Summary

| Action | Regular User | Admin |
|---|---|---|
| Read menu / tables / orders / reservations | ✅ | ✅ |
| Place orders | ✅ | ✅ |
| Create reservations | ✅ | ✅ |
| Update order status | ✅ | ✅ |
| Manage menu items / categories | ❌ | ✅ |
| Manage tables | ❌ | ✅ |
| Manage inventory (CRUD + restock) | ❌ | ✅ |
| View daily sales report | ❌ | ✅ |
| Django Admin panel | ❌ | ✅ |

---

## 📦 Dependencies

### Backend (`requirements.txt`)
```
django
djangorestframework
djangorestframework-simplejwt
drf-spectacular
django-cors-headers
python-decouple
Pillow
```

### Frontend (`frontend/package.json`)
```
react, react-dom
react-router-dom
axios
recharts
react-hot-toast
vite, @vitejs/plugin-react
```

---

## 🧩 Running Both Servers

```bash
# Terminal 1 — Django backend (port 8000)
python manage.py runserver

# Terminal 2 — React frontend (port 5173)
cd frontend
npm run dev
```

Then visit **http://localhost:5173** and sign in with your Django superuser credentials.

---

*Built as part of the CodeAlpha Backend Engineering internship — Task 3: Restaurant Management System.*
