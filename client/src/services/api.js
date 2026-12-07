import axios from 'axios'

const API = axios.create({
	baseURL:
		import.meta.env.VITE_API_URL ||
		'https://mdm-smart-management-system.onrender.com/api' ||
		'http://localhost:4000/api',
	timeout: 30000,
	withCredentials: true,
	headers: {
		'Content-Type': 'application/json'
	}
})

// Attach authentication token to every request
API.interceptors.request.use(
	config => {
		const token = localStorage.getItem('mdm_token')

		if (token) {
			config.headers['x-auth-token'] = token
		}

		return config
	},
	error => Promise.reject(error)
)

// Handle unauthorized requests
API.interceptors.response.use(
	response => response,
	error => {
		if (error.response?.status === 401) {
			localStorage.removeItem('mdm_token')
			localStorage.removeItem('mdm_user')

			window.dispatchEvent(new Event('mdm:unauthorized'))
		}

		return Promise.reject(error)
	}
)

export default API
