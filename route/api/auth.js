const express = require('express')
const router = express.Router()
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const config = require('config')
const User = require('../../models/User')

// Generate authentication token
const generateToken = userId => {
	return jwt.sign({ user: { id: userId } }, config.get('jwtSecret'), {
		expiresIn: '1h'
	})
}

// =====================
// REGISTER
// =====================
router.post('/register', async (req, res) => {
	try {
		const name = req.body.name?.trim()
		const email = req.body.email?.toLowerCase().trim()
		const phone = String(req.body.phone || '').trim()
		const password = req.body.password

		if (!name || !email || !phone || !password) {
			return res.status(400).json({
				success: false,
				message: 'Name, email, phone and password are required'
			})
		}

		if (password.length < 6) {
			return res.status(400).json({
				success: false,
				message: 'Password must be at least 6 characters'
			})
		}

		// Check existing user
		const existingUser = await User.findOne({ email }).lean()

		if (existingUser) {
			return res.status(409).json({
				success: false,
				message: 'User already exists. Please login.'
			})
		}

		// Hash password
		const hashedPassword = await bcrypt.hash(password, 10)

		// Create user
		const user = await User.create({
			name,
			email,
			phone,
			school: null,
			password: hashedPassword
		})

		// Generate token
		const token = generateToken(user._id)

		// IMPORTANT: Send response after successful registration
		return res.status(201).json({
			success: true,
			message: 'Registration successful',
			token,
			user: {
				id: user._id,
				name: user.name,
				email: user.email,
				schoolId: user.schoolId || user.school || null,
				isSchoolSetup: !!(user.schoolId || user.school)
			}
		})
	} catch (err) {
		console.error('Registration Error:', err)

		// Handle duplicate email/unique index race condition
		if (err.code === 11000) {
			return res.status(409).json({
				success: false,
				message: 'User already exists. Please login.'
			})
		}

		return res.status(500).json({
			success: false,
			message: 'Registration failed. Please try again.'
		})
	}
})

// =====================
// LOGIN
// =====================
router.post('/login', async (req, res) => {
	try {
		const email = req.body.email?.toLowerCase().trim()
		const password = req.body.password

		if (!email || !password) {
			return res.status(400).json({
				success: false,
				message: 'Email and password are required'
			})
		}

		const user = await User.findOne({ email })

		if (!user) {
			return res.status(401).json({
				success: false,
				message: 'Invalid email or password'
			})
		}

		const isMatch = await bcrypt.compare(password, user.password)

		if (!isMatch) {
			return res.status(401).json({
				success: false,
				message: 'Invalid email or password'
			})
		}

		const token = generateToken(user._id)

		const schoolId = user.schoolId || user.school || null

		return res.status(200).json({
			success: true,
			message: 'Login successful',
			token,
			user: {
				id: user._id,
				name: user.name,
				email: user.email,
				schoolId,
				isSchoolSetup: !!schoolId
			}
		})
	} catch (err) {
		console.error('Login Error:', err)

		return res.status(500).json({
			success: false,
			message: 'Login failed. Please try again.'
		})
	}
})

module.exports = router
