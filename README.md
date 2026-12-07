# MDM Smart Management System

A web-based **Mid-Day Meal (MDM) Smart Management System** designed to simplify school meal management, monthly stock tracking, daily student meal entries, food rate management, and report generation.

The system helps schools manage their Mid-Day Meal operations digitally with an organized dashboard and downloadable reports.

## 🚀 Live Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas

> Add your actual Vercel and Render deployment URLs here.

## ✨ Features

### 1. User Authentication
- User registration and login
- Secure password hashing
- JWT-based authentication
- Protected routes

### 2. School Management
- School registration and setup
- School information management
- Update school details
- District and state information

### 3. Food Rate Management
- Manage food rates for different student groups
- Balvatika and Classes 1–5
- Classes 6–8
- Save and update food rates
- MongoDB data storage

### 4. Monthly Stock Management
- Manage monthly food stock
- Wheat, Rice, Dal, Oil and Chana
- Opening stock
- Received stock
- Total available stock
- Used stock
- Closing stock
- Group-wise stock management

### 5. Daily Entry Management
- Daily student attendance and meal entries
- Student category-wise records
- Boys and girls count
- SC, ST, OBC and Other categories
- Automatic quantity calculations
- Stock consumption tracking
- Daily entry editing and management

### 6. Reports Management
- Daily entry reports
- Monthly stock reports
- Date-wise report generation
- Excel report downloads
- PDF report downloads
- English and Gujarati language support

### 7. Dashboard
- School information
- Stock overview
- Food rate overview
- Daily entry summary
- Management statistics

### 8. Settings
- Language selection
- English and Gujarati support
- Notification preferences
- User account settings

## 🛠️ Technologies Used

### Frontend
- React.js
- Vite
- Redux Toolkit
- React Router DOM
- Tailwind CSS
- Axios
- Lucide React
- XLSX
- html2pdf.js
- React i18next

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcrypt
- CORS

### Deployment
- Vercel – Frontend Hosting
- Render – Backend Hosting
- MongoDB Atlas – Database Hosting
- GitHub – Source Code Management

## 📁 Project Structure

```text
MDM-Smart-Management-System/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── features/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── app/
│   │   └── main.jsx
│   │
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── config/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── package.json
│   └── server.js
│
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

Install the following:

- Node.js
- npm
- MongoDB Atlas account or local MongoDB
- Git

### 1. Clone Repository

```bash
git clone https://github.com/Aryanjinjariya/MDM-Smart-Management-System.git
```

```bash
cd MDM-Smart-Management-System
```

### 2. Setup Backend

```bash
cd server
npm install
```

Create a `.env` file in the server directory:

```env
PORT=4000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
NODE_ENV=development
```

Start backend:

```bash
npm run dev
```

### 3. Setup Frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `.env` file in the client directory:

```env
VITE_API_URL=http://localhost:4000/api
```

Start frontend:

```bash
npm run dev
```

Frontend runs at:

```text
http://localhost:5173
```

Backend runs at:

```text
http://localhost:4000
```

## 🌐 Production Deployment

### Frontend Deployment – Vercel

1. Import your GitHub repository into Vercel.
2. Set Root Directory to `client`.
3. Configure the build command:

```bash
npm run build
```

4. Configure the output directory:

```text
dist
```

5. Add the environment variable:

```env
VITE_API_URL=https://your-backend-url.onrender.com/api
```

6. Deploy the frontend.

### Backend Deployment – Render

1. Create a new Web Service on Render.
2. Connect your GitHub repository.
3. Set Root Directory to `server`.
4. Configure build command:

```bash
npm install
```

5. Configure start command according to your backend package scripts, for example:

```bash
npm start
```

6. Add environment variables:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
NODE_ENV=production
```

7. Deploy the backend.

### CORS Configuration

Allow your Vercel frontend domain in the backend CORS configuration.

```js
app.use(cors({
    origin: [
        'http://localhost:5173',
        'https://your-frontend.vercel.app'
    ],
    credentials: true
}))
```

## 🔐 Security

- Password hashing with bcrypt
- JWT-based authentication
- Protected API routes
- Environment variables for sensitive configuration
- CORS configuration
- MongoDB connection security

Never commit `.env` files, database credentials, or JWT secrets to GitHub.

## 🌍 Language Support

The application supports:

- English
- Gujarati

## 👨‍💻 Developer

**Aryan Jinjariya**

- GitHub: https://github.com/Aryanjinjariya

## 📄 License

This project is developed for educational and management purposes.

---

**MDM Smart Management System – Making School Meal Management Smarter, Simpler and More Efficient.**
