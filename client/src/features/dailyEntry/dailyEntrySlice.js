import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'
import API from '../../services/api'

// =====================================================
// HELPERS
// =====================================================

const getErrorMessage = (error, fallback) =>
	error.response?.data?.message || error.message || fallback

const getEntryFromResponse = data => data?.dailyEntry || data?.entry || data

const getEntriesFromResponse = data =>
	Array.isArray(data?.entries) ? data.entries : []

const getEnrollmentFromResponse = data =>
	data?.enrollment || data?.monthlyEnrollment || null

const sortEntries = entries =>
	[...entries].sort(
		(a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
	)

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

const getEntryMonth = entry => {
	if (!entry?.date) return ''

	return String(entry.date).slice(0, 7)
}

// Update the registered-student snapshot in daily entries
// when monthly registration is edited.
const updateEntryEnrollment = (entry, enrollment) => {
	if (!entry || !enrollment) return entry

	return {
		...entry,
		balvatika_total: enrollment.balvatika_total || entry.balvatika_total,
		class1_5_total: enrollment.class1_5_total || entry.class1_5_total,
		class6_8_total: enrollment.class6_8_total || entry.class6_8_total
	}
}

// =====================================================
// FETCH ALL DAILY ENTRIES
// =====================================================

export const fetchDailyEntries = createAsyncThunk(
	'dailyEntry/fetch',
	async (params = {}, { rejectWithValue }) => {
		try {
			const { data } = await API.get('/dailyentry', { params })
			return getEntriesFromResponse(data)
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to load daily entries')
			)
		}
	}
)

// =====================================================
// FETCH SINGLE ENTRY BY DATE
// =====================================================

export const fetchDailyEntryByDate = createAsyncThunk(
	'dailyEntry/fetchByDate',
	async (date, { rejectWithValue }) => {
		try {
			const { data } = await API.get(`/dailyentry/${encodeURIComponent(date)}`)

			const entry = getEntryFromResponse(data)

			if (!entry?._id) {
				return rejectWithValue('Daily entry not found')
			}

			return entry
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to load daily entry')
			)
		}
	}
)

// =====================================================
// CREATE DAILY ENTRY
// =====================================================

export const createDailyEntry = createAsyncThunk(
	'dailyEntry/create',
	async (payload, { rejectWithValue }) => {
		try {
			const { data } = await API.post('/dailyentry', payload)
			const entry = getEntryFromResponse(data)

			if (!entry?._id) {
				return rejectWithValue('Server did not return the created entry')
			}

			return entry
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to create daily entry')
			)
		}
	}
)

// =====================================================
// UPDATE DAILY ENTRY
// =====================================================

export const updateDailyEntry = createAsyncThunk(
	'dailyEntry/update',
	async ({ id, payload }, { rejectWithValue }) => {
		try {
			const { data } = await API.put(`/dailyentry/${id}`, payload)
			const entry = getEntryFromResponse(data)

			if (!entry?._id) {
				return rejectWithValue('Server did not return the updated entry')
			}

			return entry
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to update daily entry')
			)
		}
	}
)

// =====================================================
// DELETE DAILY ENTRY
// =====================================================

export const deleteDailyEntry = createAsyncThunk(
	'dailyEntry/delete',
	async (id, { rejectWithValue }) => {
		try {
			await API.delete(`/dailyentry/${id}`)
			return String(id)
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to delete daily entry')
			)
		}
	}
)

// =====================================================
// FETCH MONTHLY REGISTERED STUDENTS
// =====================================================

export const fetchMonthlyEnrollment = createAsyncThunk(
	'dailyEntry/fetchMonthlyEnrollment',
	async (month, { rejectWithValue }) => {
		try {
			if (!month) {
				return rejectWithValue('Please select a month')
			}

			const { data } = await API.get('/dailyentry/enrollment', {
				params: { month }
			})

			return {
				month,
				enrollment: getEnrollmentFromResponse(data)
			}
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to load monthly registration')
			)
		}
	}
)

// =====================================================
// SAVE / EDIT MONTHLY REGISTERED STUDENTS
// =====================================================

export const saveMonthlyEnrollment = createAsyncThunk(
	'dailyEntry/saveMonthlyEnrollment',
	async (payload, { rejectWithValue }) => {
		try {
			if (!payload?.month) {
				return rejectWithValue('Please select a month')
			}

			// Backend creates the first monthly record or edits
			// the existing record for the same school and month.
			const { data } = await API.put('/dailyentry/enrollment', payload)

			const enrollment = getEnrollmentFromResponse(data)

			if (!enrollment?._id) {
				return rejectWithValue(
					'Server did not return the saved monthly registration'
				)
			}

			return {
				month: payload.month,
				enrollment,
				message: data?.message || 'Monthly registration saved successfully',
				isExisting: Boolean(data?.isExisting)
			}
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to save monthly registration')
			)
		}
	}
)

// =====================================================
// MONTHLY REPORT
// =====================================================

