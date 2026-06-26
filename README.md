# Smart Mass Management System (MERN Stack)

A complete full-stack **Mass Management System** built with MongoDB, Express.js, React.js, and Node.js. It features a modern design styled with Tailwind CSS, dark mode support, and interactive analytics.

---

## 🚀 Features

### 1. Authentication & Role Security
* **Access Control**: Secure roles for `Admin`, `Manager`, and `Member`.
* **Password Security**: Uses `bcryptjs` hashing in the database.
* **Session Management**: JWT token-based authentication.

### 2. Dashboard Analytics
* **Summary Metrics**: Real-time counters for members, portions served, expenses, deposits, and meal rate.
* **Interactive Recharts**:
  * **Category Shares**: Visual breakdown of grocery and utility expenses.
  * **Daily Activities**: Line-area charts comparing served meals against daily grocery spending.
* **Audit log feeds**: Dashboard shows recent administrative action logs.

### 3. Member Registry
* Admins and Managers can add, update, and manage member profiles.
* Admin users can provision system logins and update user access roles (Admin/Manager/Member) directly from the editing dialog.

### 4. Portion Selections (Self-Service)
* Managers and Members can self-service their portions (Breakfast, Lunch, Dinner) for any date.
* Circular selectors (`Off`, `1x`, `2x`) offer Portion control.
* Validation ensures members can only write/edit their own linked ledger account.

### 5. Utilities & Expenses
* Log utility bills (Gas, Electricity, Internet) or daily market groceries.
* Spender mapping to log which member bought items.

### 6. Deposit Ledger
* Record funds paid by borders to the mass account with reference logs.

### 7. Auto Calculations
Calculations dynamically aggregate data for a selected month:
* **Meal Rate** = `Total Expenses / Total Served Portions`.
* **Member Cost** = `Member's Served Portions × Meal Rate`.
* **Balance / Due** = `Total Deposited - Member Cost` (color-coded to identify surplus credits or outstanding dues).

### 8. PDF & Excel Exports
* Export ledgers, transactions, and meal histories immediately to Excel files (`.xlsx`) or styled PDFs.

---

## 🛠️ How to Run Locally

### 1. Setup MongoDB
Ensure a local MongoDB daemon is listening on port `27017` or insert your **MongoDB Atlas** cloud connection string in `backend/.env`:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxx.mongodb.net/smart-mass-db?appName=Cluster0
```

### 2. Configure Backend Environment
1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Install npm modules:
   ```bash
   npm install
   ```
3. Initialize the database (demo records cleanup & default Admin creation):
   ```bash
   npm run clean
   ```
4. Start the Express server:
   ```bash
   npm run dev
   ```
   *(Running on `http://localhost:5000`)*

### 3. Configure Frontend React Client
1. In a separate terminal, navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install npm modules:
   ```bash
   npm install
   ```
3. Start the Vite React client:
   ```bash
   npm run dev
   ```
   *(Running on `http://localhost:5173`)*

---

## 🔑 Default Accounts (For Testing)
Password is `password123` for all:

* **System Admin**: `admin@smartmass.com`
* **Mess Manager**: `manager@smartmass.com`
* **Mass Member**: `tanvir@smartmass.com`
