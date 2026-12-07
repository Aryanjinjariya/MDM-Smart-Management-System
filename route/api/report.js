const express = require('express')
const router = express.Router()

const auth = require('../../middleware/auth')

const Stock = require('../../models/Stock')
const DailyEntry = require('../../models/DailyEntry')
const User = require('../../models/User')

const ITEMS = ['wheat', 'rice', 'dal', 'oil', 'chana']
const GROUPS = ['balvatika_1_5', '6_8']

const CATEGORY_FIELDS = [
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
// HELPERS
// =====================================================

const getSchool = async userId => {
	const user = await User.findById(userId).select('school')

	if (!user) {
		const error = new Error('User not found')
		error.status = 404
		throw error
	}

	if (!user.school) {
		const error = new Error('School is not assigned to this user')
		error.status = 400
		throw error
	}

	return user.school
}

const getUserId = req => req.user?.id || req.user?._id || req.user?.user?.id

const getSchoolFromRequest = async req => {
	if (req.user?.school) {
		return req.user.school._id || req.user.school
	}

	const userId = getUserId(req)

	if (!userId) {
		const error = new Error('User authentication information is missing')
		error.status = 401
		throw error
	}

	return getSchool(userId)
}

const validateMonth = month =>
	typeof month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)

const getMonthRange = month => {
	const [year, monthNumber] = month.split('-').map(Number)

	return {
		startDate: new Date(Date.UTC(year, monthNumber - 1, 1)),
		endDate: new Date(Date.UTC(year, monthNumber, 1))
	}
}

const isValidDate = value => {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) {
		return false
	}

	const date = new Date(`${value}T00:00:00.000Z`)

	return (
		!Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
	)
}

const roundGram = value =>
	Math.round((Number(value || 0) + Number.EPSILON) * 1000) / 1000

const getErrorStatus = error => error.status || 500

const sendError = (res, error, label = 'Report error') => {
	console.error(label, error)

	return res.status(getErrorStatus(error)).json({
		message: error.message || 'Unable to generate report'
	})
}

// =====================================================
// STUDENT SUMMARY HELPERS
// =====================================================

// Returns category-wise student counts.
// Works for total, present, and beneficiary objects.
const createEmptyCategorySummary = () => ({
	sc_boy: 0,
	sc_girl: 0,
	st_boy: 0,
	st_girl: 0,
	obc_boy: 0,
	obc_girl: 0,
	other_boy: 0,
	other_girl: 0,
	total_boy: 0,
	total_girl: 0,
	total: 0
})

const addCategoryCounts = (summary, categoryData) => {
	if (!categoryData) return summary

	CATEGORY_FIELDS.forEach(field => {
		summary[field] += Number(categoryData[field] || 0)
	})

	return summary
}

const finalizeCategorySummary = summary => {
	summary.total_boy =
		summary.sc_boy + summary.st_boy + summary.obc_boy + summary.other_boy

	summary.total_girl =
		summary.sc_girl + summary.st_girl + summary.obc_girl + summary.other_girl

	summary.total = summary.total_boy + summary.total_girl

	return summary
}

const createEmptyGroupSummary = () => ({
	total: createEmptyCategorySummary(),
	present: createEmptyCategorySummary(),
	beneficiary: createEmptyCategorySummary()
})

const createEmptyStudentSummary = () => ({
	balvatika: createEmptyGroupSummary(),
	class1_5: createEmptyGroupSummary(),
	class6_8: createEmptyGroupSummary(),
	total: createEmptyGroupSummary()
})

const buildStudentSummary = entries => {
	const summary = createEmptyStudentSummary()

	for (const entry of entries) {
		for (const [group, fields] of Object.entries(GROUP_FIELDS)) {
			const groupSummary = summary[group]

			addCategoryCounts(groupSummary.total, entry[fields.total])

			addCategoryCounts(groupSummary.present, entry[fields.present])

			addCategoryCounts(groupSummary.beneficiary, entry[fields.beneficiary])
		}
	}

	// Calculate boy, girl, and overall totals.
	for (const group of Object.keys(GROUP_FIELDS)) {
		const groupSummary = summary[group]

		finalizeCategorySummary(groupSummary.total)
		finalizeCategorySummary(groupSummary.present)
		finalizeCategorySummary(groupSummary.beneficiary)

		// Add each group's values to the overall summary.
		for (const type of ['total', 'present', 'beneficiary']) {
			CATEGORY_FIELDS.forEach(field => {
				summary.total[type][field] += groupSummary[type][field]
			})
		}
	}

	for (const type of ['total', 'present', 'beneficiary']) {
		finalizeCategorySummary(summary.total[type])
	}

	return summary
}