export const fetchDailyMonthlyReport = createAsyncThunk(
	'dailyEntry/monthlyReport',
	async (month, { rejectWithValue }) => {
		try {
			const { data } = await API.get(
				`/dailyentry/report/monthly/${encodeURIComponent(month)}`
			)

			return data
		} catch (error) {
			return rejectWithValue(
				getErrorMessage(error, 'Unable to load monthly report')
			)
		}
	}
)

// =====================================================
// SLICE
// =====================================================

const dailyEntrySlice = createSlice({
	name: 'dailyEntry',

	initialState: {
		items: [],
		selectedEntry: null,

		loading: false,
		saving: false,
		updating: false,
		deleting: false,

		error: null,

		// Monthly registered-student information
		enrollment: null,
		enrollmentMonth: null,
		enrollmentLoading: false,
		enrollmentSaving: false,
		enrollmentError: null,
		enrollmentMessage: null,
		enrollmentIsExisting: false,

		report: null,
		reportLoading: false
	},

	reducers: {
		clearDailyError: state => {
			state.error = null
		},

		clearDailyReport: state => {
			state.report = null
		},

		clearSelectedDailyEntry: state => {
			state.selectedEntry = null
		},

		clearDailyEntries: state => {
			state.items = []
			state.selectedEntry = null
		},

		clearEnrollmentError: state => {
			state.enrollmentError = null
		},

		clearMonthlyEnrollment: state => {
			state.enrollment = null
			state.enrollmentMonth = null
			state.enrollmentError = null
			state.enrollmentMessage = null
			state.enrollmentIsExisting = false
		}
	},

	extraReducers: builder => {
		builder

			// =============================================
			// FETCH ALL DAILY ENTRIES
			// =============================================

			.addCase(fetchDailyEntries.pending, state => {
				state.loading = true
				state.error = null
			})
			.addCase(fetchDailyEntries.fulfilled, (state, action) => {
				state.loading = false
				state.items = sortEntries(action.payload)
			})
			.addCase(fetchDailyEntries.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload
			})

			// =============================================
			// FETCH SINGLE DAILY ENTRY
			// =============================================

			.addCase(fetchDailyEntryByDate.pending, state => {
				state.loading = true
				state.error = null
			})
			.addCase(fetchDailyEntryByDate.fulfilled, (state, action) => {
				state.loading = false
				state.selectedEntry = action.payload
			})
			.addCase(fetchDailyEntryByDate.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload
			})

			// =============================================
			// CREATE DAILY ENTRY
			// =============================================

			.addCase(createDailyEntry.pending, state => {
				state.saving = true
				state.error = null
			})
			.addCase(createDailyEntry.fulfilled, (state, action) => {
				state.saving = false

				const entry = action.payload

				const index = state.items.findIndex(
					item => String(item._id) === String(entry._id)
				)

				if (index !== -1) {
					state.items[index] = entry
				} else {
					state.items.push(entry)
				}

				state.items = sortEntries(state.items)
				state.selectedEntry = entry
			})
			.addCase(createDailyEntry.rejected, (state, action) => {
				state.saving = false
				state.error = action.payload
			})

			// =============================================
			// UPDATE DAILY ENTRY
			// =============================================

			.addCase(updateDailyEntry.pending, state => {
				state.updating = true
				state.error = null
			})
			.addCase(updateDailyEntry.fulfilled, (state, action) => {
				state.updating = false

				const entry = action.payload

				const index = state.items.findIndex(
					item => String(item._id) === String(entry._id)
				)

				if (index !== -1) {
					state.items[index] = entry
				} else {
					state.items.push(entry)
				}

				state.items = sortEntries(state.items)
				state.selectedEntry = entry
			})
			.addCase(updateDailyEntry.rejected, (state, action) => {
				state.updating = false
				state.error = action.payload
			})

			// =============================================
			// DELETE DAILY ENTRY
			// =============================================

			.addCase(deleteDailyEntry.pending, state => {
				state.deleting = true
				state.error = null
			})
			.addCase(deleteDailyEntry.fulfilled, (state, action) => {
				state.deleting = false

				const deletedId = action.payload

				state.items = state.items.filter(item => String(item._id) !== deletedId)

				if (
					state.selectedEntry &&
					String(state.selectedEntry._id) === deletedId
				) {
					state.selectedEntry = null
				}
			})
			.addCase(deleteDailyEntry.rejected, (state, action) => {
				state.deleting = false
				state.error = action.payload
			})

			// =============================================
			// FETCH MONTHLY ENROLLMENT
			// =============================================

			.addCase(fetchMonthlyEnrollment.pending, (state, action) => {
				state.enrollmentLoading = true
				state.enrollmentError = null
				state.enrollmentMessage = null

				// Clear previous month's registration immediately.
				state.enrollment = null
				state.enrollmentMonth = action.meta.arg
				state.enrollmentIsExisting = false
			})
			.addCase(fetchMonthlyEnrollment.fulfilled, (state, action) => {
				state.enrollmentLoading = false
				state.enrollment = action.payload.enrollment
				state.enrollmentMonth = action.payload.month
				state.enrollmentIsExisting = Boolean(action.payload.enrollment?._id)
			})
			.addCase(fetchMonthlyEnrollment.rejected, (state, action) => {
				state.enrollmentLoading = false
				state.enrollmentError = action.payload
			})

			// =============================================
			// SAVE / EDIT MONTHLY ENROLLMENT
			// =============================================

			.addCase(saveMonthlyEnrollment.pending, state => {
				state.enrollmentSaving = true
				state.enrollmentError = null
				state.enrollmentMessage = null
			})
			.addCase(saveMonthlyEnrollment.fulfilled, (state, action) => {
				state.enrollmentSaving = false

				const { month, enrollment, message, isExisting } = action.payload

				state.enrollment = enrollment
				state.enrollmentMonth = month
				state.enrollmentIsExisting = true
				state.enrollmentMessage = message
				state.enrollmentError = null

				// Keep the registered totals in already-loaded daily
				// entries synchronized with the edited monthly record.
				state.items = state.items.map(entry =>
					getEntryMonth(entry) === month
						? updateEntryEnrollment(entry, enrollment)
						: entry
				)

				if (
					state.selectedEntry &&
					getEntryMonth(state.selectedEntry) === month
				) {
					state.selectedEntry = updateEntryEnrollment(
						state.selectedEntry,
						enrollment
					)
				}
			})
			.addCase(saveMonthlyEnrollment.rejected, (state, action) => {
				state.enrollmentSaving = false
				state.enrollmentError = action.payload
			})

			// =============================================
			// MONTHLY REPORT
			// =============================================

			.addCase(fetchDailyMonthlyReport.pending, state => {
				state.reportLoading = true
				state.error = null
			})
			.addCase(fetchDailyMonthlyReport.fulfilled, (state, action) => {
				state.reportLoading = false
				state.report = action.payload
			})
			.addCase(fetchDailyMonthlyReport.rejected, (state, action) => {
				state.reportLoading = false
				state.error = action.payload
			})
	}
})

