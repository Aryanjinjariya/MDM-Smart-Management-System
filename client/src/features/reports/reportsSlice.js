import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'
import API from '../../services/api'

// =====================================================
// HELPERS
// =====================================================

const getError = (error, fallback) =>
	error.response?.data?.message || error.message || fallback

const getNumber = value => {
	const number = Number(value)
	return Number.isFinite(number) ? number : 0
}

const getCategoryTotal = value => {
	if (!value) return 0

	if (value.total !== undefined && value.total !== null) {
		return getNumber(value.total)
	}

	return [
		'sc_boy',
		'sc_girl',
		'st_boy',
		'st_girl',
		'obc_boy',
		'obc_girl',
		'other_boy',
		'other_girl'
	].reduce((sum, key) => sum + getNumber(value[key]), 0)
}

const getGroupSummary = (entry, group) => ({
	total: getCategoryTotal(entry?.[`${group}_total`]),
	present: getCategoryTotal(entry?.[`${group}_present`]),
	beneficiary: getCategoryTotal(entry?.[`${group}_beneficiary`])
})

const getEntriesFromReport = report => {
	if (Array.isArray(report?.entries)) return report.entries
	if (Array.isArray(report?.dailyEntries)) return report.dailyEntries
	if (Array.isArray(report?.data?.entries)) return report.data.entries
	return []
}

// =====================================================
// STOCK REPORT - MONTHLY
// GET /api/reports/stock/monthly?month=YYYY-MM
// =====================================================

export const fetchStockReport = createAsyncThunk(
	'reports/fetchStockReport',
	async (month, { rejectWithValue }) => {
		try {
			if (!month) {
				return rejectWithValue('Please select a month')
			}

			const { data } = await API.get('/report/stock/monthly', {
				params: { month }
			})

			return data
		} catch (error) {
			return rejectWithValue(getError(error, 'Unable to load stock report'))
		}
	}
)

// =====================================================
// DAILY REPORT - MONTHLY
// GET /api/reports/daily/monthly/:month
// =====================================================

export const fetchDailyReport = createAsyncThunk(
	'reports/fetchDailyReport',
	async (month, { rejectWithValue }) => {
		try {
			if (!month) {
				return rejectWithValue('Please select a month')
			}

			const { data } = await API.get(
				`/report/daily/monthly/${encodeURIComponent(month)}`
			)

			return data
		} catch (error) {
			return rejectWithValue(
				getError(error, 'Unable to load monthly daily entry report')
			)
		}
	}
)

// =====================================================
// DAILY REPORT - CUSTOM DATE RANGE
// GET /api/reports/daily/range
// =====================================================

export const fetchDailyRangeReport = createAsyncThunk(
	'reports/fetchDailyRangeReport',
	async ({ fromDate, toDate }, { rejectWithValue }) => {
		try {
			if (!fromDate || !toDate) {
				return rejectWithValue('Please select both dates')
			}

			if (fromDate > toDate) {
				return rejectWithValue('From date cannot be after the To date')
			}

			const { data } = await API.get('/report/daily/range', {
				params: { fromDate, toDate }
			})

			return data
		} catch (error) {
			return rejectWithValue(
				getError(error, 'Unable to load date range report')
			)
		}
	}
)

// =====================================================
// INITIAL STATE
// =====================================================

const initialState = {
	stock: null,
	daily: null,
	dailyRange: null,

	stockLoading: false,
	dailyLoading: false,
	dailyRangeLoading: false,

	error: null
}

// =====================================================
// SLICE
// =====================================================

const reportsSlice = createSlice({
	name: 'reports',
	initialState,

	reducers: {
		clearReportError: state => {
			state.error = null
		},

		clearStockReport: state => {
			state.stock = null
		},

		clearDailyReport: state => {
			state.daily = null
		},

		clearDailyRangeReport: state => {
			state.dailyRange = null
		},

		clearReports: state => {
			state.stock = null
			state.daily = null
			state.dailyRange = null
			state.error = null
		}
	},

	extraReducers: builder => {
		builder

			// STOCK REPORT
			.addCase(fetchStockReport.pending, state => {
				state.stockLoading = true
				state.error = null
			})
			.addCase(fetchStockReport.fulfilled, (state, action) => {
				state.stockLoading = false
				state.stock = action.payload
			})
			.addCase(fetchStockReport.rejected, (state, action) => {
				state.stockLoading = false
				state.error = action.payload
			})

			// MONTHLY DAILY REPORT
			.addCase(fetchDailyReport.pending, state => {
				state.dailyLoading = true
				state.error = null
			})
			.addCase(fetchDailyReport.fulfilled, (state, action) => {
				state.dailyLoading = false
				state.daily = action.payload
			})
			.addCase(fetchDailyReport.rejected, (state, action) => {
				state.dailyLoading = false
				state.error = action.payload
			})

			// DATE RANGE DAILY REPORT
			.addCase(fetchDailyRangeReport.pending, state => {
				state.dailyRangeLoading = true
				state.error = null
			})
			.addCase(fetchDailyRangeReport.fulfilled, (state, action) => {
				state.dailyRangeLoading = false
				state.dailyRange = action.payload
			})
			.addCase(fetchDailyRangeReport.rejected, (state, action) => {
				state.dailyRangeLoading = false
				state.error = action.payload
			})
	}
})

