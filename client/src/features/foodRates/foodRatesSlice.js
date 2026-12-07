import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'
import API from '../../services/api'

// =========================================================
// CONSTANTS
// =========================================================

export const FOOD_ITEMS = ['wheat', 'rice', 'dal', 'oil', 'chana']

export const FOOD_GROUPS = ['balvatika_1_5', '6_8']

// =========================================================
// HELPERS
// =========================================================

const getErrorMessage = (error, fallback) =>
	error.response?.data?.message || error.message || fallback

const getRatesFromResponse = data =>
	Array.isArray(data?.items)
		? data.items
		: Array.isArray(data?.rates)
			? data.rates
			: []

const getRateFromResponse = data => data?.foodRate || data?.rate || data

const isValidRate = rate =>
	rate &&
	typeof rate === 'object' &&
	typeof rate.group === 'string' &&
	typeof rate.item === 'string'

const upsertRate = (items, rate) => {
	if (!isValidRate(rate)) return

	const index = items.findIndex(
		existing => existing.group === rate.group && existing.item === rate.item
	)

	if (index >= 0) {
		items[index] = rate
	} else {
		items.push(rate)
	}
}

const upsertRates = (items, rates) => {
	rates.forEach(rate => upsertRate(items, rate))
}

// =========================================================
// GET ALL FOOD RATES
// GET /api/foodrate
// =========================================================

export const fetchFoodRates = createAsyncThunk(
	'foodRates/fetch',
	async (params = {}, { rejectWithValue }) => {
		try {
			const { data } = await API.get('/foodrate', { params })
			return getRatesFromResponse(data)
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to load food rates')
			)
		}
	}
)

// =========================================================
// GET FOOD RATES BY GROUP
// GET /api/foodrate/group/:group
// =========================================================

export const fetchFoodRatesByGroup = createAsyncThunk(
	'foodRates/fetchByGroup',
	async (group, { rejectWithValue }) => {
		try {
			const { data } = await API.get(
				`/foodrate/group/${encodeURIComponent(group)}`
			)

			return {
				group,
				items: getRatesFromResponse(data)
			}
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to load food rates')
			)
		}
	}
)

// =========================================================
// GET SINGLE FOOD RATE
// GET /api/foodrate/:group/:item
// =========================================================

export const fetchSingleFoodRate = createAsyncThunk(
	'foodRates/fetchSingle',
	async ({ group, item }, { rejectWithValue }) => {
		try {
			const { data } = await API.get(
				`/foodrate/${encodeURIComponent(group)}/${encodeURIComponent(item)}`
			)

			const rate = getRateFromResponse(data)

			if (!isValidRate(rate)) {
				return rejectWithValue('Invalid food rate response')
			}

			return rate
		} catch (error) {
			return rejectWithValue(getErrorMessage(error, 'Unable to load food rate'))
		}
	}
)

// =========================================================
// SAVE SINGLE FOOD RATE
// POST /api/foodrate
// =========================================================

export const saveFoodRate = createAsyncThunk(
	'foodRates/save',
	async (payload, { rejectWithValue }) => {
		try {
			const { data } = await API.post('/foodrate', payload)

			if (data.success === false) {
				return rejectWithValue(data.message || 'Unable to save food rate')
			}

			const rate = getRateFromResponse(data)

			if (!isValidRate(rate)) {
				return rejectWithValue('Server did not return the saved food rate')
			}

			return rate
		} catch (error) {
			return rejectWithValue(getErrorMessage(error, 'Unable to save food rate'))
		}
	}
)

// =========================================================
// SAVE ALL FOOD RATES FOR GROUP
// POST /api/foodrate/bulk
// =========================================================

export const saveFoodRatesBulk = createAsyncThunk(
	'foodRates/saveBulk',
	async (payload, { rejectWithValue }) => {
		try {
			const { data } = await API.post('/foodrate/bulk', payload)

			if (data.success === false) {
				return rejectWithValue(data.message || 'Unable to save food rates')
			}

			const savedRates = getRatesFromResponse(data)

			if (!savedRates.length) {
				return rejectWithValue('Server did not return the saved food rates')
			}

			return savedRates
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to save food rates')
			)
		}
	}
)

// =========================================================
// UPDATE SINGLE FOOD RATE
// PUT /api/foodrate/:group/:item
// =========================================================

export const updateFoodRate = createAsyncThunk(
	'foodRates/update',
	async ({ group, item, gram_per_student }, { rejectWithValue }) => {
		try {
			const { data } = await API.put(
				`/foodrate/${encodeURIComponent(group)}/${encodeURIComponent(item)}`,
				{ gram_per_student }
			)

			const rate = getRateFromResponse(data)

			if (!isValidRate(rate)) {
				return rejectWithValue('Server did not return the updated food rate')
			}

			return rate
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to update food rate')
			)
		}
	}
)

// =========================================================
// DELETE SINGLE FOOD RATE
// DELETE /api/foodrate/:group/:item
// =========================================================

