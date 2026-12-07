const express = require('express')
const connectDB = require('./config/db')
const cors = require('cors')
const config = require('config')

const app = express()

// ===============================
// CORS CONFIGURATION
// ===============================
const allowedOrigins = [
	'http://localhost:5173',
	'https://mdm-smart-management-system.vercel.app'
]

app.use(
	cors({
		origin: (origin, callback) => {
			// Allow requests without an origin (e.g. server-to-server)
			if (!origin || allowedOrigins.includes(origin)) {
				return callback(null, true)
			}

			return callback(new Error('Not allowed by CORS'))
		},
		credentials: true
	})
)

// ===============================
// BODY PARSER
// ===============================
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// ===============================
// API ROUTES
// ===============================
app.use('/api/auth', require('./route/api/auth'))
app.use('/api/school', require('./route/api/school'))
app.use('/api/stock', require('./route/api/stock'))
app.use('/api/dailyentry', require('./route/api/dailyentry'))
app.use('/api/foodrate', require('./route/api/foodrate'))
app.use('/api/report', require('./route/api/report'))

// ===============================
// TEST ROUTE
// ===============================
app.get('/', (req, res) => {
	res.status(200).send('MDM Smart Management System API is running')
})

// ===============================
// START SERVER AFTER DB CONNECTS
// ===============================
const startServer = async () => {
	try {
		await connectDB()

		const PORT = process.env.PORT || config.get('port') || 4000

		app.listen(PORT, () => {
			console.log(`Server is running on port ${PORT}`)
		})
	} catch (error) {
		console.error('Server startup failed:', error.message)
		process.exit(1)
	}
}

startServer()
