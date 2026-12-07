import {
	Activity,
	ArrowRight,
	BarChart3,
	Building2,
	CalendarDays,
	CheckCircle2,
	ClipboardList,
	FileText,
	Hash,
	MapPin,
	Package,
	RefreshCw,
	TrendingDown,
	Users,
	Utensils
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'

import { fetchDailyEntries } from '../../features/dailyEntry/dailyEntrySlice'
import { fetchFoodRates } from '../../features/foodRates/foodRatesSlice'
import { fetchSchool } from '../../features/school/schoolSlice'
import { fetchMonthlyStock } from '../../features/stock/stockSlice'

// =====================================================
// CONSTANTS
// =====================================================

const STOCK_GROUPS = ['balvatika_1_5', '6_8']

const CATEGORY_FIELDS = [
	'sc_boy',
	'sc_girl',
	'st_boy',
	'st_girl',
	'obc_boy',
	'obc_girl',
	'other_boy',
	'other_girl'
]

const STUDENT_GROUPS = [
	{
		key: 'balvatika',
		label: 'Balvatika',
		total: 'balvatika_total',
		present: 'balvatika_present',
		beneficiary: 'balvatika_beneficiary'
	},
	{
		key: 'class1_5',
		label: 'Class 1–5',
		total: 'class1_5_total',
		present: 'class1_5_present',
		beneficiary: 'class1_5_beneficiary'
	},
	{
		key: 'class6_8',
		label: 'Class 6–8',
		total: 'class6_8_total',
		present: 'class6_8_present',
		beneficiary: 'class6_8_beneficiary'
	}
]

const MODULES = [
	{
		to: '/dashboard/school',
		title: 'School Profile',
		description: 'Manage school details and registration information.',
		icon: Building2,
		color: 'blue',
		number: '01'
	},
	{
		to: '/dashboard/food-rates',
		title: 'Food Rates',
		description: 'Configure food quantities per beneficiary.',
		icon: Utensils,
		color: 'emerald',
		number: '02'
	},
	{
		to: '/dashboard/monthly-stock',
		title: 'Monthly Stock',
		description: 'Track opening, received, used and closing stock.',
		icon: Package,
		color: 'amber',
		number: '03'
	},
	{
		to: '/dashboard/daily-entry',
		title: 'Daily Entry',
		description: 'Manage total, present and beneficiary students.',
		icon: ClipboardList,
		color: 'violet',
		number: '04'
	},
	{
		to: '/dashboard/reports',
		title: 'Reports',
		description: 'Generate stock and student reports.',
		icon: FileText,
		color: 'rose',
		number: '05'
	}
]

// =====================================================
// HELPERS
// =====================================================

const formatNumber = value => Number(value || 0).toLocaleString('en-IN')

const gramsToKg = value => Number(value || 0) / 1000

const formatKg = value =>
	gramsToKg(value).toLocaleString('en-IN', {
		minimumFractionDigits: 3,
		maximumFractionDigits: 3
	})

const formatFoodRateKg = value => {
	const grams = Number(value ?? 0)
	return ((Number.isFinite(grams) ? grams : 0) / 1000).toFixed(3)
}

const getCurrentMonth = () => {
	const now = new Date()

	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

const getMonthLabel = month => {
	if (!month) return ''

	const [year, monthNumber] = month.split('-').map(Number)

	return new Date(year, monthNumber - 1, 1).toLocaleDateString('en-IN', {
		month: 'long',
		year: 'numeric'
	})
}

const formatDate = value => {
	if (!value) return '—'

	const date = new Date(value)

	if (Number.isNaN(date.getTime())) return '—'

	return date.toLocaleDateString('en-IN', {
		day: '2-digit',
		month: 'short',
		year: 'numeric'
	})
}

const formatLabel = value => {
	if (!value) return '—'

	return String(value)
		.replaceAll('_', ' ')
		.replace(/\b\w/g, letter => letter.toUpperCase())
}

const getClosing = item => {
	if (item?.closing !== undefined && item?.closing !== null) {
		return Number(item.closing) || 0
	}

	return (
		(Number(item?.opening) || 0) +
		(Number(item?.received) || 0) -
		(Number(item?.used) || 0)
	)
}

const getGroupName = group => {
	if (group === 'balvatika_1_5') return 'Balvatika + Class 1–5'
	if (group === '6_8') return 'Class 6–8'

	return formatLabel(group)
}

const getSchoolName = school =>
	school?.schoolName || school?.name || 'School not configured'

const getSchoolLocation = school =>
	[school?.district, school?.state].filter(Boolean).join(', ')

// =====================================================
// STUDENT COUNT HELPERS
// =====================================================

const getCategoryTotal = category => {
	if (!category) return 0

	if (category.total !== undefined && category.total !== null) {
		return Number(category.total) || 0
	}

	return CATEGORY_FIELDS.reduce(
		(sum, field) => sum + Number(category[field] || 0),
		0
	)
}

const getStudentCounts = entries => {
	const result = {
		total: 0,
		present: 0,
		beneficiary: 0,
		groups: {}
	}

	STUDENT_GROUPS.forEach(group => {
		result.groups[group.key] = {
			label: group.label,
			total: 0,
			present: 0,
			beneficiary: 0,
			totalCategories: {},
			presentCategories: {},
			beneficiaryCategories: {}
		}
	})

	for (const entry of entries) {
		for (const group of STUDENT_GROUPS) {
			const groupResult = result.groups[group.key]

			const totalData = entry[group.total]
			const presentData = entry[group.present]
			const beneficiaryData = entry[group.beneficiary]

			groupResult.total += getCategoryTotal(totalData)
			groupResult.present += getCategoryTotal(presentData)
			groupResult.beneficiary += getCategoryTotal(beneficiaryData)

			CATEGORY_FIELDS.forEach(field => {
				groupResult.totalCategories[field] =
					(groupResult.totalCategories[field] || 0) +
					Number(totalData?.[field] || 0)

				groupResult.presentCategories[field] =
					(groupResult.presentCategories[field] || 0) +
					Number(presentData?.[field] || 0)

				groupResult.beneficiaryCategories[field] =
					(groupResult.beneficiaryCategories[field] || 0) +
					Number(beneficiaryData?.[field] || 0)
			})

			result.total += getCategoryTotal(totalData)
			result.present += getCategoryTotal(presentData)
			result.beneficiary += getCategoryTotal(beneficiaryData)
		}
	}

	return result
}

// =====================================================
// DASHBOARD
// =====================================================

export default function Dashboard() {
	const dispatch = useDispatch()

	const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())

	const schoolState = useSelector(state => state.school)
	const stockState = useSelector(state => state.stock)
	const dailyState = useSelector(state => state.dailyEntry)
	const foodRateState = useSelector(state => state.foodRates)

	const school = schoolState?.data || null
	const stock = stockState?.items || []
	const dailyEntries = dailyState?.items || []
	const foodRates = foodRateState?.items || []

	// Remove duplicate food rates based on group + item
	const uniqueFoodRates = useMemo(() => {
		const uniqueMap = new Map()

		foodRates.forEach(rate => {
			const key = `${rate.group}_${rate.item}`.toLowerCase()

			if (!uniqueMap.has(key)) {
				uniqueMap.set(key, rate)
			}
		})

		return Array.from(uniqueMap.values())
	}, [foodRates])

	const monthLabel = useMemo(
		() => getMonthLabel(selectedMonth),
		[selectedMonth]
	)

	const isRefreshing = Boolean(
		schoolState?.loading ||
		stockState?.loading ||
		dailyState?.loading ||
		foodRateState?.loading
	)

	// =================================================
	// LOAD DASHBOARD DATA
	// =================================================

	const loadDashboard = useCallback(() => {
		if (!selectedMonth) return

		dispatch(fetchSchool())
		dispatch(fetchMonthlyStock({ month: selectedMonth }))
		dispatch(fetchDailyEntries({ month: selectedMonth }))
		dispatch(fetchFoodRates())
	}, [dispatch, selectedMonth])

	useEffect(() => {
		loadDashboard()
	}, [loadDashboard])

	// =================================================
	// STOCK SUMMARY
	// =================================================

	const stockSummary = useMemo(
		() =>
			stock.reduce(
				(result, item) => {
					result.opening += Number(item.opening) || 0
					result.received += Number(item.received) || 0
					result.used += Number(item.used) || 0
					result.closing += getClosing(item)

					return result
				},
				{
					opening: 0,
					received: 0,
					used: 0,
					closing: 0
				}
			),
		[stock]
	)

	const totalAvailableStock = stockSummary.opening + stockSummary.received

	// =================================================
	// GROUP STOCK
	// =================================================

	const groupStock = useMemo(
		() =>
			STOCK_GROUPS.map(group => {
				const items = stock.filter(item => item.group === group)

				return {
					group,
					items,
					opening: items.reduce(
						(sum, item) => sum + (Number(item.opening) || 0),
						0
					),
					received: items.reduce(
						(sum, item) => sum + (Number(item.received) || 0),
						0
					),
					used: items.reduce((sum, item) => sum + (Number(item.used) || 0), 0),
					closing: items.reduce((sum, item) => sum + getClosing(item), 0)
				}
			}),
		[stock]
	)

	// =================================================
	// STUDENT SUMMARY
	// =================================================

	const studentSummary = useMemo(
		() => getStudentCounts(dailyEntries),
		[dailyEntries]
	)

	// =================================================
	// RECENT ENTRIES
	// =================================================

	const recentEntries = useMemo(
		() =>
			[...dailyEntries]
				.sort((a, b) => {
					const dateA = new Date(a.date || a.createdAt || 0).getTime()
					const dateB = new Date(b.date || b.createdAt || 0).getTime()

					return dateB - dateA
				})
				.slice(0, 5),
		[dailyEntries]
	)

	return (
		<div className='min-h-full bg-[#f5f7fb]'>
			<div className='mx-auto max-w-375 space-y-7 px-4 py-6 sm:px-6 lg:px-8 lg:py-8'>
				{/* HEADER */}

				<header className='flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between'>
					<div>
						<div className='mb-2 flex items-center gap-2'>
							<span className='h-2 w-2 rounded-full bg-emerald-500' />
							<span className='text-xs font-bold uppercase tracking-[0.18em] text-slate-400'>
								MDM SMART MANAGEMENT SYSTEM
							</span>
						</div>

						<h1 className='text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl'>
							Dashboard
						</h1>

						<p className='mt-2 text-sm leading-6 text-slate-500'>
							Monitor school meals, student beneficiaries and stock activities.
						</p>
					</div>

					<div className='flex flex-wrap items-center gap-3'>
						<div className='flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 shadow-sm'>
							<CalendarDays size={19} className='shrink-0 text-indigo-600' />

							<div>
								<label
									htmlFor='dashboard-month'
									className='mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400'
								>
									Select Month
								</label>

								<input
									id='dashboard-month'
									type='month'
									value={selectedMonth}
									onChange={event => setSelectedMonth(event.target.value)}
									className='w-full min-w-36.25 cursor-pointer border-0 bg-transparent p-0 text-sm font-bold text-slate-700 outline-none focus:ring-0'
								/>
							</div>
						</div>

						<button
							type='button'
							onClick={loadDashboard}
							disabled={isRefreshing}
							className='inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60'
						>
							<RefreshCw
								size={17}
								className={isRefreshing ? 'animate-spin' : ''}
							/>
							{isRefreshing ? 'Refreshing...' : 'Refresh Data'}
						</button>
					</div>
				</header>

				{/* SCHOOL BANNER */}

				<section className='relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-[#4338ca] via-[#3b5bd6] to-[#2563eb] shadow-xl shadow-indigo-200/50'>
					<div className='absolute -right-20 -top-28 -z-10 h-80 w-80 rounded-full bg-white/10' />
					<div className='absolute -bottom-36 right-1/3 -z-10 h-72 w-72 rounded-full bg-blue-300/15' />

					<div className='relative flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:p-9'>
						<div className='flex items-start gap-4'>
							<div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white shadow-lg'>
								<Building2 size={27} />
							</div>

							<div className='min-w-0'>
								<div className='mb-2 flex flex-wrap items-center gap-2'>
									<span className='text-xs font-semibold uppercase tracking-widest text-indigo-100'>
										Current School
									</span>

									{school && (
										<span className='inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-1 text-[10px] font-bold text-emerald-100'>
											<CheckCircle2 size={12} />
											CONNECTED
										</span>
									)}
								</div>

								<h2 className='wrap-break-word text-xl font-extrabold text-white sm:text-2xl lg:text-3xl'>
									{getSchoolName(school)}
								</h2>

								<p className='mt-2 flex flex-wrap items-center gap-2 text-sm text-indigo-100'>
									<MapPin size={15} />
									{school
										? getSchoolLocation(school) || 'School profile connected'
										: 'Complete your school setup to get started.'}
								</p>
							</div>
						</div>

						<Link
							to='/dashboard/school'
							className='inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-md transition hover:-translate-y-0.5 hover:bg-indigo-50'
						>
							{school ? 'View School Profile' : 'Complete School Setup'}
							<ArrowRight size={17} />
						</Link>
					</div>
				</section>

				{/* MONTHLY OVERVIEW */}

				<section className='space-y-4'>
					<SectionHeader
						title='Monthly Overview'
						description={`A quick overview of your school operations for ${monthLabel}.`}
					/>

					<div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
						<StatCard
							title='Closing Stock'
							value={stockSummary.closing}
							formatValue={formatKg}
							unit='kg'
							description='Remaining available stock'
							icon={Package}
							color='emerald'
							trend='Current Balance'
						/>

						<StatCard
							title='Stock Received'
							value={stockSummary.received}
							formatValue={formatKg}
							unit='kg'
							description='Total stock received'
							icon={Activity}
							color='blue'
							trend='Monthly Stock'
						/>

						<StatCard
							title='Stock Used'
							value={stockSummary.used}
							formatValue={formatKg}
							unit='kg'
							description='Beneficiary-based food consumption'
							icon={TrendingDown}
							color='amber'
							trend='Monthly Usage'
						/>

						<StatCard
							title='Daily Entries'
							value={dailyEntries.length}
							unit='records'
							description='Entries recorded this month'
							icon={CalendarDays}
							color='violet'
							trend='Activity Records'
						/>
					</div>
				</section>

				{/* STUDENT OVERVIEW */}

				<section className='space-y-4'>
					<SectionHeader
						title='Student Overview'
						description='Monthly cumulative student counts: total, present and beneficiary.'
					/>

					<div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
						<StudentStatCard
							title='Total Students'
							value={studentSummary.total}
							description='Registered daily student count'
							icon={Users}
							color='blue'
						/>

						<StudentStatCard
							title='Present Students'
							value={studentSummary.present}
							description='Total daily attendance'
							icon={CheckCircle2}
							color='emerald'
						/>

						<StudentStatCard
							title='Beneficiary Students'
							value={studentSummary.beneficiary}
							description='Students receiving meals'
							icon={Utensils}
							color='violet'
						/>
					</div>

					<div className='grid grid-cols-1 gap-5 xl:grid-cols-3'>
						{STUDENT_GROUPS.map(group => (
							<StudentGroupCard
								key={group.key}
								group={studentSummary.groups[group.key]}
							/>
						))}
					</div>
				</section>

				{/* SCHOOL INFORMATION */}

				{school && (
					<section className='space-y-4'>
						<SectionHeader
							title='School Information'
							description='Your registered school details.'
							to='/dashboard/school'
							linkText='View Full Profile'
						/>

						<div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
							<InfoCard
								icon={Building2}
								label='School Name'
								value={getSchoolName(school)}
							/>

							<InfoCard
								icon={Hash}
								label='School Code / UDISE'
								value={school.udise || school.schoolCode || school.kendraNo}
							/>

							<InfoCard
								icon={MapPin}
								label='District / State'
								value={[school.district, school.state]
									.filter(Boolean)
									.join(', ')}
							/>

							<InfoCard
								icon={MapPin}
								label='School Address'
								value={[school.address, school.city, school.pincode]
									.filter(Boolean)
									.join(', ')}
							/>
						</div>
					</section>
				)}

				{/* GROUP-WISE STOCK */}

				<section className='space-y-4'>
					<SectionHeader
						title='Group-wise Stock Management'
						description='Monitor food stock separately for each student group.'
						to='/dashboard/monthly-stock'
						linkText='Manage Stock'
					/>

					<div className='grid grid-cols-1 gap-5 xl:grid-cols-2'>
						{groupStock.map((group, index) => (
							<GroupStockCard key={group.group} group={group} index={index} />
						))}
					</div>
				</section>

				{/* FOOD RATES */}

				<section className='space-y-4'>
					<SectionHeader
						title='Food Rates Configuration'
						description='Configured food quantity per beneficiary, displayed in kilograms.'
						to='/dashboard/food-rates'
						linkText='Manage Food Rates'
					/>

					<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
						<div className='flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6'>
							<div className='flex items-center gap-3'>
								<div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600'>
									<Utensils size={21} />
								</div>
								<div>
									<h3 className='text-sm font-bold text-slate-900'>
										Food Rate Summary
									</h3>
									<p className='mt-1 text-xs text-slate-500'>
										{uniqueFoodRates.length} configured{' '}
										{uniqueFoodRates.length === 1 ? 'rate' : 'rates'} · quantity
										per beneficiary
									</p>
								</div>
							</div>

							<Link
								to='/dashboard/food-rates'
								className='inline-flex min-h-10 w-fit items-center justify-center gap-2 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100'
							>
								Configure Rates
								<ArrowRight size={16} />
							</Link>
						</div>

						{uniqueFoodRates.length > 0 ? (
							<>
								<div className='overflow-x-auto'>
									<table className='w-full min-w-150 text-left'>
										<thead>
											<tr className='bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500'>
												<th className='w-16 px-5 py-4 text-center'>No.</th>
												<th className='px-5 py-4'>Food Item</th>
												<th className='px-5 py-4'>Student Group</th>
												<th className='px-5 py-4 text-right'>
													Rate / Beneficiary
												</th>
											</tr>
										</thead>

										<tbody className='divide-y divide-slate-100'>
											{uniqueFoodRates.slice(0, 8).map((rate, index) => {
												const rateInGrams =
													rate.gram_per_student ??
													rate.gramPerStudent ??
													rate.grams ??
													0

												return (
													<tr
														key={
															rate._id || `${rate.group}-${rate.item}-${index}`
														}
														className='transition-colors hover:bg-slate-50/80'
													>
														<td className='px-5 py-4 text-center text-xs font-semibold tabular-nums text-slate-400'>
															{String(index + 1).padStart(2, '0')}
														</td>
														<td className='px-5 py-4'>
															<div className='flex items-center gap-3'>
																<div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600'>
																	<Utensils size={17} />
																</div>
																<span className='text-sm font-semibold text-slate-800'>
																	{formatLabel(rate.item)}
																</span>
															</div>
														</td>
														<td className='px-5 py-4'>
															<span className='inline-flex rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700'>
																{getGroupName(rate.group)}
															</span>
														</td>
														<td className='px-5 py-4 text-right'>
															<span className='inline-flex min-w-28 items-center justify-center rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 font-mono text-sm font-bold tabular-nums text-emerald-700'>
																{formatFoodRateKg(rateInGrams)} kg
															</span>
														</td>
													</tr>
												)
											})}
										</tbody>
									</table>
								</div>
								{uniqueFoodRates.length > 8 && (
									<div className='border-t border-slate-100 px-5 py-3 text-center text-xs font-medium text-slate-500'>
										Showing 8 of {uniqueFoodRates.length} configured rates.{' '}
										<Link
											to='/dashboard/food-rates'
											className='font-semibold text-indigo-600 hover:text-indigo-700'
										>
											View all rates
										</Link>
									</div>
								)}
							</>
						) : (
							<EmptyState
								loading={foodRateState?.loading}
								icon={Utensils}
								message='No food rates configured yet.'
								link='/dashboard/food-rates'
								linkText='Configure Food Rates'
							/>
						)}
					</div>
				</section>

				{/* RECENT DAILY ENTRIES */}

				<section className='space-y-4'>
					<SectionHeader
						title='Recent Daily Entries'
						description={`Recently recorded attendance and food entries for ${monthLabel}.`}
						to='/dashboard/daily-entry'
						linkText='View All Entries'
					/>

					<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
						<div className='flex items-center gap-3 border-b border-slate-100 p-5'>
							<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600'>
								<ClipboardList size={20} />
							</div>

							<div>
								<h3 className='text-sm font-bold text-slate-900'>
									Daily Activity
								</h3>
								<p className='mt-1 text-xs text-slate-500'>
									Latest five records · {monthLabel}
								</p>
							</div>
						</div>

						{recentEntries.length > 0 ? (
							<div className='divide-y divide-slate-100'>
								{recentEntries.map((entry, index) => (
									<div
										key={entry._id || index}
										className='flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between'
									>
										<div className='flex items-center gap-3'>
											<div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
												<CalendarDays size={19} />
											</div>

											<div>
												<p className='text-sm font-bold text-slate-800'>
													{formatDate(entry.date || entry.createdAt)}
												</p>

												<p className='mt-1 text-xs text-slate-500'>
													{(entry.items || []).length} food item(s) recorded
												</p>
											</div>
										</div>

										<div className='flex items-center gap-2'>
											<span className='inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700'>
												<CheckCircle2 size={13} />
												Recorded
											</span>

											<Link
												to='/dashboard/daily-entry'
												className='flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600'
												aria-label='View daily entries'
											>
												<ArrowRight size={17} />
											</Link>
										</div>
									</div>
								))}
							</div>
						) : (
							<EmptyState
								loading={dailyState?.loading}
								icon={CalendarDays}
								message={`No daily entries found for ${monthLabel}.`}
								link='/dashboard/daily-entry'
								linkText='Create Daily Entry'
							/>
						)}
					</div>
				</section>

				{/* MANAGEMENT MODULES */}

				<section className='space-y-4'>
					<SectionHeader
						title='Management Modules'
						description='Access all important school management sections.'
					/>

					<div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3'>
						{MODULES.map(module => (
							<ModuleCard key={module.to} module={module} />
						))}
					</div>
				</section>

				{/* OVERALL STOCK SUMMARY */}

				<section className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
					<div className='flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6'>
						<div className='flex items-center gap-3'>
							<div className='flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
								<BarChart3 size={22} />
							</div>

							<div>
								<h2 className='text-base font-bold text-slate-900'>
									Overall Stock Summary
								</h2>
								<p className='mt-1 text-xs text-slate-500'>
									Stock movement for {monthLabel}
								</p>
							</div>
						</div>

						<Link
							to='/dashboard/reports'
							className='inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700'
						>
							View Reports
							<ArrowRight size={15} />
						</Link>
					</div>

					<div className='grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-4'>
						<SummaryValue
							label='Opening Stock'
							value={stockSummary.opening}
							color='slate'
						/>

						<SummaryValue
							label='Stock Received'
							value={stockSummary.received}
							color='blue'
						/>

						<SummaryValue
							label='Total Available'
							value={totalAvailableStock}
							color='indigo'
						/>

						<SummaryValue
							label='Closing Stock'
							value={stockSummary.closing}
							color='emerald'
						/>
					</div>

					<div className='mx-5 mb-5 flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500 sm:mx-6'>
						<Package size={15} className='shrink-0 text-indigo-500' />
						Stock quantities are displayed in kilograms (kg). Database values
						remain stored in grams.
					</div>
				</section>

				{/* FOOTER */}

				<footer className='flex flex-col items-center justify-between gap-3 border-t border-slate-200 py-5 text-center sm:flex-row sm:text-left'>
					<div className='flex items-center gap-2'>
						<div className='flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
							<Building2 size={18} />
						</div>

						<div>
							<p className='text-sm font-bold text-slate-700'>
								MDM Smart Management System
							</p>
							<p className='mt-0.5 text-xs text-slate-400'>
								School Operations Dashboard
							</p>
						</div>
					</div>

					<div className='flex items-center gap-2 text-xs font-medium text-slate-400'>
						<CheckCircle2 size={14} className='text-emerald-500' />
						Monthly Overview · {monthLabel}
					</div>
				</footer>
			</div>
		</div>
	)
}

// =====================================================
// SECTION HEADER
// =====================================================

function SectionHeader({ title, description, to, linkText = 'View All' }) {
	return (
		<div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
			<div>
				<h2 className='text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl'>
					{title}
				</h2>
				<p className='mt-1 text-sm leading-5 text-slate-500'>{description}</p>
			</div>

			{to && (
				<Link
					to={to}
					className='inline-flex w-fit shrink-0 items-center gap-2 rounded-lg px-2 py-2 text-sm font-bold text-indigo-600 transition hover:bg-indigo-50'
				>
					{linkText}
					<ArrowRight size={16} />
				</Link>
			)}
		</div>
	)
}

// =====================================================
// STAT CARD
// =====================================================

function StatCard({
	title,
	value,
	unit,
	description,
	icon: Icon,
	color,
	trend,
	formatValue = formatNumber
}) {
	const colors = {
		blue: {
			icon: 'bg-blue-50 text-blue-600',
			dot: 'bg-blue-500',
			border: 'group-hover:border-blue-200'
		},
		emerald: {
			icon: 'bg-emerald-50 text-emerald-600',
			dot: 'bg-emerald-500',
			border: 'group-hover:border-emerald-200'
		},
		amber: {
			icon: 'bg-amber-50 text-amber-600',
			dot: 'bg-amber-500',
			border: 'group-hover:border-amber-200'
		},
		violet: {
			icon: 'bg-violet-50 text-violet-600',
			dot: 'bg-violet-500',
			border: 'group-hover:border-violet-200'
		}
	}

	const theme = colors[color] || colors.blue

	return (
		<div
			className={`group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg ${theme.border}`}
		>
			<div className='flex items-start justify-between gap-3'>
				<div className='min-w-0'>
					<p className='text-sm font-semibold text-slate-500'>{title}</p>

					<div className='mt-3 flex flex-wrap items-baseline gap-1.5'>
						<h3 className='text-2xl font-extrabold tracking-tight text-slate-900'>
							{formatValue(value)}
						</h3>

						{unit && (
							<span className='text-xs font-semibold text-slate-400'>
								{unit}
							</span>
						)}
					</div>

					<p className='mt-2 text-xs text-slate-400'>{description}</p>
				</div>

				<div
					className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-110 ${theme.icon}`}
				>
					<Icon size={23} />
				</div>
			</div>

			<div className='mt-5 flex items-center gap-2 border-t border-slate-100 pt-3'>
				<span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
				<span className='text-[11px] font-semibold text-slate-400'>
					{trend}
				</span>
			</div>
		</div>
	)
}

// =====================================================
// STUDENT STAT CARD
// =====================================================

function StudentStatCard({ title, value, description, icon: Icon, color }) {
	const colors = {
		blue: 'bg-blue-50 text-blue-600',
		emerald: 'bg-emerald-50 text-emerald-600',
		violet: 'bg-violet-50 text-violet-600'
	}

	return (
		<div className='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md'>
			<div className='flex items-start justify-between gap-3'>
				<div>
					<p className='text-sm font-semibold text-slate-500'>{title}</p>
					<h3 className='mt-3 text-3xl font-extrabold tracking-tight text-slate-900'>
						{formatNumber(value)}
					</h3>
					<p className='mt-2 text-xs text-slate-400'>{description}</p>
				</div>

				<div
					className={`flex h-12 w-12 items-center justify-center rounded-2xl ${colors[color] || colors.blue}`}
				>
					<Icon size={23} />
				</div>
			</div>
		</div>
	)
}

// =====================================================
// STUDENT GROUP CARD
// =====================================================

function StudentGroupCard({ group }) {
	const categoryRows = [
		{ label: 'SC', boy: 'sc_boy', girl: 'sc_girl' },
		{ label: 'ST', boy: 'st_boy', girl: 'st_girl' },
		{ label: 'OBC', boy: 'obc_boy', girl: 'obc_girl' },
		{ label: 'Other', boy: 'other_boy', girl: 'other_girl' }
	]

	return (
		<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
			<div className='border-b border-slate-100 p-5'>
				<div className='flex items-center gap-3'>
					<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
						<Users size={20} />
					</div>

					<div>
						<h3 className='text-sm font-extrabold text-slate-900'>
							{group.label}
						</h3>
						<p className='mt-1 text-xs text-slate-500'>
							Student category breakdown
						</p>
					</div>
				</div>
			</div>

			<div className='grid grid-cols-3 gap-2 p-4'>
				<MiniCount label='Total' value={group.total} color='blue' />
				<MiniCount label='Present' value={group.present} color='emerald' />
				<MiniCount
					label='Beneficiary'
					value={group.beneficiary}
					color='violet'
				/>
			</div>

			<div className='overflow-x-auto px-4 pb-4'>
				<table className='w-full min-w-75 text-left'>
					<thead>
						<tr className='border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400'>
							<th className='py-3'>Category</th>
							<th className='py-3 text-right'>Boys</th>
							<th className='py-3 text-right'>Girls</th>
						</tr>
					</thead>

					<tbody className='divide-y divide-slate-100'>
						{categoryRows.map(row => (
							<tr key={row.label}>
								<td className='py-3 text-xs font-semibold text-slate-600'>
									{row.label}
								</td>
								<td className='py-3 text-right text-xs font-bold text-slate-800'>
									{formatNumber(group.beneficiaryCategories[row.boy])}
								</td>
								<td className='py-3 text-right text-xs font-bold text-slate-800'>
									{formatNumber(group.beneficiaryCategories[row.girl])}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<div className='border-t border-slate-100 bg-slate-50 px-5 py-3'>
				<p className='text-[11px] font-medium text-slate-500'>
					Category table shows beneficiary boys and girls.
				</p>
			</div>
		</div>
	)
}

// =====================================================
// MINI COUNT
// =====================================================

function MiniCount({ label, value, color }) {
	const colors = {
		blue: 'bg-blue-50 text-blue-700',
		emerald: 'bg-emerald-50 text-emerald-700',
		violet: 'bg-violet-50 text-violet-700'
	}

	return (
		<div className={`rounded-xl p-3 ${colors[color] || colors.blue}`}>
			<p className='text-[10px] font-semibold'>{label}</p>
			<p className='mt-1 text-lg font-extrabold'>{formatNumber(value)}</p>
		</div>
	)
}

// =====================================================
// INFORMATION CARD
// =====================================================

function InfoCard({ icon: Icon, label, value }) {
	return (
		<div className='flex min-w-0 items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow-md'>
			<div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
				<Icon size={19} />
			</div>

			<div className='min-w-0 flex-1'>
				<p className='text-[11px] font-bold uppercase tracking-wider text-slate-400'>
					{label}
				</p>
				<p className='mt-1 wrap-break-word text-sm font-bold leading-5 text-slate-800'>
					{value || '—'}
				</p>
			</div>
		</div>
	)
}

// =====================================================
// GROUP STOCK CARD
// =====================================================

function GroupStockCard({ group, index }) {
	const isFirst = index === 0

	return (
		<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md'>
			<div className='flex items-center justify-between gap-3 border-b border-slate-100 p-5'>
				<div className='flex items-center gap-3'>
					<div
						className={`flex h-11 w-11 items-center justify-center rounded-xl ${
							isFirst
								? 'bg-indigo-50 text-indigo-600'
								: 'bg-violet-50 text-violet-600'
						}`}
					>
						<Users size={21} />
					</div>

					<div>
						<h3 className='text-sm font-extrabold text-slate-900'>
							{getGroupName(group.group)}
						</h3>
						<p className='mt-1 text-xs text-slate-500'>
							{group.items.length} food items
						</p>
					</div>
				</div>

				<span
					className={`rounded-full px-3 py-1 text-[10px] font-bold ${
						isFirst
							? 'bg-indigo-50 text-indigo-700'
							: 'bg-violet-50 text-violet-700'
					}`}
				>
					GROUP {index + 1}
				</span>
			</div>

			<div className='grid grid-cols-2 gap-3 p-5'>
				<div className='rounded-xl bg-emerald-50 p-4'>
					<p className='text-xs font-semibold text-emerald-700'>
						Closing Stock
					</p>
					<p className='mt-2 text-xl font-extrabold text-emerald-800'>
						{formatKg(group.closing)}
					</p>
					<p className='mt-1 text-[11px] text-emerald-600'>Kilograms (kg)</p>
				</div>

				<div className='rounded-xl bg-amber-50 p-4'>
					<p className='text-xs font-semibold text-amber-700'>Stock Used</p>
					<p className='mt-2 text-xl font-extrabold text-amber-800'>
						{formatKg(group.used)}
					</p>
					<p className='mt-1 text-[11px] text-amber-600'>Kilograms (kg)</p>
				</div>
			</div>

			<div className='px-5 pb-5'>
				<div className='mb-3 flex items-center justify-between'>
					<h4 className='text-xs font-bold uppercase tracking-wider text-slate-400'>
						Item-wise Balance
					</h4>
					<span className='text-[10px] font-semibold text-slate-400'>
						KILOGRAMS (KG)
					</span>
				</div>

				{group.items.length > 0 ? (
					<div className='space-y-1'>
						{group.items.map((item, itemIndex) => (
							<div
								key={item._id || `${group.group}-${item.item}-${itemIndex}`}
								className='flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 transition hover:bg-slate-50'
							>
								<div className='flex items-center gap-2.5'>
									<div className='h-2 w-2 rounded-full bg-indigo-400' />
									<span className='text-sm font-semibold capitalize text-slate-600'>
										{formatLabel(item.item)}
									</span>
								</div>

								<span className='text-sm font-bold tabular-nums text-slate-800'>
									{formatKg(getClosing(item))} kg
								</span>
							</div>
						))}
					</div>
				) : (
					<p className='rounded-xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-400'>
						No stock records available.
					</p>
				)}

				<Link
					to='/dashboard/monthly-stock'
					className='mt-4 flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-xs font-bold text-indigo-600 transition hover:border-indigo-200 hover:bg-indigo-50'
				>
					Manage Group Stock
					<ArrowRight size={15} />
				</Link>
			</div>
		</div>
	)
}

// =====================================================
// MODULE CARD
// =====================================================

function ModuleCard({ module }) {
	const Icon = module.icon

	const colors = {
		blue: 'bg-blue-50 text-blue-600',
		emerald: 'bg-emerald-50 text-emerald-600',
		amber: 'bg-amber-50 text-amber-600',
		violet: 'bg-violet-50 text-violet-600',
		rose: 'bg-rose-50 text-rose-600'
	}

	return (
		<Link
			to={module.to}
			className='group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg'
		>
			<div className='flex items-center justify-between'>
				<div
					className={`flex h-12 w-12 items-center justify-center rounded-2xl ${colors[module.color]} transition group-hover:scale-105`}
				>
					<Icon size={23} />
				</div>

				<span className='text-xs font-extrabold tracking-wider text-slate-300'>
					{module.number}
				</span>
			</div>

			<div className='mt-5 flex items-center justify-between gap-3'>
				<h3 className='text-base font-extrabold text-slate-900'>
					{module.title}
				</h3>
				<ArrowRight
					size={18}
					className='shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-600'
				/>
			</div>

			<p className='mt-2 text-sm leading-6 text-slate-500'>
				{module.description}
			</p>
		</Link>
	)
}

// =====================================================
// EMPTY STATE
// =====================================================

function EmptyState({ loading, icon: Icon, message, link, linkText }) {
	if (loading) {
		return (
			<div className='flex items-center justify-center gap-2 px-5 py-12 text-sm font-medium text-slate-500'>
				<RefreshCw size={17} className='animate-spin text-indigo-600' />
				Loading data...
			</div>
		)
	}

	return (
		<div className='flex flex-col items-center px-5 py-12 text-center'>
			<div className='flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400'>
				<Icon size={25} />
			</div>

			<p className='mt-4 text-sm font-medium text-slate-500'>{message}</p>

			<Link
				to={link}
				className='mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-4 py-2.5 text-sm font-bold text-indigo-600 transition hover:bg-indigo-100'
			>
				{linkText}
				<ArrowRight size={15} />
			</Link>
		</div>
	)
}

// =====================================================
// STOCK SUMMARY VALUE
// =====================================================

function SummaryValue({ label, value, color }) {
	const colors = {
		slate: 'bg-slate-50 text-slate-800',
		blue: 'bg-blue-50 text-blue-800',
		indigo: 'bg-indigo-50 text-indigo-800',
		emerald: 'bg-emerald-50 text-emerald-800'
	}

	return (
		<div className={`rounded-xl p-4 ${colors[color] || colors.slate}`}>
			<p className='text-xs font-semibold opacity-70'>{label}</p>
			<p className='mt-3 text-2xl font-extrabold tracking-tight'>
				{formatKg(value)}
				<span className='ml-1 text-xs font-semibold opacity-60'>kg</span>
			</p>
		</div>
	)
}
	