const express = require('express')
const router = express.Router()

const auth = require('../../middleware/auth')
const DailyEntry = require('../../models/DailyEntry')
const Stock = require('../../models/Stock')
const FoodRate = require('../../models/Foodrate')
const User = require('../../models/User')
const MonthlyEnrollment = require('../../models/MonthlyEnrollment')

const ENTRY_GROUPS = ['balvatika', 'class1_5', 'class6_8']
const ITEMS = ['wheat', 'rice', 'dal', 'oil', 'chana']

const CATEGORY_KEYS = [
	'sc_boy',
	'sc_girl',
	'st_boy',
	'st_girl',
	'obc_boy',
	'obc_girl',
	'other_boy',
	'other_girl'
]

const GROUP_FIELDS = {
	balvatika: {
		total: 'balvatika_total',
		present: 'balvatika_present',
		beneficiary: 'balvatika_beneficiary'
	},
	class1_5: {
		total: 'class1_5_total',
		present: 'class1_5_present',
		beneficiary: 'class1_5_beneficiary'
	},
	class6_8: {
		total: 'class6_8_total',
		present: 'class6_8_present',
		beneficiary: 'class6_8_beneficiary'
	}
}

// =====================================================
// HELPER FUNCTIONS
// =====================================================

const getSchool = async userId => {
	const user = await User.findById(userId).select('school')

	if (!user) throw new Error('User not found')
	if (!user.school) throw new Error('School is not assigned to this user')

	return user.school
}

const getStockGroup = entryGroup => {
	if (entryGroup === 'balvatika' || entryGroup === 'class1_5') {
		return 'balvatika_1_5'
	}

	if (entryGroup === 'class6_8') {
		return '6_8'
	}

	throw new Error(`Invalid entry group: ${entryGroup}`)
}

const parseDateOnly = value => {
	if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
		throw new Error('Invalid date format. Use YYYY-MM-DD')
	}

	const date = new Date(`${value}T00:00:00.000Z`)

	if (
		Number.isNaN(date.getTime()) ||
		date.toISOString().slice(0, 10) !== value
	) {
		throw new Error('Invalid calendar date')
	}

	return date
}

