import {
	BarChart3,
	ChevronRight,
	ClipboardList,
	FileText,
	LayoutDashboard,
	Package,
	School,
	Settings,
	Utensils,
	X
} from 'lucide-react'

import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'

const links = [
	['/dashboard', 'dashboard', LayoutDashboard],
	['/dashboard/school', 'school', School],
	['/dashboard/food-rates', 'foodRates', Utensils],
	['/dashboard/monthly-stock', 'monthlyStock', Package],
	['/dashboard/daily-entry', 'dailyEntry', ClipboardList],
	['/dashboard/reports', 'reports', FileText],
	['/dashboard/settings', 'settings', Settings]
]

function Sidebar({ open, onClose }) {
	const { t } = useTranslation()

	return (
		<aside
			className={`
                fixed inset-y-0 left-0 z-50 flex w-72 flex-col
                border-r border-slate-200 bg-white
                shadow-xl shadow-slate-200/40
                transition-transform duration-300 ease-in-out
                lg:translate-x-0 lg:shadow-none
                ${open ? 'translate-x-0' : '-translate-x-full'}
            `}
			aria-label='Main navigation'
		>
			{/* BRAND HEADER */}
			<div className='flex h-20 shrink-0 items-center justify-between border-b border-slate-100 px-5'>
				<div className='flex min-w-0 items-center gap-3'>
					<div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 to-blue-600 shadow-md shadow-indigo-200'>
						<span className='text-lg font-extrabold text-white'>M</span>
					</div>

					<div className='min-w-0'>
						<h1 className='truncate text-sm font-bold tracking-tight text-slate-900'>
							MDM Smart
						</h1>

						<p className='truncate text-[11px] font-medium text-slate-500'>
							{t('managementSystem')}
						</p>
					</div>
				</div>

				{/* MOBILE CLOSE */}
				<button
					type='button'
					onClick={onClose}
					aria-label={t('closeNavigation')}
					className='flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-all hover:bg-slate-100 hover:text-slate-700 active:scale-95 lg:hidden'
				>
					<X className='h-5 w-5' />
				</button>
			</div>

			{/* NAVIGATION */}
			<div className='flex-1 overflow-y-auto overscroll-contain px-3 py-5'>
				<div className='mb-4 px-3'>
					<p className='text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400'>
						{t('mainMenu')}
					</p>
				</div>

				<nav className='space-y-1.5'>
					{links.map(([to, translationKey, Icon]) => (
						<NavLink
							key={to}
							to={to}
							end={to === '/dashboard'}
							onClick={onClose}
							className={({ isActive }) => `
								group relative flex min-h-12 items-center gap-3
                                rounded-xl px-3.5
                                text-sm font-medium
                                transition-all duration-200
                                ${
																	isActive
																		? 'bg-indigo-50 text-indigo-700 shadow-sm'
																		: 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
																}
                            `}
						>
							{({ isActive }) => (
								<>
									{/* ACTIVE INDICATOR */}
									{isActive && (
										<span className='absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-indigo-600' />
									)}

									{/* ICON */}
									<div
										className={`
                                            flex h-9 w-9 shrink-0 items-center justify-center
                                            rounded-lg transition-all duration-200
                                            ${
																							isActive
																								? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
																								: 'bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-indigo-600'
																						}
                                        `}
									>
										<Icon className='h-4.5 w-4.5' />
									</div>

									{/* LABEL */}
									<span className='flex-1 truncate'>{t(translationKey)}</span>

									{/* ARROW */}
									<ChevronRight
										className={`
                                            h-4 w-4 shrink-0 transition-all duration-200
                                            ${
																							isActive
																								? 'translate-x-0 text-indigo-500'
																								: '-translate-x-1 text-slate-300 opacity-0 group-hover:translate-x-0 group-hover:opacity-100'
																						}
                                        `}
									/>
								</>
							)}
						</NavLink>
					))}
				</nav>
			</div>

			{/* BOTTOM INFORMATION CARD */}
			<div className='shrink-0 border-t border-slate-100 bg-white p-4'>
				<div className='overflow-hidden rounded-2xl bg-linear-to-br from-indigo-600 to-blue-700 p-4 shadow-lg shadow-indigo-200/50'>
					<div className='mb-3 flex items-center justify-between'>
						<div className='flex h-9 w-9 items-center justify-center rounded-xl bg-white/15'>
							<BarChart3 className='h-4.5 w-4.5 text-white' />
						</div>

						<span className='rounded-full bg-white/10 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wide text-indigo-100'>
							MDM
						</span>
					</div>

					<p className='text-sm font-semibold text-white'>
						{t('smartManagement')}
					</p>

					<p className='mt-1 text-[11px] leading-4 text-indigo-100'>
						{t('manageMealsAttendanceStock')}
					</p>

					<div className='mt-4 flex items-center gap-2 border-t border-white/15 pt-3'>
						<span className='h-2 w-2 rounded-full bg-emerald-300' />
						<span className='text-[10px] font-medium text-indigo-100'>
							Management System Active
						</span>
					</div>
				</div>
			</div>
		</aside>
	)
}

export default Sidebar
