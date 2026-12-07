const express = require('express')
const connectDB = require('./config/db')
const cors = require('cors')

const app = express()

// Connect to Database
connectDB()

// Middleware

// Enable CORS
app.use(
	cors({
		origin: [
			'http://localhost:5173',
			'https://mdm-smart-management-system.vercel.app'
		],
		credentials: true
	})
)

// Body Parser (VERY IMPORTANT)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Routes
app.use('/api/auth', require('./route/api/auth'))
app.use('/api/school', require('./route/api/school'))
app.use('/api/stock', require('./route/api/stock'))
app.use('/api/dailyentry', require('./route/api/dailyentry'))
app.use('/api/foodrate', require('./route/api/foodrate'))
app.use('/api/report', require('./route/api/report'))
// Test route
app.get('/', (req, res) => {
	res.send('API is running')
})

// Start Server
const PORT = process.env.PORT || 4000
app.listen(PORT, () => {
	console.log(`Server is running on port ${PORT}`)
})