// =====================================================
// ACTIONS
// =====================================================

export const {
	clearReportError,
	clearStockReport,
	clearDailyReport,
	clearDailyRangeReport,
	clearReports
} = reportsSlice.actions

// =====================================================
// BASIC SELECTORS
// =====================================================

export const selectStockReport = state => state.reports.stock

export const selectDailyReport = state => state.reports.daily

export const selectDailyRangeReport = state => state.reports.dailyRange

export const selectStockReportLoading = state => state.reports.stockLoading

export const selectDailyReportLoading = state => state.reports.dailyLoading

export const selectDailyRangeReportLoading = state =>
	state.reports.dailyRangeLoading

export const selectReportsError = state => state.reports.error

// =====================================================
// BENEFICIARY SUMMARY
// =====================================================

// Monthly report summary.
// These figures are cumulative daily counts, not unique students.

const createEmptyStudentSummary = () => ({
	balvatika: { total: 0, present: 0, beneficiary: 0 },
	class1_5: { total: 0, present: 0, beneficiary: 0 },
	class6_8: { total: 0, present: 0, beneficiary: 0 },
	total: { total: 0, present: 0, beneficiary: 0 }
})

const calculateStudentSummary = report => {
	const entries = getEntriesFromReport(report)
	const summary = createEmptyStudentSummary()

	entries.forEach(entry => {
		const groups = {
			balvatika: getGroupSummary(entry, 'balvatika'),
			class1_5: getGroupSummary(entry, 'class1_5'),
			class6_8: getGroupSummary(entry, 'class6_8')
		}

		Object.entries(groups).forEach(([group, values]) => {
			summary[group].total += values.total
			summary[group].present += values.present
			summary[group].beneficiary += values.beneficiary

			summary.total.total += values.total
			summary.total.present += values.present
			summary.total.beneficiary += values.beneficiary
		})
	})

	return summary
}

export const selectMonthlyStudentSummary = createSelector(
	[selectDailyReport],
	report => calculateStudentSummary(report)
)

export const selectDateRangeStudentSummary = createSelector(
	[selectDailyRangeReport],
	report => calculateStudentSummary(report)
)

// =====================================================
// BENEFICIARY-ONLY SUMMARY
// =====================================================

export const selectMonthlyBeneficiarySummary = createSelector(
	[selectMonthlyStudentSummary],
	summary => ({
		balvatika: summary.balvatika.beneficiary,
		class1_5: summary.class1_5.beneficiary,
		class6_8: summary.class6_8.beneficiary,
		total: summary.total.beneficiary
	})
)

export const selectDateRangeBeneficiarySummary = createSelector(
	[selectDateRangeStudentSummary],
	summary => ({
		balvatika: summary.balvatika.beneficiary,
		class1_5: summary.class1_5.beneficiary,
		class6_8: summary.class6_8.beneficiary,
		total: summary.total.beneficiary
	})
)

// =====================================================
// STOCK SUMMARY
// =====================================================

const calculateStockSummary = report => {
	const stocks = Array.isArray(report?.items)
		? report.items
		: Array.isArray(report?.stock)
			? report.stock
			: Array.isArray(report?.stocks)
				? report.stocks
				: []

	return stocks.reduce(
		(summary, item) => {
			summary.opening += getNumber(item.opening)
			summary.received += getNumber(item.received)
			summary.total += getNumber(
				item.total ?? getNumber(item.opening) + getNumber(item.received)
			)
			summary.used += getNumber(item.used)
			summary.closing += getNumber(
				item.closing ?? getNumber(item.total) - getNumber(item.used)
			)

			return summary
		},
		{
			opening: 0,
			received: 0,
			total: 0,
			used: 0,
			closing: 0
		}
	)
}

export const selectMonthlyStockSummary = createSelector(
	[selectStockReport],
	report => calculateStockSummary(report)
)

// =====================================================
// GROUP-WISE STOCK SUMMARY
// =====================================================

export const selectMonthlyStockGroupSummary = createSelector(
	[selectStockReport],
	report => {
		const stocks = Array.isArray(report?.items)
			? report.items
			: Array.isArray(report?.stock)
				? report.stock
				: Array.isArray(report?.stocks)
					? report.stocks
					: []

		const summary = {
			balvatika_1_5: {
				opening: 0,
				received: 0,
				total: 0,
				used: 0,
				closing: 0
			},
			'6_8': {
				opening: 0,
				received: 0,
				total: 0,
				used: 0,
				closing: 0
			}
		}

		stocks.forEach(item => {
			const group = item.group || item.stock_group

			if (!summary[group]) return

			const target = summary[group]

			target.opening += getNumber(item.opening)
			target.received += getNumber(item.received)
			target.total += getNumber(
				item.total ?? getNumber(item.opening) + getNumber(item.received)
			)
			target.used += getNumber(item.used)
			target.closing += getNumber(
				item.closing ?? getNumber(item.total) - getNumber(item.used)
			)
		})

		return summary
	}
)

// =====================================================
// REDUCER
// =====================================================

export default reportsSlice.reducer
