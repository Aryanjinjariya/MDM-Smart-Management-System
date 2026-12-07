const express = require('express')
const router = express.Router()

const auth = require('../../middleware/auth')
const FoodRate = require('../../models/Foodrate')
const User = require('../../models/User')

const GROUPS = ['balvatika_1_5', '6_8']
const ITEMS = ['wheat', 'rice', 'dal', 'oil', 'chana']

// =====================================================
// HELPER - GET SCHOOL
// =====================================================

const getSchool = async userId => {
	const user = await User.findById(userId).select('school')

	if (!user) {
		throw new Error('User not found')
	}

	if (!user.school) {
		throw new Error('School is not assigned to this user')
	}

	return user.school
}

// =====================================================
// HELPER - VALIDATE FOOD RATE
// Non-negative number, maximum 3 decimal places
// =====================================================

const isValidRate = value => {
	if (
		value === undefined ||
		value === null ||
		value === '' ||
		typeof value === 'boolean'
	) {
		return false
	}

	const rate = Number(value)

	return (
		Number.isFinite(rate) &&
		rate >= 0 &&
		Math.abs(rate * 1000 - Math.round(rate * 1000)) < 0.000001
	)
}

const formatRate = value => {
	return Math.round((Number(value) + Number.EPSILON) * 1000) / 1000
}

// =====================================================
// HELPER - VALIDATE GROUP AND ITEM
// =====================================================

const validateGroupItem = (group, item) => {
	if (!GROUPS.includes(group)) {
		return 'Invalid group'
	}

	if (!ITEMS.includes(item)) {
		return 'Invalid food item'
	}

	return null
}

// =====================================================
// POST - CREATE / UPDATE SINGLE FOOD RATE
// POST /api/foodrate
// =====================================================

router.post('/', auth, async (req, res) => {
	try {
		const school = await getSchool(req.user.id)

		const { group, item, gram_per_student } = req.body

		const validationError = validateGroupItem(group, item)

		if (validationError) {
			return res.status(400).json({
				success: false,
				message: validationError
			})
		}

		if (!isValidRate(gram_per_student)) {
			return res.status(400).json({
				success: false,
				message:
					'gram_per_student must be a non-negative number with maximum 3 decimal places'
			})
		}

		const foodRate = await FoodRate.findOneAndUpdate(
			{ school, group, item },
			{
				$set: {
					gram_per_student: formatRate(gram_per_student)
				}
			},
			{
				new: true,
				upsert: true,
				runValidators: true,
				setDefaultsOnInsert: true
			}
		)

		return res.status(200).json({
			success: true,
			message: 'Food rate saved successfully',
			foodRate
		})
	} catch (err) {
		console.error('Save food rate error:', err)

		return res.status(500).json({
			success: false,
			message: err.message || 'Unable to save food rate'
		})
	}
})

// =====================================================
// POST - SAVE ALL FOOD RATES FOR ONE GROUP
// POST /api/foodrate/bulk
// =====================================================

router.post('/bulk', auth, async (req, res) => {
	try {
		const school = await getSchool(req.user.id)

		const { group, items } = req.body

		if (!GROUPS.includes(group)) {
			return res.status(400).json({
				success: false,
				message: 'Invalid group'
			})
		}

		if (!Array.isArray(items) || items.length !== ITEMS.length) {
			return res.status(400).json({
				success: false,
				message: 'Please provide all five food rates'
			})
		}

		const submittedItems = items.map(data => data?.item)

		if (
			new Set(submittedItems).size !== ITEMS.length ||
			!ITEMS.every(item => submittedItems.includes(item))
		) {
			return res.status(400).json({
				success: false,
				message: 'Provide each food item exactly once'
			})
		}

		for (const data of items) {
			if (!isValidRate(data?.gram_per_student)) {
				return res.status(400).json({
					success: false,
					message: `Invalid gram_per_student for ${data?.item}. Use maximum 3 decimal places.`
				})
			}
		}

		const operations = items.map(data => ({
			updateOne: {
				filter: {
					school,
					group,
					item: data.item
				},
				update: {
					$set: {
						gram_per_student: formatRate(data.gram_per_student)
					}
				},
				upsert: true
			}
		}))

		await FoodRate.bulkWrite(operations, {
			ordered: true
		})

		const results = await FoodRate.find({
			school,
			group
		}).sort({ item: 1 })

		return res.status(200).json({
			success: true,
			message: 'Food rates saved successfully',
			group,
			count: results.length,
			items: results,
			rates: results
		})
	} catch (err) {
		console.error('Bulk food rate save error:', err)

		return res.status(500).json({
			success: false,
			message: err.message || 'Unable to save food rates'
		})
	}
})

// =====================================================
// GET - ALL FOOD RATES
// GET /api/foodrate
// =====================================================

