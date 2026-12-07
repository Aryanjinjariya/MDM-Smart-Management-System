import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import Loader from '../components/common/Loader'
import { fetchSchool } from '../features/school/schoolSlice'

export default function ProtectedRoute() {
	const dispatch = useDispatch()
	const location = useLocation()

	const { token } = useSelector(state => state.auth)
	const { data: school } = useSelector(state => state.school)

	const [checking, setChecking] = useState(true)

	useEffect(() => {
		if (!token) {
			setChecking(false)
			return
		}

		let active = true

		const loadSchool = async () => {
			try {
				await dispatch(fetchSchool()).unwrap()
			} catch (error) {
				console.error('School fetch error:', error)
			} finally {
				if (active) setChecking(false)
			}
		}

		setChecking(true)
		loadSchool()

		return () => {
			active = false
		}
	}, [dispatch, token])

	if (!token) {
		return <Navigate to='/login' replace state={{ from: location.pathname }} />
	}

	if (checking) {
		return <Loader />
	}

	const hasSchool = Boolean(school?._id)

	const isSetupPage = location.pathname === '/setup'

	if (!hasSchool && !isSetupPage) {
		return <Navigate to='/setup' replace />
	}

	if (hasSchool && isSetupPage) {
		return <Navigate to='/dashboard' replace />
	}

	return <Outlet />
}