const getMonth = date => {
	const value = new Date(date)

	return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(
		2,
		'0'
	)}`
}

const getMonthRange = month => {
	if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
		throw new Error('Invalid month format. Use YYYY-MM')
	}

	const [year, monthNumber] = month.split('-').map(Number)

	return {
		startDate: new Date(Date.UTC(year, monthNumber - 1, 1)),
		endDate: new Date(Date.UTC(year, monthNumber, 1))
	}
}

// Round floating-point values to 3 decimal places
const roundGram = value => {
	return Math.round((Number(value) + Number.EPSILON) * 1000) / 1000
}

// =====================================================
// CATEGORY CALCULATION
// =====================================================

const calculateCategory = category => {
	const data = category || {}
	const result = {}

	CATEGORY_KEYS.forEach(key => {
		const value = Number(data[key] ?? 0)

		if (!Number.isInteger(value) || value < 0) {
			throw new Error('Student counts must be non-negative whole numbers')
		}

		result[key] = value
	})

	result.total_boy =
		result.sc_boy + result.st_boy + result.obc_boy + result.other_boy

	result.total_girl =
		result.sc_girl + result.st_girl + result.obc_girl + result.other_girl

	result.total = result.total_boy + result.total_girl

	return result
}

// =====================================================
// VALIDATE TOTAL, PRESENT AND BENEFICIARY
// =====================================================

const validateAttendance = (body, enrollment) => {
	if (!enrollment) {
		throw new Error(
			'Monthly registered students are not configured. Please save monthly enrollment first.'
		)
	}

	for (const [entryGroup, fields] of Object.entries(GROUP_FIELDS)) {
		const label = {
			balvatika: 'Balvatika',
			class1_5: 'Class 1-5',
			class6_8: 'Class 6-8'
		}[entryGroup]

		const total = calculateCategory(enrollment[fields.total])
		const present = calculateCategory(body[fields.present])
		const beneficiary = calculateCategory(body[fields.beneficiary])

		for (const key of CATEGORY_KEYS) {
			if (present[key] > total[key]) {
				throw new Error(
					`${label}: ${key} present count cannot exceed monthly registered students`
				)
			}

			if (beneficiary[key] > present[key]) {
				throw new Error(
					`${label}: ${key} beneficiary count cannot exceed present count`
				)
			}
		}
	}
}

// Get beneficiary students for a selected group
const getBeneficiaryStudents = (body, entryGroup) => {
	const fields = GROUP_FIELDS[entryGroup]

	if (!fields) {
		throw new Error(`Invalid entry group: ${entryGroup}`)
	}

	return calculateCategory(body[fields.beneficiary]).total
}

// =====================================================
// VALIDATE SELECTED FOOD ITEMS
// =====================================================

const validateItems = items => {
	if (!Array.isArray(items) || items.length === 0) {
		throw new Error('At least one food item is required')
	}

	const seen = new Set()

	for (const selected of items) {
		if (!selected || !ENTRY_GROUPS.includes(selected.entry_group)) {
			throw new Error(
				`Invalid entry group: ${selected?.entry_group || 'unknown'}`
			)
		}

		if (!ITEMS.includes(selected.item)) {
			throw new Error(`Invalid food item: ${selected?.item || 'unknown'}`)
		}

		const key = `${selected.entry_group}_${selected.item}`

		if (seen.has(key)) {
			throw new Error('Duplicate food items are not allowed for the same group')
		}

		seen.add(key)
	}
}

// =====================================================
// VALIDATE FOOD RATE
// Maximum 3 decimal places
// =====================================================

const validateFoodRate = foodRate => {
	const rate = Number(foodRate?.gram_per_student)

	if (
		!Number.isFinite(rate) ||
		rate <= 0 ||
		Math.abs(rate * 1000 - Math.round(rate * 1000)) > 0.000001
	) {
		throw new Error(
			'Invalid food rate. Use a positive value with maximum 3 decimal places.'
		)
	}

	return rate
}

// =====================================================
// VALIDATE AVAILABLE STOCK
// =====================================================

const validateStock = (stock, item, required = 0) => {
	const total = Number(stock?.total)
	const used = Number(stock?.used)
	const closing = Number(stock?.closing)

	if (
		!Number.isFinite(total) ||
		!Number.isFinite(used) ||
		!Number.isFinite(closing) ||
		total < 0 ||
		used < 0 ||
		closing < 0
	) {
		throw new Error(`Invalid stock values for ${item}`)
	}

	if (Math.abs(closing - (total - used)) > 0.001) {
		throw new Error(`Stock balance is inconsistent for ${item}`)
	}

	if (closing + 0.000001 < required) {
		throw new Error(
			`Insufficient ${item} stock. Available: ${closing.toFixed(
				3
			)}g, Required: ${required.toFixed(3)}g`
		)
	}
}

// =====================================================
// RESTORE PREVIOUS STOCK CONSUMPTION
// Used when updating or deleting an entry
// =====================================================

const restoreStock = async ({
	school,
	month,
	stockGroup,
	item,
	totalGram,
	session
}) => {
	const stock = await Stock.findOne({
		school,
		month,
		group: stockGroup,
		item
	}).session(session)

	if (!stock) {
		throw new Error(
			`Stock record not found for ${month} - ${stockGroup} - ${item}`
		)
	}

	const consumption = Number(totalGram)
	const used = Number(stock.used)
	const total = Number(stock.total)

	if (
		!Number.isFinite(consumption) ||
		consumption < 0 ||
		!Number.isFinite(used) ||
		used + 0.001 < consumption ||
		!Number.isFinite(total) ||
		total < 0
	) {
		throw new Error(
			`Cannot restore ${item} stock: previous consumption and stock balance do not match`
		)
	}

	stock.used = roundGram(Math.max(0, used - consumption))
	stock.closing = roundGram(total - stock.used)

	if (stock.closing < 0) {
		throw new Error(`Invalid restored stock balance for ${item}`)
	}

	await stock.save({ session })
}

// =====================================================
// APPLY FOOD CONSUMPTION
// Deduction is based on BENEFICIARY students
// =====================================================

const applyConsumption = async ({
	school,
	month,
	entryGroup,
	item,
	beneficiaries,
	session
}) => {
	const stockGroup = getStockGroup(entryGroup)

	const foodRate = await FoodRate.findOne({
		school,
		group: stockGroup,
		item
	}).session(session)

	if (!foodRate) {
		throw new Error(`Food rate not configured for ${stockGroup} - ${item}`)
	}

	const gramPerStudent = validateFoodRate(foodRate)

	const totalGram = roundGram(beneficiaries * gramPerStudent)

	if (!Number.isFinite(totalGram) || totalGram <= 0) {
		throw new Error(`Invalid consumption quantity for ${item}`)
	}

	const stock = await Stock.findOne({
		school,
		month,
		group: stockGroup,
		item
	}).session(session)

	if (!stock) {
		throw new Error(`Stock not found for ${month} - ${stockGroup} - ${item}`)
	}

	validateStock(stock, item, totalGram)

	stock.used = roundGram(Number(stock.used) + totalGram)
	stock.closing = roundGram(Number(stock.total) - stock.used)

	await stock.save({ session })

	return {
		entry_group: entryGroup,
		stock_group: stockGroup,
		item,
		beneficiaries,
		gram_per_student: gramPerStudent,
		total_gram: totalGram
	}
}

// =====================================================
// BUILD DAILY ENTRY CATEGORY DATA
// =====================================================

const buildCategoryData = (body, enrollment) => {
	const data = {}

	for (const fields of Object.values(GROUP_FIELDS)) {
		// Registered students come from monthly enrollment.
		// Daily present and beneficiary counts come from the daily form.
		data[fields.total] = calculateCategory(enrollment[fields.total])
		data[fields.present] = calculateCategory(body[fields.present])
		data[fields.beneficiary] = calculateCategory(body[fields.beneficiary])
	}

	return data
}

// =====================================================
// START MONGODB SESSION
// =====================================================

const startSession = async () => DailyEntry.startSession()

// =====================================================
// CREATE DAILY ENTRY
// POST /api/daily
// =====================================================

router.post('/', auth, async (req, res) => {
	let session

	try {
		session = await startSession()
		session.startTransaction()

		const school = await getSchool(req.user.id)

		const { date, items } = req.body
		const entryDate = parseDateOnly(date)
		const month = getMonth(entryDate)

		const enrollment = await MonthlyEnrollment.findOne({
			school,
			month
		}).session(session)

		validateAttendance(req.body, enrollment)
		validateItems(items)
		const existing = await DailyEntry.findOne({
			school,
			date: entryDate
		}).session(session)

		if (existing) {
			throw new Error('Daily entry already exists for this date')
		}

		const processedItems = []

		for (const selected of items) {
			const beneficiaries = getBeneficiaryStudents(
				req.body,
				selected.entry_group
			)

			if (beneficiaries <= 0) {
				throw new Error(`No beneficiary students for ${selected.entry_group}`)
			}

			const result = await applyConsumption({
				school,
				month,
				entryGroup: selected.entry_group,
				item: selected.item,
				beneficiaries,
				session
			})

			processedItems.push(result)
		}

		const dailyEntry = new DailyEntry({
			school,
			date: entryDate,
			...buildCategoryData(req.body, enrollment),
			items: processedItems
		})

		await dailyEntry.save({ session })

		await session.commitTransaction()

		return res.status(201).json({
			message: 'Daily entry created successfully',
			dailyEntry
		})
	} catch (err) {
		if (session?.inTransaction()) {
			await session.abortTransaction()
		}

		console.error('Create daily entry error:', err)

		return res.status(400).json({
			message: err.message || 'Unable to create daily entry'
		})
	} finally {
		if (session) await session.endSession()
	}
})

// =====================================================
// GET ALL DAILY ENTRIES
// GET /api/daily?month=YYYY-MM
// GET /api/daily?date=YYYY-MM-DD
// =====================================================

router.get('/', auth, async (req, res) => {
	try {
		const school = await getSchool(req.user.id)
		const { month, date } = req.query

		const filter = { school }

		if (month) {
			const { startDate, endDate } = getMonthRange(month)

			filter.date = {
				$gte: startDate,
				$lt: endDate
			}
		}

		if (date) {
			filter.date = parseDateOnly(date)
		}

		const entries = await DailyEntry.find(filter).sort({ date: -1 })

		return res.json({
			count: entries.length,
			entries
		})
	} catch (err) {
		console.error('Fetch daily entries error:', err)

		return res.status(400).json({
			message: err.message || 'Unable to fetch daily entries'
		})
	}
})

// =====================================================
// MONTHLY REPORT
// GET /api/daily/report/monthly/:month
// =====================================================

router.get('/report/monthly/:month', auth, async (req, res) => {
	try {
		const school = await getSchool(req.user.id)
		const month = req.params.month

		const { startDate, endDate } = getMonthRange(month)

		const entries = await DailyEntry.find({
			school,
			date: {
				$gte: startDate,
				$lt: endDate
			}
		}).sort({ date: 1 })

		const attendance = {
			balvatika: 0,
			class1_5: 0,
			class6_8: 0,
			total: 0
		}

		const beneficiaries = {
			balvatika: 0,
			class1_5: 0,
			class6_8: 0,
			total: 0
		}

		for (const entry of entries) {
			attendance.balvatika += Number(entry.balvatika_present?.total || 0)
			attendance.class1_5 += Number(entry.class1_5_present?.total || 0)
			attendance.class6_8 += Number(entry.class6_8_present?.total || 0)

			beneficiaries.balvatika += Number(entry.balvatika_beneficiary?.total || 0)
			beneficiaries.class1_5 += Number(entry.class1_5_beneficiary?.total || 0)
			beneficiaries.class6_8 += Number(entry.class6_8_beneficiary?.total || 0)
		}

		attendance.total =
			attendance.balvatika + attendance.class1_5 + attendance.class6_8

		beneficiaries.total =
			beneficiaries.balvatika + beneficiaries.class1_5 + beneficiaries.class6_8

		const itemConsumption = {}

		ITEMS.forEach(item => {
			itemConsumption[item] = {
				balvatika_1_5: 0,
				'6_8': 0,
				total: 0
			}
		})

		for (const entry of entries) {
			for (const selected of entry.items || []) {
				if (!itemConsumption[selected.item]) continue

				const quantity = Number(selected.total_gram || 0)
				const group = selected.stock_group

				itemConsumption[selected.item][group] = roundGram(
					itemConsumption[selected.item][group] + quantity
				)

				itemConsumption[selected.item].total = roundGram(
					itemConsumption[selected.item].total + quantity
				)
			}
		}

		const stock = await Stock.find({
			school,
			month
		}).sort({
			group: 1,
			item: 1
		})

		const balvatikaStock = stock.filter(item => item.group === 'balvatika_1_5')

		const class6to8Stock = stock.filter(item => item.group === '6_8')

		const totalStock = {
			opening: 0,
			received: 0,
			total: 0,
			used: 0,
			closing: 0
		}

		for (const item of stock) {
			totalStock.opening += Number(item.opening || 0)
			totalStock.received += Number(item.received || 0)
			totalStock.total += Number(item.total || 0)
			totalStock.used += Number(item.used || 0)
			totalStock.closing += Number(item.closing || 0)
		}

		Object.keys(totalStock).forEach(key => {
			totalStock[key] = roundGram(totalStock[key])
		})

		return res.json({
			month,

			summary: {
				total_daily_entries: entries.length,
				attendance,
				beneficiaries
			},

			daily_entries: entries,
			item_consumption: itemConsumption,

			stock: {
				balvatika_1_5: {
					name: 'Balvatika 1-5',
					stock: balvatikaStock
				},

				'6_8': {
					name: 'Class 6-8',
					stock: class6to8Stock
				},

				total: {
					name: 'Total',
					summary: totalStock
				}
			}
		})
	} catch (err) {
		console.error('Monthly daily report error:', err)

		return res.status(400).json({
			message: err.message || 'Unable to generate monthly report'
		})
	}
})

// =====================================================
// GET MONTHLY ENROLLMENT
// GET /api/daily/enrollment?month=YYYY-MM
// =====================================================

router.get('/enrollment', auth, async (req, res) => {
	try {
		const school = await getSchool(req.user.id)
		const { month } = req.query

		if (!month) {
			throw new Error('Month is required. Use YYYY-MM')
		}

		getMonthRange(month)

		const enrollment = await MonthlyEnrollment.findOne({
			school,
			month
		})

		return res.json({
			enrollment
		})
	} catch (err) {
		return res.status(400).json({
			message: err.message || 'Unable to fetch monthly enrollment'
		})
	}
})

// =====================================================
// SAVE / UPDATE MONTHLY ENROLLMENT
// PUT /api/daily/enrollment
// =====================================================

router.put('/enrollment', auth, async (req, res) => {
	let session

	try {
		session = await MonthlyEnrollment.startSession()
		session.startTransaction()

		const school = await getSchool(req.user.id)
		const { month } = req.body

		if (!month) {
			throw new Error('Month is required. Use YYYY-MM')
		}

		const { startDate, endDate } = getMonthRange(month)

		// Prepare registered student counts
		const enrollmentData = {}

		for (const group of ENTRY_GROUPS) {
			const field = GROUP_FIELDS[group].total
			enrollmentData[field] = calculateCategory(req.body[field])
		}

		// Check whether monthly registration already exists
		const existing = await MonthlyEnrollment.findOne({
			school,
			month
		}).session(session)

		// Check existing daily entries before changing registration
		const dailyEntries = await DailyEntry.find({
			school,
			date: {
				$gte: startDate,
				$lt: endDate
			}
		}).session(session)

		// New registration must not invalidate existing attendance
		for (const entry of dailyEntries) {
			for (const group of ENTRY_GROUPS) {
				const fields = GROUP_FIELDS[group]
				const registered = enrollmentData[fields.total]
				const present = calculateCategory(entry[fields.present])
				const beneficiary = calculateCategory(entry[fields.beneficiary])

				for (const key of CATEGORY_KEYS) {
					if (present[key] > registered[key]) {
						throw new Error(
							`${group}: New registered ${key} count cannot be less than an existing daily present count.`
						)
					}

					if (beneficiary[key] > present[key]) {
						throw new Error(`${group}: Existing beneficiary count is invalid.`)
					}
				}
			}
		}

		let enrollment

		if (existing) {
			// EDIT existing monthly registration
			Object.entries(enrollmentData).forEach(([field, value]) => {
				existing[field] = value
			})

			enrollment = await existing.save({ session })
		} else {
			// CREATE registration only once for this month
			enrollment = new MonthlyEnrollment({
				school,
				month,
				...enrollmentData
			})

			await enrollment.save({ session })
		}

		// Update registered student snapshots in existing daily entries.
		// Present and beneficiary counts remain unchanged.
		if (dailyEntries.length > 0) {
			await DailyEntry.updateMany(
				{
					school,
					date: {
						$gte: startDate,
						$lt: endDate
					}
				},
				{
					$set: {
						balvatika_total: enrollmentData.balvatika_total,
						class1_5_total: enrollmentData.class1_5_total,
						class6_8_total: enrollmentData.class6_8_total
					}
				},
				{ session }
			)
		}

		await session.commitTransaction()

		return res.json({
			message: existing
				? 'Monthly registration updated successfully'
				: 'Monthly registration saved successfully',
			isExisting: Boolean(existing),
			enrollment
		})
	} catch (err) {
		if (session?.inTransaction()) {
			await session.abortTransaction()
		}

		console.error('Monthly enrollment save error:', err)

		return res.status(400).json({
			message: err.message || 'Unable to save monthly registration'
		})
	} finally {
		if (session) await session.endSession()
	}
})

// =====================================================
// GET SINGLE DAILY ENTRY BY DATE
// GET /api/daily/:date
// =====================================================

router.get('/:date', auth, async (req, res) => {
	try {
		const school = await getSchool(req.user.id)
		const entryDate = parseDateOnly(req.params.date)

		const entry = await DailyEntry.findOne({
			school,
			date: entryDate
		})

		if (!entry) {
			return res.status(404).json({
				message: 'Daily entry not found'
			})
		}

		return res.json(entry)
	} catch (err) {
		console.error('Fetch daily entry error:', err)

		return res.status(400).json({
			message: err.message || 'Unable to fetch daily entry'
		})
	}
})

// =====================================================
// UPDATE DAILY ENTRY
// PUT /api/daily/:id
// =====================================================

router.put('/:id', auth, async (req, res) => {
	let session

	try {
		session = await startSession()
		session.startTransaction()

		const school = await getSchool(req.user.id)

		const existingEntry = await DailyEntry.findOne({
			_id: req.params.id,
			school
		}).session(session)

		if (!existingEntry) {
			throw new Error('Daily entry not found')
		}

		const { date, items } = req.body
		const newDate = parseDateOnly(date)
		const newMonth = getMonth(newDate)

		const enrollment = await MonthlyEnrollment.findOne({
			school,
			month: newMonth
		}).session(session)

		validateAttendance(req.body, enrollment)
		validateItems(items)

		const duplicate = await DailyEntry.findOne({
			school,
			date: newDate,
			_id: { $ne: existingEntry._id }
		}).session(session)

		if (duplicate) {
			throw new Error('Another daily entry already exists for this date')
		}

		// Restore previous consumption first
		const oldMonth = getMonth(existingEntry.date)

		for (const oldItem of existingEntry.items || []) {
			await restoreStock({
				school,
				month: oldMonth,
				stockGroup: oldItem.stock_group,
				item: oldItem.item,
				totalGram: oldItem.total_gram,
				session
			})
		}

		// Deduct stock again using the new beneficiary counts
		const processedItems = []

		for (const selected of items) {
			const beneficiaries = getBeneficiaryStudents(
				req.body,
				selected.entry_group
			)

			if (beneficiaries <= 0) {
				throw new Error(`No beneficiary students for ${selected.entry_group}`)
			}

			const result = await applyConsumption({
				school,
				month: newMonth,
				entryGroup: selected.entry_group,
				item: selected.item,
				beneficiaries,
				session
			})

			processedItems.push(result)
		}

		existingEntry.date = newDate

		const categoryData = buildCategoryData(req.body, enrollment)

		Object.entries(categoryData).forEach(([field, value]) => {
			existingEntry[field] = value
		})

		existingEntry.items = processedItems

		await existingEntry.save({ session })

		await session.commitTransaction()

		return res.json({
			message: 'Daily entry updated successfully',
			dailyEntry: existingEntry
		})
	} catch (err) {
		if (session?.inTransaction()) {
			await session.abortTransaction()
		}

		console.error('Update daily entry error:', err)

		return res.status(400).json({
			message: err.message || 'Unable to update daily entry'
		})
	} finally {
		if (session) await session.endSession()
	}
})

// =====================================================
// DELETE DAILY ENTRY
// DELETE /api/daily/:id
// =====================================================

router.delete('/:id', auth, async (req, res) => {
	let session

	try {
		session = await startSession()
		session.startTransaction()

		const school = await getSchool(req.user.id)

		const entry = await DailyEntry.findOne({
			_id: req.params.id,
			school
		}).session(session)

		if (!entry) {
			throw new Error('Daily entry not found')
		}

		const month = getMonth(entry.date)

		// Restore stock before deleting the entry
		for (const selected of entry.items || []) {
			await restoreStock({
				school,
				month,
				stockGroup: selected.stock_group,
				item: selected.item,
				totalGram: selected.total_gram,
				session
			})
		}

		await DailyEntry.deleteOne({
			_id: entry._id,
			school
		}).session(session)

		await session.commitTransaction()

		return res.json({
			message: 'Daily entry deleted successfully'
		})
	} catch (err) {
		if (session?.inTransaction()) {
			await session.abortTransaction()
		}

		console.error('Delete daily entry error:', err)

		return res.status(400).json({
			message: err.message || 'Unable to delete daily entry'
		})
	} finally {
		if (session) await session.endSession()
	}
})

module.exports = router
