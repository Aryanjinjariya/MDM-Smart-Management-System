import { configureStore } from '@reduxjs/toolkit'
import authReducer from '../features/auth/authSlice'
import dailyEntryReducer from '../features/dailyEntry/dailyEntrySlice'
import foodRatesReducer from '../features/foodRates/foodRatesSlice'
import reportsReducer from '../features/reports/reportsSlice'
import schoolReducer from '../features/school/schoolSlice'
import stockReducer from '../features/stock/stockSlice'

export const store = configureStore({
	reducer: {
		auth: authReducer,
		school: schoolReducer,
		foodRates: foodRatesReducer,
		stock: stockReducer,
		dailyEntry: dailyEntryReducer,
		reports: reportsReducer
	},
	middleware: getDefaultMiddleware =>
		getDefaultMiddleware({
			serializableCheck: false
		})
})
