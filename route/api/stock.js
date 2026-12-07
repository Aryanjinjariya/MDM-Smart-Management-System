const express = require('express')
const router = express.Router()

const auth = require('../../middleware/auth')
const Stock = require('../../models/Stock')
const User = require('../../models/User')

const ITEMS = ['wheat', 'rice', 'dal', 'oil', 'chana']
const GROUPS = ['balvatika_1_5', '6_8']
const DECIMAL_FACTOR = 1000

// =====================================================
// HELPERS
// =====================================================

const isValidMonth = month =>
	typeof month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)

const roundGram = value =>
	Math.round((Number(value) + Number.EPSILON) * DECIMAL_FACTOR) / DECIMAL_FACTOR

const isValidQuantity = value => {
	if (
		value === undefined ||
		value === null ||
		value === '' ||
		typeof value === 'boolean'
	) {
		return false
	}

	const number = Number(value)

	return (
		Number.isFinite(number) &&
		number >= 0 &&
		Math.abs(number * DECIMAL_FACTOR - Math.round(number * DECIMAL_FACTOR)) <
			0.000001
	)
}

const getSchoolId = async req => {
	if (req.user?.school) {
		return req.user.school._id || req.user.school
	}

	const userId = req.user?.id || req.user?._id || req.user?.user?.id

	if (!userId) {
		const error = new Error('User authentication information is missing')
		error.status = 401
		throw error
	}

	const user = await User.findById(userId).select('school')

	if (!user) {
		const error = new Error('User not found')
		error.status = 404
		throw error
	}

	if (!user.school) {
		const error = new Error(
			'School not found. Please complete school setup first.'
		)
		error.status = 400
		throw error
	}

	return user.school
}

const validateGroup = group => GROUPS.includes(group)
const validateItem = item => ITEMS.includes(item)

const sendError = (res, error) => {
	console.error(error)

	return res.status(error.status || 500).json({
		message: error.message || 'Internal server error'
	})
}

const getSummary = stockList => {
	const summary = stockList.reduce(
		(result, item) => {
			result.opening += Number(item.opening || 0)
			result.received += Number(item.received || 0)
			result.total += Number(item.total || 0)
			result.used += Number(item.used || 0)
			result.closing += Number(item.closing || 0)

			return result
		},
		{
			opening: 0,
			received: 0,
			total: 0,
			used: 0,
			closing: 0
		}
	)

	Object.keys(summary).forEach(key => {
		summary[key] = roundGram(summary[key])
	})

	return summary
}

const formatReportItems = stockList =>
	stockList.map(item => ({
		item: item.item,
		opening: Number(item.opening || 0),
		received: Number(item.received || 0),
		total: Number(item.total || 0),
		used: Number(item.used || 0),
		closing: Number(item.closing || 0),
		unit: 'g'
	}))

const getStockInput = data => {
	const openingValue = data.opening ?? 0
	const receivedValue = data.received ?? 0

	if (!isValidQuantity(openingValue) || !isValidQuantity(receivedValue)) {
		return null
	}

	return {
		opening: roundGram(openingValue),
		received: roundGram(receivedValue)
	}
}

// =====================================================
// CREATE / UPDATE MONTHLY STOCK
// POST /monthly
// =====================================================