router.get('/', auth, async (req, res) => {
	try {
		const school = await getSchool(req.user.id)

		const { group, item } = req.query
		const filter = { school }

		if (group) {
			if (!GROUPS.includes(group)) {
				return res.status(400).json({
					success: false,
					message: 'Invalid group'
				})
			}

			filter.group = group
		}

		if (item) {
			if (!ITEMS.includes(item)) {
				return res.status(400).json({
					success: false,
					message: 'Invalid food item'
				})
			}

			filter.item = item
		}

		const rates = await FoodRate.find(filter).sort({
			group: 1,
			item: 1
		})

		return res.status(200).json({
			success: true,
			count: rates.length,
			items: rates,
			rates
		})
	} catch (err) {
		console.error('Get food rates error:', err)

		return res.status(500).json({
			success: false,
			message: err.message || 'Unable to fetch food rates'
		})
	}
})

// =====================================================
// GET - FOOD RATES BY GROUP
// GET /api/foodrate/group/:group
// =====================================================

router.get('/group/:group', auth, async (req, res) => {
	try {
		const school = await getSchool(req.user.id)
		const { group } = req.params

		if (!GROUPS.includes(group)) {
			return res.status(400).json({
				success: false,
				message: 'Invalid group'
			})
		}

		const rates = await FoodRate.find({
			school,
			group
		}).sort({ item: 1 })

		return res.status(200).json({
			success: true,
			group,
			count: rates.length,
			items: rates,
			rates
		})
	} catch (err) {
		console.error('Get group food rates error:', err)

		return res.status(500).json({
			success: false,
			message: err.message || 'Unable to fetch group food rates'
		})
	}
})

// =====================================================
// GET - SINGLE FOOD RATE
// GET /api/foodrate/:group/:item
// =====================================================

router.get('/:group/:item', auth, async (req, res) => {
	try {
		const school = await getSchool(req.user.id)
		const { group, item } = req.params

		const validationError = validateGroupItem(group, item)

		if (validationError) {
			return res.status(400).json({
				success: false,
				message: validationError
			})
		}

		const foodRate = await FoodRate.findOne({
			school,
			group,
			item
		})

		if (!foodRate) {
			return res.status(404).json({
				success: false,
				message: 'Food rate not found'
			})
		}

		return res.status(200).json({
			success: true,
			foodRate
		})
	} catch (err) {
		console.error('Get single food rate error:', err)

		return res.status(500).json({
			success: false,
			message: err.message || 'Unable to fetch food rate'
		})
	}
})

// =====================================================
// PUT - UPDATE FOOD RATE
// PUT /api/foodrate/:group/:item
// =====================================================

router.put('/:group/:item', auth, async (req, res) => {
	try {
		const school = await getSchool(req.user.id)

		const { group, item } = req.params
		const { gram_per_student } = req.body

		const validationError = validateGroupItem(group, item)

		if (validationError) {
			return res.status(400).json({
				success: false,
				message: validationError
			})
		}

		if (!isValidRate(gram_per_student)) {
			return res.status(400).json({
				success: false,
				message:
					'gram_per_student must be a non-negative number with maximum 3 decimal places'
			})
		}

		const foodRate = await FoodRate.findOneAndUpdate(
			{ school, group, item },
			{
				$set: {
					gram_per_student: formatRate(gram_per_student)
				}
			},
			{
				new: true,
				runValidators: true
			}
		)

		if (!foodRate) {
			return res.status(404).json({
				success: false,
				message: 'Food rate not found'
			})
		}

		return res.status(200).json({
			success: true,
			message: 'Food rate updated successfully',
			foodRate
		})
	} catch (err) {
		console.error('Update food rate error:', err)

		return res.status(500).json({
			success: false,
			message: err.message || 'Unable to update food rate'
		})
	}
})

// =====================================================
// DELETE - FOOD RATE
// DELETE /api/foodrate/:group/:item
// =====================================================

router.delete('/:group/:item', auth, async (req, res) => {
	try {
		const school = await getSchool(req.user.id)

		const { group, item } = req.params

		const validationError = validateGroupItem(group, item)

		if (validationError) {
			return res.status(400).json({
				success: false,
				message: validationError
			})
		}

		const foodRate = await FoodRate.findOneAndDelete({
			school,
			group,
			item
		})

		if (!foodRate) {
			return res.status(404).json({
				success: false,
				message: 'Food rate not found'
			})
		}

		return res.status(200).json({
			success: true,
			message: 'Food rate deleted successfully'
		})
	} catch (err) {
		console.error('Delete food rate error:', err)

		return res.status(500).json({
			success: false,
			message: err.message || 'Unable to delete food rate'
		})
	}
})

module.exports = router
