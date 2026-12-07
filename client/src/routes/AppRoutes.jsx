import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import Loader from '../components/common/Loader'
import DashboardLayout from '../components/layout/DashboardLayout'
import ProtectedRoute from './ProtectedRoute'
import PublicRoute from './PublicRoute'

// Authentication pages
const Login = lazy(() => import('../pages/auth/Login'))
const Register = lazy(() => import('../pages/auth/Register'))

// School setup
const SchoolSetup = lazy(() => import('../pages/setup/schoolsetup'))

// Dashboard
const Dashboard = lazy(() => import('../pages/dashboard/dashboard'))

// Management pages
const School = lazy(() => import('../pages/school/school'))
const FoodRates = lazy(() => import('../pages/foodrate/foodrate'))
const MonthlyStock = lazy(() => import('../pages/stock/stock'))
const DailyEntry = lazy(() => import('../pages/dailyentry/dailyentry'))
const Reports = lazy(() => import('../pages/reports/reports'))
const Setting = lazy(() => import('../pages/setting/setting'))

const AppRoutes = () => {
	return (
		<Suspense fallback={<Loader />}>
			<Routes>
				{/* Public Routes */}
				<Route element={<PublicRoute />}>
					<Route path='/login' element={<Login />} />
					<Route path='/register' element={<Register />} />
				</Route>

				{/* Protected Routes */}
				<Route element={<ProtectedRoute />}>
					<Route element={<DashboardLayout />}>
						{/* School Setup */}
						<Route path='/setup' element={<SchoolSetup />} />

						{/* Dashboard */}
						<Route path='/dashboard' element={<Dashboard />} />

						{/* School Management */}
						<Route path='/dashboard/school' element={<School />} />

						{/* Food Rates */}
						<Route path='/dashboard/food-rates' element={<FoodRates />} />

						{/* Monthly Stock */}
						<Route path='/dashboard/monthly-stock' element={<MonthlyStock />} />

						{/* Daily Entry */}
						<Route path='/dashboard/daily-entry' element={<DailyEntry />} />

						{/* Reports */}
						<Route path='/dashboard/reports' element={<Reports />} />

						{/* Settings */}
						<Route path='/dashboard/settings' element={<Setting />} />
					</Route>
				</Route>

				{/* Default Route */}
				<Route path='/' element={<Navigate to='/login' replace />} />

				{/* Invalid Route */}
				<Route path='*' element={<Navigate to='/login' replace />} />
			</Routes>
		</Suspense>
	)
}

export default AppRoutes
