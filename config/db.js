const mongoose = require('mongoose')
const config = require('config')

const connectDB = async () => {
	const db = config.get('mongoURI')

	try {
		await mongoose.connect(db, {
			serverSelectionTimeoutMS: 10000
		})

		console.log('MongoDB connected successfully')
		return mongoose.connection
	} catch (error) {
		console.error('MongoDB connection failed:', error.message)
		throw error
	}
}

module.exports = connectDB
