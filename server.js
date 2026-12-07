const express = require('express')
const connectDB = require('./config/db')
const cors = require('cors')
const compression = require('compression')

const app = express()

app.use(compression())

// Connect MongoDB
connectDB()

// CORS configuration
const corsOptions = {
	origin: [
		'http://localhost:5173',
		'https://mdm-smart-management-system.vercel.app'
	],
	credentials: true,
	methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
	allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token']
}

// Apply CORS before routes
app.use(cors(corsOptions))

// Body parser
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Health check
app.get('/', (req, res) => {
	res.status(200).json({
		success: true,
		message: 'MDM Smart Management API is running'
	})
})

// API routes
app.use('/api/auth', require('./route/api/auth'))
app.use('/api/school', require('./route/api/school'))
app.use('/api/stock', require('./route/api/stock'))
app.use('/api/dailyentry', require('./route/api/dailyentry'))
app.use('/api/foodrate', require('./route/api/foodrate'))
app.use('/api/report', require('./route/api/report'))

// Server
const PORT = process.env.PORT || 4000

app.listen(PORT, () => {
	console.log(`Server running on port ${PORT}`)
})