// Keep the old attendance response for frontend compatibility.
const buildAttendanceSummary = studentSummary => ({
	balvatika: studentSummary.balvatika.present.total,
	class1_5: studentSummary.class1_5.present.total,
	class6_8: studentSummary.class6_8.present.total,
	total: studentSummary.total.present.total
})

const buildBeneficiarySummary = studentSummary => ({
	balvatika: studentSummary.balvatika.beneficiary.total,
	class1_5: studentSummary.class1_5.beneficiary.total,
	class6_8: studentSummary.class6_8.beneficiary.total,
	total: studentSummary.total.beneficiary.total
})

// =====================================================
// ITEM CONSUMPTION
// =====================================================

const createItemConsumption = () => {
	const consumption = {}

	for (const item of ITEMS) {
		consumption[item] = {
			balvatika_1_5: 0,
			'6_8': 0,
			total: 0
		}
	}

	return consumption
}

const buildItemConsumption = entries => {
	const consumption = createItemConsumption()

	for (const entry of entries) {
		for (const item of entry.items || []) {
			const itemName = item.item
			const stockGroup = item.stock_group
			const quantity = Number(item.total_gram || 0)

			if (!ITEMS.includes(itemName) || !GROUPS.includes(stockGroup)) {
				continue
			}

			consumption[itemName][stockGroup] += quantity
			consumption[itemName].total += quantity
		}
	}

	for (const item of ITEMS) {
		consumption[item].balvatika_1_5 = roundGram(consumption[item].balvatika_1_5)

		consumption[item]['6_8'] = roundGram(consumption[item]['6_8'])

		consumption[item].total = roundGram(consumption[item].total)
	}

	return consumption
}

// =====================================================
// STOCK HELPERS
// =====================================================

const createEmptyStockSummary = () => ({
	opening: 0,
	received: 0,
	total: 0,
	used: 0,
	closing: 0
})

const getStockSummary = list => {
	const summary = createEmptyStockSummary()

	for (const item of list) {
		summary.opening += Number(item.opening || 0)
		summary.received += Number(item.received || 0)
		summary.total += Number(item.total || 0)
		summary.used += Number(item.used || 0)
		summary.closing += Number(item.closing || 0)
	}

	Object.keys(summary).forEach(key => {
		summary[key] = roundGram(summary[key])
	})

	return summary
}

const formatStockItems = list =>
	list.map(item => ({
		item: item.item,
		opening: Number(item.opening || 0),
		received: Number(item.received || 0),
		total: Number(item.total || 0),
		used: Number(item.used || 0),
		closing: Number(item.closing || 0),
		unit: 'g'
	}))

const buildTotalStockItems = stock => {
	return ITEMS.map(itemName => {
		const records = stock.filter(item => item.item === itemName)

		return {
			item: itemName,
			...getStockSummary(records),
			unit: 'g'
		}
	})
}

// =====================================================
// MONTHLY STOCK REPORT
// GET /stock/monthly?month=YYYY-MM
// =====================================================