router.post('/monthly', auth, async (req, res) => {
	try {
		const { month, group, items } = req.body

		if (!isValidMonth(month)) {
			return res.status(400).json({
				message: 'Valid month is required. Use YYYY-MM format.'
			})
		}

		if (!validateGroup(group)) {
			return res.status(400).json({
				message: 'Invalid stock group.'
			})
		}

		if (!Array.isArray(items) || items.length === 0) {
			return res.status(400).json({
				message: 'At least one stock item is required.'
			})
		}

		// Validate all items before saving anything.
		const seenItems = new Set()
		const validatedItems = []

		for (const data of items) {
			const { item } = data || {}

			if (!validateItem(item)) {
				return res.status(400).json({
					message: `Invalid stock item: ${item}`
				})
			}

			if (seenItems.has(item)) {
				return res.status(400).json({
					message: `Duplicate stock item: ${item}`
				})
			}

			seenItems.add(item)

			const quantities = getStockInput(data)

			if (!quantities) {
				return res.status(400).json({
					message: `${item}: opening and received quantities must be valid non-negative numbers with maximum 3 decimal places.`
				})
			}

			validatedItems.push({
				item,
				...quantities
			})
		}

		const schoolId = await getSchoolId(req)

		// Check every existing item before updating any item.
		const existingStocks = await Stock.find({
			school: schoolId,
			month,
			group,
			item: { $in: validatedItems.map(data => data.item) }
		})

		const existingStockMap = new Map(
			existingStocks.map(stock => [stock.item, stock])
		)

		for (const data of validatedItems) {
			const existingStock = existingStockMap.get(data.item)
			const total = roundGram(data.opening + data.received)
			const used = Number(existingStock?.used || 0)

			if (total + 0.000001 < used) {
				return res.status(400).json({
					message: `${data.item}: total stock cannot be less than already used stock (${used} g).`
				})
			}
		}

		const results = []

		for (const data of validatedItems) {
			const total = roundGram(data.opening + data.received)

			const stock = await Stock.findOneAndUpdate(
				{
					school: schoolId,
					month,
					group,
					item: data.item
				},
				{
					$set: {
						opening: data.opening,
						received: data.received,
						total
					},
					$setOnInsert: {
						school: schoolId,
						month,
						group,
						item: data.item,
						used: 0
					}
				},
				{
					new: true,
					upsert: true,
					runValidators: true,
					setDefaultsOnInsert: true
				}
			)

			// Preserve consumption already deducted by Daily Entry.
			stock.closing = roundGram(
				Number(stock.total || 0) - Number(stock.used || 0)
			)

			if (stock.closing < 0) {
				return res.status(400).json({
					message: `${data.item}: closing stock cannot be negative.`
				})
			}

			await stock.save()
			results.push(stock)
		}

		return res.json({
			message: 'Monthly stock saved successfully.',
			stock: results
		})
	} catch (error) {
		return sendError(res, error)
	}
})

// =====================================================
// GET MONTHLY STOCK
// GET /monthly?month=&group=
// =====================================================

router.get('/monthly', auth, async (req, res) => {
	try {
		const { month, group } = req.query

		if (!isValidMonth(month)) {
			return res.status(400).json({
				message: 'Valid month is required. Use YYYY-MM format.'
			})
		}

		if (group && !validateGroup(group)) {
			return res.status(400).json({
				message: 'Invalid stock group.'
			})
		}

		const schoolId = await getSchoolId(req)

		const filter = {
			school: schoolId,
			month
		}

		if (group) filter.group = group

		const stock = await Stock.find(filter).sort({
			group: 1,
			item: 1
		})

		return res.json(stock)
	} catch (error) {
		return sendError(res, error)
	}
})

// =====================================================
// GET CURRENT STOCK
// GET /current?month=&group=
// =====================================================

router.get('/current', auth, async (req, res) => {
	try {
		const { month, group } = req.query

		if (!isValidMonth(month)) {
			return res.status(400).json({
				message: 'Valid month is required. Use YYYY-MM format.'
			})
		}

		if (!validateGroup(group)) {
			return res.status(400).json({
				message: 'Valid stock group is required.'
			})
		}

		const schoolId = await getSchoolId(req)

		const stock = await Stock.find({
			school: schoolId,
			month,
			group
		}).sort({ item: 1 })

		return res.json({
			month,
			group,
			stock
		})
	} catch (error) {
		return sendError(res, error)
	}
})

// =====================================================
// GET ITEM-WISE STOCK
// GET /item/:item?month=&group=
// =====================================================