// =====================================================
// ACTIONS
// =====================================================

export const {
	clearDailyError,
	clearDailyReport,
	clearSelectedDailyEntry,
	clearDailyEntries,
	clearEnrollmentError,
	clearMonthlyEnrollment
} = dailyEntrySlice.actions

// =====================================================
// BASIC SELECTORS
// =====================================================

export const selectDailyEntries = state => state.dailyEntry.items

export const selectSelectedDailyEntry = state => state.dailyEntry.selectedEntry

export const selectDailyLoading = state => state.dailyEntry.loading

export const selectDailySaving = state => state.dailyEntry.saving

export const selectDailyUpdating = state => state.dailyEntry.updating

export const selectDailyDeleting = state => state.dailyEntry.deleting

export const selectDailyError = state => state.dailyEntry.error

export const selectDailyReport = state => state.dailyEntry.report

export const selectDailyReportLoading = state => state.dailyEntry.reportLoading

// =====================================================
// MONTHLY ENROLLMENT SELECTORS
// =====================================================

export const selectMonthlyEnrollment = state => state.dailyEntry.enrollment

export const selectEnrollmentMonth = state => state.dailyEntry.enrollmentMonth

export const selectEnrollmentLoading = state =>
	state.dailyEntry.enrollmentLoading

export const selectEnrollmentSaving = state => state.dailyEntry.enrollmentSaving

export const selectEnrollmentError = state => state.dailyEntry.enrollmentError

export const selectEnrollmentMessage = state =>
	state.dailyEntry.enrollmentMessage

export const selectEnrollmentIsExisting = state =>
	state.dailyEntry.enrollmentIsExisting

// =====================================================
// BENEFICIARY SUMMARY SELECTORS
// =====================================================

// Monthly cumulative totals across loaded daily entries.
// These are daily sums, not unique student counts.

export const selectDailyStudentSummary = createSelector(
	[selectDailyEntries],
	(entries = []) => {
		const summary = {
			balvatika: { total: 0, present: 0, beneficiary: 0 },
			class1_5: { total: 0, present: 0, beneficiary: 0 },
			class6_8: { total: 0, present: 0, beneficiary: 0 },
			total: { total: 0, present: 0, beneficiary: 0 }
		}

		entries.forEach(entry => {
			const balvatika = getGroupSummary(entry, 'balvatika')
			const class1_5 = getGroupSummary(entry, 'class1_5')
			const class6_8 = getGroupSummary(entry, 'class6_8')

			;['total', 'present', 'beneficiary'].forEach(key => {
				summary.balvatika[key] += balvatika[key]
				summary.class1_5[key] += class1_5[key]
				summary.class6_8[key] += class6_8[key]

				summary.total[key] += balvatika[key] + class1_5[key] + class6_8[key]
			})
		})

		return summary
	}
)

// Separate selector for the three beneficiary groups.
export const selectDailyBeneficiarySummary = createSelector(
	[selectDailyStudentSummary],
	summary => ({
		balvatika: summary.balvatika.beneficiary,
		class1_5: summary.class1_5.beneficiary,
		class6_8: summary.class6_8.beneficiary,
		total: summary.total.beneficiary
	})
)

export default dailyEntrySlice.reducer
