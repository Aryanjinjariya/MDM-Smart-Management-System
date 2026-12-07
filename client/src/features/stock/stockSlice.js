import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'
import API from '../../services/api'

// =====================================================
// CONSTANTS
// =====================================================

export const STOCK_ITEMS = ['wheat', 'rice', 'dal', 'oil', 'chana']

export const STOCK_GROUPS = ['balvatika_1_5', '6_8']

// =====================================================
// HELPERS
// =====================================================

const getError = (error, fallback) =>
	error.response?.data?.message || error.message || fallback

const getStockArray = data => {
	if (Array.isArray(data)) return data
	if (Array.isArray(data?.stock)) return data.stock
	if (Array.isArray(data?.items)) return data.items
	if (Array.isArray(data?.stocks)) return data.stocks
	return []
}

const getStockRecord = data =>
	data?.stock && !Array.isArray(data.stock) ? data.stock : data?.item || data

const getId = item => String(item?._id || '')

const upsertStock = (list, updated) => {
	if (!updated?._id) return

	const index = list.findIndex(item => getId(item) === getId(updated))

	if (index >= 0) {
		list[index] = updated
	} else {
		list.push(updated)
	}
}

const getNumber = value => {
	const number = Number(value)
	return Number.isFinite(number) ? number : 0
}

const getStockGroup = stock => stock?.group || stock?.stock_group

// =====================================================
// FETCH MONTHLY STOCK
// GET /api/stock/monthly
// =====================================================

export const fetchMonthlyStock = createAsyncThunk(
	'stock/fetchMonthly',
	async ({ month, group } = {}, { rejectWithValue }) => {
		try {
			const { data } = await API.get('/stock/monthly', {
				params: { month, group }
			})

			return getStockArray(data)
		} catch (error) {
			return rejectWithValue(getError(error, 'Unable to load monthly stock'))
		}
	}
)

// =====================================================
// SAVE MONTHLY STOCK
// POST /api/stock/monthly
// =====================================================

export const saveMonthlyStock = createAsyncThunk(
	'stock/saveMonthly',
	async (payload, { rejectWithValue }) => {
		try {
			const { data } = await API.post('/stock/monthly', payload)

			if (data.success === false) {
				return rejectWithValue(data.message || 'Unable to save monthly stock')
			}

			return getStockArray(data)
		} catch (error) {
			return rejectWithValue(getError(error, 'Unable to save monthly stock'))
		}
	}
)

// =====================================================
// FETCH CURRENT STOCK
// GET /api/stock/current
// =====================================================

export const fetchCurrentStock = createAsyncThunk(
	'stock/fetchCurrent',
	async ({ month, group } = {}, { rejectWithValue }) => {
		try {
			const { data } = await API.get('/stock/current', {
				params: { month, group }
			})

			return getStockArray(data)
		} catch (error) {
			return rejectWithValue(getError(error, 'Unable to load current stock'))
		}
	}
)

// =====================================================
// FETCH INDIVIDUAL ITEM STOCK
// GET /api/stock/item/:item
// =====================================================

export const fetchItemStock = createAsyncThunk(
	'stock/fetchItem',
	async ({ item, month, group }, { rejectWithValue }) => {
		try {
			const { data } = await API.get(
				`/stock/item/${encodeURIComponent(item)}`,
				{ params: { month, group } }
			)

			return getStockRecord(data)
		} catch (error) {
			return rejectWithValue(getError(error, 'Unable to load item stock'))
		}
	}
)

// =====================================================
// CONSUME STOCK
// POST /api/stock/consume
// =====================================================

export const consumeStock = createAsyncThunk(
	'stock/consume',
	async (payload, { rejectWithValue }) => {
		try {
			const { data } = await API.post('/stock/consume', payload)

			if (data.success === false) {
				return rejectWithValue(data.message || 'Unable to consume stock')
			}

			const stock = getStockRecord(data)

			if (!stock?._id) {
				return rejectWithValue('Server did not return the updated stock')
			}

			return stock
		} catch (error) {
			return rejectWithValue(getError(error, 'Unable to consume stock'))
		}
	}
)

// =====================================================
// MONTHLY STOCK REPORT
// GET /api/stock/report/monthly
// =====================================================

export const fetchMonthlyStockReport = createAsyncThunk(
	'stock/fetchMonthlyReport',
	async (month, { rejectWithValue }) => {
		try {
			const { data } = await API.get('/stock/report/monthly', {
				params: { month }
			})

			return data
		} catch (error) {
			return rejectWithValue(
				getError(error, 'Unable to load monthly stock report')
			)
		}
	}
)

// =====================================================
// INITIAL STATE
// =====================================================

const initialState = {
	items: [],
	currentStock: [],
	selectedItem: null,
	report: null,

	loading: false,
	saving: false,
	currentLoading: false,
	itemLoading: false,
	consuming: false,
	reportLoading: false,

	error: null,
	success: null
}

// =====================================================
// SLICE
// =====================================================

