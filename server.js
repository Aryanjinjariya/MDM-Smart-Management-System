const express = require('express')
const connectDB = require('./config/db')
const cors = require('cors')

const app = express()

connectDB()

// CORS configuration
app.use(
	cors({
		origin: [
			'http://localhost:5173',
			'https://mdm-smart-management-system.vercel.app'
		],
		credentials: true,
		methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
		allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token']
	})
)

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// API routes
app.use('/api/auth', require('./routes/api/auth'))
app.use('/api/school', require('./routes/api/school'))
app.use('/api/stock', require('./routes/api/stock'))
app.use('/api/dailyentry', require('./routes/api/dailyentry'))
app.use('/api/foodrate', require('./routes/api/foodrate'))
app.use('/api/report', require('./routes/api/report'))

const PORT = process.env.PORT || 4000

app.listen(PORT, () => {
	console.log(`Server running on port ${PORT}`)
})