export const deleteFoodRate = createAsyncThunk(
	'foodRates/delete',
	async ({ group, item }, { rejectWithValue }) => {
		try {
			await API.delete(
				`/foodrate/${encodeURIComponent(group)}/${encodeURIComponent(item)}`
			)

			return { group, item }
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to delete food rate')
			)
		}
	}
)

// =========================================================
// SLICE
// =========================================================

const foodRatesSlice = createSlice({
	name: 'foodRates',

	initialState: {
		items: [],

		loading: false,
		saving: false,
		updating: false,
		deleting: false,

		error: null
	},

	reducers: {
		clearFoodRateError: state => {
			state.error = null
		},

		clearFoodRates: state => {
			state.items = []
			state.error = null
		}
	},

	extraReducers: builder => {
		builder

			// FETCH ALL
			.addCase(fetchFoodRates.pending, state => {
				state.loading = true
				state.error = null
			})
			.addCase(fetchFoodRates.fulfilled, (state, action) => {
				state.loading = false
				state.items = action.payload
			})
			.addCase(fetchFoodRates.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload
			})

			// FETCH BY GROUP
			.addCase(fetchFoodRatesByGroup.pending, state => {
				state.loading = true
				state.error = null
			})
			.addCase(fetchFoodRatesByGroup.fulfilled, (state, action) => {
				state.loading = false

				const { group, items } = action.payload

				state.items = state.items.filter(rate => rate.group !== group)

				upsertRates(state.items, items)
			})
			.addCase(fetchFoodRatesByGroup.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload
			})

			// FETCH SINGLE
			.addCase(fetchSingleFoodRate.fulfilled, (state, action) => {
				upsertRate(state.items, action.payload)
			})
			.addCase(fetchSingleFoodRate.rejected, (state, action) => {
				state.error = action.payload
			})

			// SAVE SINGLE
			.addCase(saveFoodRate.pending, state => {
				state.saving = true
				state.error = null
			})
			.addCase(saveFoodRate.fulfilled, (state, action) => {
				state.saving = false
				upsertRate(state.items, action.payload)
			})
			.addCase(saveFoodRate.rejected, (state, action) => {
				state.saving = false
				state.error = action.payload
			})

			// SAVE BULK
			.addCase(saveFoodRatesBulk.pending, state => {
				state.saving = true
				state.error = null
			})
			.addCase(saveFoodRatesBulk.fulfilled, (state, action) => {
				state.saving = false

				const savedRates = action.payload
				const groups = [...new Set(savedRates.map(rate => rate.group))]

				groups.forEach(group => {
					state.items = state.items.filter(rate => rate.group !== group)
				})

				upsertRates(state.items, savedRates)
			})
			.addCase(saveFoodRatesBulk.rejected, (state, action) => {
				state.saving = false
				state.error = action.payload
			})

			// UPDATE
			.addCase(updateFoodRate.pending, state => {
				state.updating = true
				state.error = null
			})
			.addCase(updateFoodRate.fulfilled, (state, action) => {
				state.updating = false
				upsertRate(state.items, action.payload)
			})
			.addCase(updateFoodRate.rejected, (state, action) => {
				state.updating = false
				state.error = action.payload
			})

			// DELETE
			.addCase(deleteFoodRate.pending, state => {
				state.deleting = true
				state.error = null
			})
			.addCase(deleteFoodRate.fulfilled, (state, action) => {
				state.deleting = false

				const { group, item } = action.payload

				state.items = state.items.filter(
					rate => !(rate.group === group && rate.item === item)
				)
			})
			.addCase(deleteFoodRate.rejected, (state, action) => {
				state.deleting = false
				state.error = action.payload
			})
	}
})

// =========================================================
// ACTIONS
// =========================================================

export const { clearFoodRateError, clearFoodRates } = foodRatesSlice.actions

// =========================================================
// BASIC SELECTORS
// =========================================================

export const selectFoodRates = state => state.foodRates.items

export const selectFoodRatesLoading = state => state.foodRates.loading

export const selectFoodRatesSaving = state => state.foodRates.saving

export const selectFoodRatesUpdating = state => state.foodRates.updating

export const selectFoodRatesDeleting = state => state.foodRates.deleting

export const selectFoodRatesError = state => state.foodRates.error

// =========================================================
// GROUP SELECTORS
// =========================================================

export const selectFoodRatesByGroup = createSelector(
	[selectFoodRates, (_, group) => group],
	(rates, group) => rates.filter(rate => rate.group === group)
)

export const selectFoodRateByItem = createSelector(
	[selectFoodRates, (_, group) => group, (_, __, item) => item],
	(rates, group, item) =>
		rates.find(rate => rate.group === group && rate.item === item) || null
)

// =========================================================
// FORMATTED RATE SELECTOR
// =========================================================

// The stored field is gram_per_student for backend compatibility.
// It represents grams per beneficiary.

export const selectFormattedFoodRates = createSelector(
	[selectFoodRates],
	rates =>
		rates.map(rate => ({
			...rate,
			formattedRate: `${Number(rate.gram_per_student || 0).toFixed(3)} g`
		}))
)

// =========================================================
// REDUCER
// =========================================================

export default foodRatesSlice.reducer