router.get('/item/:item', auth, async (req, res) => {
	try {
		const { item } = req.params
		const { month, group } = req.query

		if (!validateItem(item)) {
			return res.status(400).json({
				message: 'Invalid stock item.'
			})
		}

		if (!isValidMonth(month)) {
			return res.status(400).json({
				message: 'Valid month is required. Use YYYY-MM format.'
			})
		}

		if (!validateGroup(group)) {
			return res.status(400).json({
				message: 'Valid stock group is required.'
			})
		}

		const schoolId = await getSchoolId(req)

		const stock = await Stock.findOne({
			school: schoolId,
			month,
			group,
			item
		})

		if (!stock) {
			return res.status(404).json({
				message: `Monthly stock not found for ${item}.`
			})
		}

		return res.json(stock)
	} catch (error) {
		return sendError(res, error)
	}
})

// =====================================================
// CONSUME STOCK
// POST /consume
// Quantity is always in grams.
// =====================================================

router.post('/consume', auth, async (req, res) => {
	try {
		const { month, group, item, quantity } = req.body

		if (!isValidMonth(month)) {
			return res.status(400).json({
				message: 'Valid month is required. Use YYYY-MM format.'
			})
		}

		if (!validateGroup(group)) {
			return res.status(400).json({
				message: 'Invalid stock group.'
			})
		}

		if (!validateItem(item)) {
			return res.status(400).json({
				message: 'Invalid stock item.'
			})
		}

		if (!isValidQuantity(quantity) || Number(quantity) <= 0) {
			return res.status(400).json({
				message:
					'Quantity must be greater than 0 and have maximum 3 decimal places.'
			})
		}

		const quantityValue = roundGram(quantity)
		const schoolId = await getSchoolId(req)

		// Atomic update prevents stock from being over-consumed.
		const stock = await Stock.findOneAndUpdate(
			{
				school: schoolId,
				month,
				group,
				item,
				closing: { $gte: quantityValue }
			},
			{
				$inc: {
					used: quantityValue,
					closing: -quantityValue
				}
			},
			{
				new: true,
				runValidators: true
			}
		)

		if (!stock) {
			const existingStock = await Stock.findOne({
				school: schoolId,
				month,
				group,
				item
			})

			if (!existingStock) {
				return res.status(404).json({
					message: `Monthly stock not found for ${item}.`
				})
			}

			return res.status(400).json({
				message: `Insufficient ${item} stock. Available: ${existingStock.closing} g.`
			})
		}

		return res.json({
			message: 'Stock consumed successfully.',
			stock
		})
	} catch (error) {
		return sendError(res, error)
	}
})

// =====================================================
// MONTHLY STOCK REPORT
// GET /report/monthly?month=
// =====================================================

router.get('/report/monthly', auth, async (req, res) => {
	try {
		const { month } = req.query

		if (!isValidMonth(month)) {
			return res.status(400).json({
				message: 'Valid month is required. Use YYYY-MM format.'
			})
		}

		const schoolId = await getSchoolId(req)

		const stock = await Stock.find({
			school: schoolId,
			month
		}).sort({
			group: 1,
			item: 1
		})

		const balvatikaStock = stock.filter(item => item.group === 'balvatika_1_5')

		const class6to8Stock = stock.filter(item => item.group === '6_8')

		const totalItems = ITEMS.map(itemName => {
			const itemStocks = stock.filter(item => item.item === itemName)

			return {
				item: itemName,
				...getSummary(itemStocks),
				unit: 'g'
			}
		})

		return res.json({
			month,

			groups: {
				balvatika_1_5: {
					name: 'Balvatika 1-5',
					summary: getSummary(balvatikaStock),
					items: formatReportItems(balvatikaStock)
				},

				'6_8': {
					name: 'Class 6-8',
					summary: getSummary(class6to8Stock),
					items: formatReportItems(class6to8Stock)
				}
			},

			total: {
				name: 'Total Balvatika + Class 1-5 + Class 6-8',
				summary: getSummary(stock),
				items: totalItems
			}
		})
	} catch (error) {
		return sendError(res, error)
	}
})

module.exports = router
