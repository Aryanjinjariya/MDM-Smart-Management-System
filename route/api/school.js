const express = require('express')
const router = express.Router()

const auth = require('../../middleware/auth')
const School = require('../../models/School')
const User = require('../../models/User')

// Escape special regex characters
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// ======================================
// CREATE SCHOOL
// POST /api/school/create
// ======================================
router.post('/create', auth, async (req, res) => {
	try {
		const { name, address, city, district, state, pincode } = req.body

		// Validate school name
		if (!name || typeof name !== 'string' || !name.trim()) {
			return res.status(400).json({
				success: false,
				message: 'School name is required'
			})
		}

		const trimmedName = name.trim()

		// Find logged-in user
		const user = await User.findById(req.user.id)

		if (!user) {
			return res.status(404).json({
				success: false,
				message: 'User not found'
			})
		}

		// Check whether user already has a school
		if (user.school) {
			return res.status(400).json({
				success: false,
				message: 'User already has a school'
			})
		}

		// Check duplicate school name (case insensitive)
		const existingSchool = await School.findOne({
			name: {
				$regex: `^${escapeRegex(trimmedName)}$`,
				$options: 'i'
			}
		})

		if (existingSchool) {
			return res.status(409).json({
				success: false,
				message: 'School already exists'
			})
		}

		// Create school
		const school = await School.create({
			name: trimmedName,
			address,
			city,
			district,
			state,
			kendraNo: req.body.kendraNo || '',
			pincode,
			createdBy: user._id
		})

		// Attach school to user
		user.school = school._id
		await user.save()

		return res.status(201).json({
			success: true,
			message: 'School created successfully',
			school
		})
	} catch (err) {
		console.error('Create school error:', err)

		// Handle MongoDB unique index duplicate error
		if (err.code === 11000) {
			return res.status(409).json({
				success: false,
				message: 'School already exists'
			})
		}

		return res.status(500).json({
			success: false,
			message: 'Server error while creating school',
			error: err.message
		})
	}
})

// ======================================
// GET LOGGED-IN USER SCHOOL
// GET /api/school
// ======================================
router.get('/', auth, async (req, res) => {
	try {
		const user = await User.findById(req.user.id).populate('school')

		if (!user) {
			return res.status(404).json({
				success: false,
				message: 'User not found'
			})
		}

		return res.status(200).json({
			success: true,
			school: user.school || null
		})
	} catch (err) {
		console.error('Get school error:', err)

		return res.status(500).json({
			success: false,
			message: 'Server error while fetching school',
			error: err.message
		})
	}
})
// ======================================
// UPDATE SCHOOL DETAILS
// PUT /api/school/update
// ======================================
router.put('/update', auth, async (req, res) => {
	try {
		const { name, kendraNo, address, city, district, state, pincode } = req.body

		// Validate school name
		if (!name || typeof name !== 'string' || !name.trim()) {
			return res.status(400).json({
				success: false,
				message: 'School name is required'
			})
		}

		// Find logged-in user
		const user = await User.findById(req.user.id)

		if (!user) {
			return res.status(404).json({
				success: false,
				message: 'User not found'
			})
		}

		if (!user.school) {
			return res.status(404).json({
				success: false,
				message: 'No school is linked to this user'
			})
		}

		// Find school belonging to this user
		const school = await School.findOne({
			_id: user.school,
			createdBy: user._id
		})

		if (!school) {
			return res.status(404).json({
				success: false,
				message: 'School not found or access denied'
			})
		}

		const trimmedName = name.trim()

		// Check duplicate name excluding current school
		const existingSchool = await School.findOne({
			_id: { $ne: school._id },
			name: {
				$regex: `^${escapeRegex(trimmedName)}$`,
				$options: 'i'
			}
		})

		if (existingSchool) {
			return res.status(409).json({
				success: false,
				message: 'Another school already uses this name'
			})
		}

		// Update school fields
		school.name = trimmedName
		school.kendraNo = kendraNo?.trim() || ''
		school.address = address?.trim() || ''
		school.city = city?.trim() || ''
		school.district = district?.trim() || ''
		school.state = state?.trim() || 'Gujarat'
		school.pincode = pincode?.trim() || ''

		await school.save()

		return res.status(200).json({
			success: true,
			message: 'School details updated successfully',
			school
		})
	} catch (err) {
		console.error('Update school error:', err)

		if (err.code === 11000) {
			return res.status(409).json({
				success: false,
				message: 'School name already exists'
			})
		}

		return res.status(500).json({
			success: false,
			message: 'Server error while updating school',
			error: err.message
		})
	}
})

module.exports = router
