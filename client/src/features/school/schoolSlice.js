import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import API from '../../services/api'

// ========================================
// CREATE / SETUP SCHOOL
// POST /api/school/create
// ========================================

export const setupSchool = createAsyncThunk(
	'school/setup',
	async (schoolData, { rejectWithValue }) => {
		try {
			const { data } = await API.post('/school/create', schoolData)

			if (!data.success || !data.school) {
				return rejectWithValue(data.message || 'School setup failed')
			}

			return data.school
		} catch (error) {
			return rejectWithValue(
				error.response?.data?.message || 'School setup failed'
			)
		}
	}
)

// ========================================
// FETCH LOGGED-IN USER SCHOOL
// GET /api/school
// ========================================

export const fetchSchool = createAsyncThunk(
	'school/fetch',
	async (_, { rejectWithValue }) => {
		try {
			const { data } = await API.get('/school')

			return data.school || null
		} catch (error) {
			return rejectWithValue(
				error.response?.data?.message || 'Unable to load school'
			)
		}
	}
)
export const updateSchool = createAsyncThunk(
	'school/update',
	async (payload, { rejectWithValue }) => {
		try {
			const { data } = await API.put('/school/update', payload)
			return data.school
		} catch (error) {
			return rejectWithValue(
				error.response?.data?.message || 'Unable to update school'
			)
		}
	}
)
// ========================================
// INITIAL STATE
// ========================================

const initialState = {
	data: null,
	loading: false,
	error: null
}

// ========================================
// SCHOOL SLICE
// ========================================

const schoolSlice = createSlice({
	name: 'school',
	initialState,

	reducers: {
		clearSchoolError: state => {
			state.error = null
		},

		clearSchool: state => {
			state.data = null
			state.loading = false
			state.error = null
		},

		setSchool: (state, action) => {
			state.data = action.payload
			state.error = null
		}
	},

	extraReducers: builder => {
		builder

			// FETCH SCHOOL
			.addCase(fetchSchool.pending, state => {
				state.loading = true
				state.error = null
			})
			.addCase(fetchSchool.fulfilled, (state, action) => {
				state.loading = false
				state.data = action.payload
				state.error = null
			})
			.addCase(fetchSchool.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload
			})

			// CREATE SCHOOL
			.addCase(setupSchool.pending, state => {
				state.loading = true
				state.error = null
			})
			.addCase(setupSchool.fulfilled, (state, action) => {
				state.loading = false
				state.data = action.payload
				state.error = null
			})
			.addCase(setupSchool.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload
			})

			// UPDATE SCHOOL
			.addCase(updateSchool.pending, state => {
				state.loading = true
				state.error = null
			})
			.addCase(updateSchool.fulfilled, (state, action) => {
				state.loading = false
				state.data = action.payload
			})
			.addCase(updateSchool.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload
			})
	}
})

export const { clearSchoolError, clearSchool, setSchool } = schoolSlice.actions

export default schoolSlice.reducer