router.get('/stock/monthly', auth, async (req, res) => {
	try {
		const school = await getSchoolFromRequest(req)
		const { month } = req.query

		if (!month) {
			return res.status(400).json({
				message: 'Month is required'
			})
		}

		if (!validateMonth(month)) {
			return res.status(400).json({
				message: 'Invalid month format. Use YYYY-MM'
			})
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

		return res.json({
			month,

			groups: {
				balvatika_1_5: {
					name: 'Balvatika + Class 1–5',
					summary: getStockSummary(balvatikaStock),
					items: formatStockItems(balvatikaStock)
				},

				'6_8': {
					name: 'Class 6–8',
					summary: getStockSummary(class6to8Stock),
					items: formatStockItems(class6to8Stock)
				}
			},

			total: {
				name: 'Total Both Groups',
				summary: getStockSummary(stock),
				items: buildTotalStockItems(stock)
			}
		})
	} catch (err) {
		return sendError(res, err, 'Monthly stock report error:')
	}
})

// =====================================================
// DAILY ENTRY MONTHLY REPORT
// GET /daily/monthly/:month
// =====================================================

router.get('/daily/monthly/:month', auth, async (req, res) => {
	try {
		const school = await getSchoolFromRequest(req)
		const { month } = req.params

		if (!validateMonth(month)) {
			return res.status(400).json({
				message: 'Invalid month format. Use YYYY-MM'
			})
		}

		const { startDate, endDate } = getMonthRange(month)

		const entries = await DailyEntry.find({
			school,
			date: {
				$gte: startDate,
				$lt: endDate
			}
		}).sort({
			date: 1
		})

		const studentSummary = buildStudentSummary(entries)
		const attendance = buildAttendanceSummary(studentSummary)
		const beneficiaries = buildBeneficiarySummary(studentSummary)
		const itemConsumption = buildItemConsumption(entries)

		const stock = await Stock.find({
			school,
			month
		}).sort({
			group: 1,
			item: 1
		})

		const balvatikaStock = stock.filter(item => item.group === 'balvatika_1_5')

		const class6to8Stock = stock.filter(item => item.group === '6_8')

		return res.json({
			month,

			summary: {
				total_daily_entries: entries.length,

				// Existing attendance summary.
				attendance,

				// New beneficiary summary.
				beneficiaries,

				// Detailed totals, present, and beneficiary
				// counts for all three student groups.
				students: studentSummary
			},

			daily_entries: entries,

			item_consumption: itemConsumption,

			stock: {
				balvatika_1_5: {
					name: 'Balvatika + Class 1–5',
					stock: formatStockItems(balvatikaStock),
					summary: getStockSummary(balvatikaStock)
				},

				'6_8': {
					name: 'Class 6–8',
					stock: formatStockItems(class6to8Stock),
					summary: getStockSummary(class6to8Stock)
				},

				total: {
					name: 'Total',
					summary: getStockSummary(stock),
					items: buildTotalStockItems(stock)
				}
			}
		})
	} catch (err) {
		return sendError(res, err, 'Daily monthly report error:')
	}
})

// =====================================================
// DAILY ENTRY DATE RANGE REPORT
// GET /daily/range?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD
// =====================================================

router.get('/daily/range', auth, async (req, res) => {
	try {
		const school = await getSchoolFromRequest(req)
		const { fromDate, toDate } = req.query

		if (!fromDate || !toDate) {
			return res.status(400).json({
				message: 'From date and To date are required'
			})
		}

		if (!isValidDate(fromDate) || !isValidDate(toDate)) {
			return res.status(400).json({
				message: 'Invalid date format. Use YYYY-MM-DD'
			})
		}

		if (fromDate > toDate) {
			return res.status(400).json({
				message: 'From date cannot be after To date'
			})
		}

		const startDate = new Date(`${fromDate}T00:00:00.000Z`)

		const endDate = new Date(`${toDate}T00:00:00.000Z`)
		endDate.setUTCDate(endDate.getUTCDate() + 1)

		const entries = await DailyEntry.find({
			school,
			date: {
				$gte: startDate,
				$lt: endDate
			}
		}).sort({
			date: 1
		})

		const studentSummary = buildStudentSummary(entries)
		const attendance = buildAttendanceSummary(studentSummary)
		const beneficiaries = buildBeneficiarySummary(studentSummary)
		const itemConsumption = buildItemConsumption(entries)

		return res.json({
			fromDate,
			toDate,

			summary: {
				total_daily_entries: entries.length,
				attendance,
				beneficiaries,
				students: studentSummary
			},

			item_consumption: itemConsumption,

			daily_entries: entries
		})
	} catch (err) {
		return sendError(res, err, 'Daily date range report error:')
	}
})

module.exports = router
