const express = require('express')
const router = express.Router()
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const config = require('config')
const User = require('../../models/User')

// =====================
// REGISTER
// =====================
router.post('/register', async (req, res) => {
	try {
		const { name, email, phone, password } = req.body

		if (!name || !email || !phone || !password) {
			return res.status(400).json({
				message: 'Name, email, phone and password required'
			})
		}

		let user = await User.findOne({ email })
		if (user) return res.status(400).json({ message: 'User already exists' })

		const salt = await bcrypt.genSalt(10)
		const hashedPassword = await bcrypt.hash(password, salt)

		user = new User({
			name,
			email,
			phone,
			school: null,
			password: hashedPassword
		})

		await user.save()

		const payload = {
			user: {
				id: user.id
			}
		}

		jwt.sign(
			payload,
			config.get('jwtSecret'),
			{ expiresIn: '1h' },
			(err, token) => {
				if (err) throw err
				res.json({ token })
			}
		)
	} catch (err) {
		res.status(500).json({ error: err.message })
	}
})

// =====================
// LOGIN
// =====================
router.post('/login', async (req, res) => {
	try {
		const { email, password } = req.body

		// Validate input
		if (!email || !password) {
			return res.status(400).json({
				message: 'Email and password are required'
			})
		}

		// Find user
		const user = await User.findOne({
			email: email.toLowerCase().trim()
		})

		if (!user) {
			return res.status(401).json({
				message: 'Invalid email or password'
			})
		}

		// Check password
		const isMatch = await bcrypt.compare(password, user.password)

		if (!isMatch) {
			return res.status(401).json({
				message: 'Invalid email or password'
			})
		}

		// JWT payload
		const payload = {
			user: {
				id: user.id
			}
		}

		// Generate token
		jwt.sign(
			payload,
			config.get('jwtSecret'),
			{ expiresIn: '1h' },
			(err, token) => {
				if (err) {
					console.error('JWT Error:', err)

					return res.status(500).json({
						message: 'Failed to generate authentication token'
					})
				}

				return res.status(200).json({
					message: 'Login successful',
					token,

					user: {
						id: user._id,
						name: user.name,
						email: user.email,

						// Important for frontend flow
						schoolId: user.schoolId || null,

						// If you have this field in User model
						isSchoolSetup: !!user.schoolId
					}
				})
			}
		)
	} catch (err) {
		console.error('Login Error:', err)

		return res.status(500).json({
			message: 'Server error'
		})
	}
})

module.exports = router