const stockSlice = createSlice({
	name: 'stock',
	initialState,

	reducers: {
		clearStockError: state => {
			state.error = null
		},

		clearStockSuccess: state => {
			state.success = null
		},

		clearStockReport: state => {
			state.report = null
		},

		clearSelectedItem: state => {
			state.selectedItem = null
		},

		clearStockMessages: state => {
			state.error = null
			state.success = null
		},

		clearStockData: state => {
			state.items = []
			state.currentStock = []
			state.selectedItem = null
			state.report = null
			state.error = null
			state.success = null
		}
	},

	extraReducers: builder => {
		builder

			// FETCH MONTHLY STOCK
			.addCase(fetchMonthlyStock.pending, state => {
				state.loading = true
				state.error = null
			})
			.addCase(fetchMonthlyStock.fulfilled, (state, action) => {
				state.loading = false
				state.items = action.payload
			})
			.addCase(fetchMonthlyStock.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload
			})

			// SAVE MONTHLY STOCK
			.addCase(saveMonthlyStock.pending, state => {
				state.saving = true
				state.error = null
				state.success = null
			})
			.addCase(saveMonthlyStock.fulfilled, (state, action) => {
				state.saving = false

				if (action.payload.length) {
					const groups = [
						...new Set(action.payload.map(getStockGroup).filter(Boolean))
					]

					if (groups.length) {
						groups.forEach(group => {
							state.items = state.items.filter(
								item => getStockGroup(item) !== group
							)
						})

						action.payload.forEach(item => upsertStock(state.items, item))
					} else {
						state.items = action.payload
					}
				}

				state.success = 'Monthly stock saved successfully.'
			})
			.addCase(saveMonthlyStock.rejected, (state, action) => {
				state.saving = false
				state.error = action.payload
			})

			// FETCH CURRENT STOCK
			.addCase(fetchCurrentStock.pending, state => {
				state.currentLoading = true
				state.error = null
			})
			.addCase(fetchCurrentStock.fulfilled, (state, action) => {
				state.currentLoading = false
				state.currentStock = action.payload
			})
			.addCase(fetchCurrentStock.rejected, (state, action) => {
				state.currentLoading = false
				state.error = action.payload
			})

			// FETCH ITEM STOCK
			.addCase(fetchItemStock.pending, state => {
				state.itemLoading = true
				state.error = null
				state.selectedItem = null
			})
			.addCase(fetchItemStock.fulfilled, (state, action) => {
				state.itemLoading = false
				state.selectedItem = action.payload
			})
			.addCase(fetchItemStock.rejected, (state, action) => {
				state.itemLoading = false
				state.error = action.payload
			})

			// CONSUME STOCK
			.addCase(consumeStock.pending, state => {
				state.consuming = true
				state.error = null
				state.success = null
			})
			.addCase(consumeStock.fulfilled, (state, action) => {
				state.consuming = false

				const updated = action.payload

				upsertStock(state.items, updated)
				upsertStock(state.currentStock, updated)

				if (
					state.selectedItem &&
					getId(state.selectedItem) === getId(updated)
				) {
					state.selectedItem = updated
				}

				state.success = 'Stock consumed successfully.'
			})
			.addCase(consumeStock.rejected, (state, action) => {
				state.consuming = false
				state.error = action.payload
			})

			// MONTHLY REPORT
			.addCase(fetchMonthlyStockReport.pending, state => {
				state.reportLoading = true
				state.error = null
			})
			.addCase(fetchMonthlyStockReport.fulfilled, (state, action) => {
				state.reportLoading = false
				state.report = action.payload
			})
			.addCase(fetchMonthlyStockReport.rejected, (state, action) => {
				state.reportLoading = false
				state.error = action.payload
			})
	}
})

// =====================================================
// ACTIONS
// =====================================================

export const {
	clearStockError,
	clearStockSuccess,
	clearStockReport,
	clearSelectedItem,
	clearStockMessages,
	clearStockData
} = stockSlice.actions

// =====================================================
// BASIC SELECTORS
// =====================================================

export const selectStockItems = state => state.stock.items

export const selectStockLoading = state => state.stock.loading

export const selectStockSaving = state => state.stock.saving

export const selectStockError = state => state.stock.error

export const selectStockSuccess = state => state.stock.success

export const selectCurrentStock = state => state.stock.currentStock

export const selectCurrentStockLoading = state => state.stock.currentLoading

export const selectSelectedStockItem = state => state.stock.selectedItem

export const selectStockReport = state => state.stock.report

export const selectStockReportLoading = state => state.stock.reportLoading

export const selectStockConsuming = state => state.stock.consuming

// =====================================================
// GROUP SELECTORS
// =====================================================

export const selectStockByGroup = createSelector(
	[selectStockItems, (_, group) => group],
	(items, group) => items.filter(item => getStockGroup(item) === group)
)

// =====================================================
// ITEM SELECTORS
// =====================================================

export const selectStockByItem = createSelector(
	[selectStockItems, (_, item) => item, (_, __, group) => group],
	(items, item, group) =>
		items.filter(
			stock => stock.item === item && (!group || getStockGroup(stock) === group)
		)
)

// =====================================================
// MONTHLY STOCK SUMMARY
// =====================================================

// All quantities are stored in grams.

export const selectStockSummary = createSelector([selectStockItems], items =>
	items.reduce(
		(summary, stock) => {
			summary.opening += getNumber(stock.opening)
			summary.received += getNumber(stock.received)
			summary.total += getNumber(
				stock.total ?? getNumber(stock.opening) + getNumber(stock.received)
			)
			summary.used += getNumber(stock.used)
			summary.closing += getNumber(
				stock.closing ?? getNumber(stock.total) - getNumber(stock.used)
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
)

// =====================================================
// GROUP-WISE STOCK SUMMARY
// =====================================================

export const selectStockGroupSummary = createSelector(
	[selectStockItems],
	items =>
		STOCK_GROUPS.reduce((result, group) => {
			const groupItems = items.filter(item => getStockGroup(item) === group)

			result[group] = groupItems.reduce(
				(summary, stock) => {
					summary.opening += getNumber(stock.opening)
					summary.received += getNumber(stock.received)
					summary.total += getNumber(
						stock.total ?? getNumber(stock.opening) + getNumber(stock.received)
					)
					summary.used += getNumber(stock.used)
					summary.closing += getNumber(
						stock.closing ?? getNumber(stock.total) - getNumber(stock.used)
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

			return result
		}, {})
)

// =====================================================
// REDUCER
// =====================================================

export default stockSlice.reducer
