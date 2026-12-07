import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import API from '../../services/api'

// ========================================
// LOAD SAVED AUTH DATA
// ========================================

const getSavedUser = () => {
	try {
		const savedUser = localStorage.getItem('mdm_user')
		return savedUser ? JSON.parse(savedUser) : null
	} catch {
		localStorage.removeItem('mdm_user')
		return null
	}
}

const getSavedToken = () => localStorage.getItem('mdm_token')

// ========================================
// REGISTER
// ========================================

export const registerUser = createAsyncThunk(
	'auth/register',
	async (payload, { rejectWithValue }) => {
		try {
			const { data } = await API.post('/auth/register', {
				name: payload.name.trim(),
				email: payload.email.trim().toLowerCase(),
				phone: payload.phone.trim(),
				password: payload.password
			})

			return data
		} catch (error) {
			return rejectWithValue(
				error.response?.data?.message || 'Registration failed'
			)
		}
	}
)

// ========================================
// LOGIN
// ========================================

export const loginUser = createAsyncThunk(
	'auth/login',
	async (payload, { rejectWithValue }) => {
		try {
			const { data } = await API.post('/auth/login', {
				email: payload.email.trim().toLowerCase(),
				password: payload.password
			})

			if (!data.token) {
				return rejectWithValue('Login response does not contain a token')
			}

			localStorage.setItem('mdm_token', data.token)
			localStorage.setItem('mdm_user', JSON.stringify(data.user || null))

			return data
		} catch (error) {
			return rejectWithValue(
				error.response?.data?.message || 'Invalid email or password'
			)
		}
	}
)

// ========================================
// LOGOUT
// ========================================

export const logoutUser = createAsyncThunk('auth/logout', async () => {
	localStorage.removeItem('mdm_token')
	localStorage.removeItem('mdm_user')
})

// ========================================
// AUTH SLICE
// ========================================

const authSlice = createSlice({
	name: 'auth',

	initialState: {
		user: getSavedUser(),
		token: getSavedToken(),
		loading: false,
		error: null
	},

	reducers: {
		clearAuthError: state => {
			state.error = null
		},

		setUser: (state, action) => {
			state.user = action.payload
			localStorage.setItem('mdm_user', JSON.stringify(action.payload))
		},

		updateSchool: (state, action) => {
			if (!state.user) return

			state.user.school = action.payload
			state.user.isSchoolSetup = true

			localStorage.setItem('mdm_user', JSON.stringify(state.user))
		}
	},

	extraReducers: builder => {
		builder
			.addCase(registerUser.pending, state => {
				state.loading = true
				state.error = null
			})
			.addCase(registerUser.fulfilled, state => {
				state.loading = false
				state.error = null
			})
			.addCase(registerUser.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload
			})

			.addCase(loginUser.pending, state => {
				state.loading = true
				state.error = null
			})
			.addCase(loginUser.fulfilled, (state, action) => {
				state.loading = false
				state.error = null
				state.token = action.payload.token
				state.user = action.payload.user || null
			})
			.addCase(loginUser.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload
				state.token = null
				state.user = null
			})

			.addCase(logoutUser.fulfilled, state => {
				state.user = null
				state.token = null
				state.loading = false
				state.error = null
			})
	}
})

export const { clearAuthError, setUser, updateSchool } = authSlice.actions

export default authSlice.reducer
