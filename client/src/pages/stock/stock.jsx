import {
	Boxes,
	CalendarDays,
	CheckCircle2,
	ClipboardList,
	Edit3,
	Lock,
	Package,
	RefreshCw,
	Save,
	Search,
	TrendingDown,
	TrendingUp,
	X
} from 'lucide-react'

import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'

import Button from '../../components/common/Button'

import {
	clearSelectedItem,
	clearStockMessages,
	fetchCurrentStock,
	fetchItemStock,
	fetchMonthlyStock,
	fetchMonthlyStockReport,
	saveMonthlyStock
} from '../../features/stock/stockSlice'

// =====================================================
// CONSTANTS
// =====================================================

const GROUPS = [
	{
		value: 'balvatika_1_5',
		label: 'Balvatika + Class 1–5'
	},
	{
		value: '6_8',
		label: 'Class 6–8'
	}
]

const ITEMS = ['wheat', 'rice', 'dal', 'oil', 'chana']

const LABELS = {
	wheat: 'Wheat',
	rice: 'Rice',
	dal: 'Dal',
	oil: 'Oil',
	chana: 'Chana'
}

const ICONS = {
	wheat: 'W',
	rice: 'R',
	dal: 'D',
	oil: 'O',
	chana: 'C'
}

const emptyForm = () =>
	Object.fromEntries(
		ITEMS.map(item => [
			item,
			{
				opening: '',
				received: '',
				used: 0
			}
		])
	)

const getLocalMonth = () => {
	const date = new Date()
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')

	return `${year}-${month}`
}

const gramsToKg = value => Number(value || 0) / 1000

const kgToGrams = value => Math.round(Number(value || 0) * 1000)

const formatKg = value =>
	Number(value || 0).toLocaleString('en-IN', {
		minimumFractionDigits: 3,
		maximumFractionDigits: 3
	})

const gramsToKgInput = value => gramsToKg(value).toFixed(3)

const formatMonth = value => {
	if (!value) return ''

	const [year, month] = value.split('-')

	return new Date(Number(year), Number(month) - 1).toLocaleDateString('en-IN', {
		month: 'long',
		year: 'numeric'
	})
}

const getStockValue = (value, fallback = 0) => {
	const number = Number(value)

	return Number.isFinite(number) ? number : fallback
}

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function MonthlyStock() {
	const dispatch = useDispatch()

	const {
		items: stockItems = [],
		currentStock = [],
		selectedItem,
		report,
		loading,
		saving,
		currentLoading,
		itemLoading,
		reportLoading,
		error,
		success
	} = useSelector(state => state.stock)

	const [month, setMonth] = useState(getLocalMonth)
	const [group, setGroup] = useState(GROUPS[0].value)
	const [form, setForm] = useState(emptyForm)

	const [activeTab, setActiveTab] = useState('manage')
	const [selectedFood, setSelectedFood] = useState('')
	const [formError, setFormError] = useState('')
	const [isEditing, setIsEditing] = useState(true)

	const currentGroup = GROUPS.find(item => item.value === group) || GROUPS[0]

	const isBusy = loading || saving

	// =====================================================
	// FETCH MONTHLY STOCK
	// =====================================================

	useEffect(() => {
		dispatch(clearStockMessages())

		dispatch(fetchMonthlyStock({ month, group }))
		dispatch(fetchCurrentStock({ month, group }))
	}, [month, group, dispatch])

	// =====================================================
	// LOAD DATABASE VALUES INTO FORM
	// =====================================================

	useEffect(() => {
		const next = emptyForm()

		stockItems.forEach(row => {
			if (!next[row.item]) return

			next[row.item] = {
				opening: gramsToKgInput(row.opening),
				received: gramsToKgInput(row.received),
				used: gramsToKg(row.used)
			}
		})

		setForm(next)
		setIsEditing(stockItems.length === 0)
		setFormError('')
	}, [stockItems])

	// =====================================================
	// CALCULATED STOCK ROWS
	// =====================================================

	const calculatedRows = useMemo(() => {
		return ITEMS.map(item => {
			const data = form[item] || {}

			const opening = getStockValue(data.opening)
			const received = getStockValue(data.received)
			const used = getStockValue(data.used)

			const total = opening + received
			const closing = total - used

			return {
				item,
				opening,
				received,
				total,
				used,
				closing
			}
		})
	}, [form])

	// =====================================================
	// SUMMARY
	// =====================================================

	const summary = useMemo(() => {
		return calculatedRows.reduce(
			(result, row) => {
				result.opening += row.opening
				result.received += row.received
				result.total += row.total
				result.used += row.used
				result.closing += row.closing

				return result
			},
			{
				opening: 0,
				received: 0,
				total: 0,
				used: 0,
				closing: 0
			}
		)
	}, [calculatedRows])

	const hasNegativeClosing = calculatedRows.some(row => row.closing < -0.000001)

	const invalidInput = ITEMS.some(item => {
		const opening = form[item]?.opening
		const received = form[item]?.received

		return [opening, received].some(value => {
			if (value === '' || value === null || value === undefined) {
				return false
			}

			return !Number.isFinite(Number(value)) || Number(value) < 0
		})
	})

	const hasUnsavedChanges = useMemo(() => {
		if (!isEditing) return false

		if (stockItems.length === 0) {
			return ITEMS.some(item => {
				return form[item]?.opening !== '' || form[item]?.received !== ''
			})
		}

		return ITEMS.some(item => {
			const saved = stockItems.find(row => row.item === item)

			const savedOpening = gramsToKg(saved?.opening)
			const savedReceived = gramsToKg(saved?.received)

			return (
				getStockValue(form[item]?.opening) !== savedOpening ||
				getStockValue(form[item]?.received) !== savedReceived
			)
		})
	}, [form, stockItems, isEditing])

	// =====================================================
	// INPUT CHANGE
	// =====================================================

	const handleChange = (item, field, value) => {
		if (value !== '' && (!/^\d*\.?\d{0,3}$/.test(value) || Number(value) < 0)) {
			return
		}

		setFormError('')
		dispatch(clearStockMessages())

		setForm(previous => ({
			...previous,
			[item]: {
				...previous[item],
				[field]: value
			}
		}))
	}

	// =====================================================
	// EDIT STOCK
	// =====================================================

	const handleEdit = () => {
		setIsEditing(true)
		setFormError('')
		dispatch(clearStockMessages())
	}

	// =====================================================
	// CANCEL EDIT
	// =====================================================

	const handleCancelEdit = () => {
		const next = emptyForm()

		stockItems.forEach(row => {
			if (!next[row.item]) return

			next[row.item] = {
				opening: gramsToKgInput(row.opening),
				received: gramsToKgInput(row.received),
				used: gramsToKg(row.used)
			}
		})

		setForm(next)
		setFormError('')
		setIsEditing(false)
		dispatch(clearStockMessages())
	}

	// =====================================================
	// SAVE / UPDATE MONTHLY STOCK
	// =====================================================

	const handleSave = async event => {
		event.preventDefault()

		setFormError('')
		dispatch(clearStockMessages())

		if (!month) {
			setFormError('Please select a month.')
			return
		}

		if (!isEditing) {
			setFormError('Please click Edit Stock before updating.')
			return
		}

		if (invalidInput) {
			setFormError('Enter valid non-negative stock quantities.')
			return
		}

		if (hasNegativeClosing) {
			setFormError('Total stock cannot be less than already consumed stock.')
			return
		}

		const payload = {
			month,
			group,
			items: calculatedRows.map(row => ({
				item: row.item,
				opening: kgToGrams(row.opening),
				received: kgToGrams(row.received)
			}))
		}

		try {
			await dispatch(saveMonthlyStock(payload)).unwrap()

			setIsEditing(false)

			await Promise.all([
				dispatch(fetchMonthlyStock({ month, group })).unwrap(),
				dispatch(fetchCurrentStock({ month, group })).unwrap()
			])
		} catch (err) {
			console.error('Monthly stock save failed:', err)
			setFormError(
				typeof err === 'string'
					? err
					: err?.message || 'Unable to save monthly stock.'
			)
		}
	}

	// =====================================================
	// REFRESH
	// =====================================================

	const handleRefresh = async () => {
		dispatch(clearStockMessages())
		setFormError('')

		try {
			const requests = [
				dispatch(fetchMonthlyStock({ month, group })).unwrap(),
				dispatch(fetchCurrentStock({ month, group })).unwrap()
			]

			if (activeTab === 'report') {
				requests.push(dispatch(fetchMonthlyStockReport(month)).unwrap())
			}

			await Promise.all(requests)
		} catch (err) {
			console.error('Stock refresh failed:', err)
		}
	}

	// =====================================================
	// CURRENT STOCK
	// =====================================================

	const handleCurrentStock = () => {
		dispatch(fetchCurrentStock({ month, group }))
	}

	// =====================================================
	// ITEM DETAILS
	// =====================================================

	const handleItemDetails = item => {
		setSelectedFood(item)
		dispatch(clearSelectedItem())

		dispatch(
			fetchItemStock({
				item,
				month,
				group
			})
		)
	}

	const closeItemDetails = () => {
		setSelectedFood('')
		dispatch(clearSelectedItem())
	}

	// =====================================================
	// MONTHLY REPORT
	// =====================================================

	const handleReport = () => {
		setActiveTab('report')
		dispatch(clearStockMessages())
		dispatch(fetchMonthlyStockReport(month))
	}

	// =====================================================
	// TAB CHANGE
	// =====================================================

	const changeTab = tab => {
		setActiveTab(tab)
		dispatch(clearStockMessages())

		if (tab === 'current') {
			handleCurrentStock()
		}

		if (tab === 'report') {
			dispatch(fetchMonthlyStockReport(month))
		}
	}

	// =====================================================
	// RENDER
	// =====================================================

	return (
		<div className='min-h-screen bg-slate-50'>
			<div className='mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8'>
				{/* HEADER */}

				<div className='relative overflow-hidden rounded-3xl bg-linear-to-br from-indigo-600 via-indigo-600 to-blue-700 p-6 text-white shadow-lg sm:p-8'>
					<div className='absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10' />
					<div className='absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-white/5' />

					<div className='relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between'>
						<div className='flex items-center gap-4'>
							<div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15'>
								<Package size={28} />
							</div>

							<div>
								<h1 className='text-2xl font-bold sm:text-3xl'>
									Monthly Stock Management
								</h1>

								<p className='mt-2 max-w-2xl text-sm leading-6 text-indigo-100'>
									Manage monthly food inventory, track consumption, monitor
									stock balances and view detailed reports.
								</p>
							</div>
						</div>

						<button
							type='button'
							onClick={handleRefresh}
							disabled={loading || currentLoading || saving}
							className='inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-50'
						>
							<RefreshCw
								size={17}
								className={loading || currentLoading ? 'animate-spin' : ''}
							/>
							Refresh Data
						</button>
					</div>
				</div>

				{/* FILTERS */}

				<div className='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'>
					<div className='mb-5'>
						<h2 className='font-bold text-slate-900'>Stock Period & Group</h2>

						<p className='mt-1 text-sm text-slate-500'>
							Select the month and student group to manage inventory.
						</p>
					</div>

					<div className='grid gap-5 md:grid-cols-2'>
						<div>
							<label
								htmlFor='stock-month'
								className='mb-2 block text-sm font-semibold text-slate-700'
							>
								Select Month
							</label>

							<div className='relative'>
								<CalendarDays
									size={18}
									className='absolute left-3 top-1/2 -translate-y-1/2 text-slate-400'
								/>

								<input
									id='stock-month'
									type='month'
									value={month}
									onChange={event => setMonth(event.target.value)}
									className='h-12 w-full rounded-xl border border-slate-300 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'
								/>
							</div>
						</div>

						<div>
							<label
								htmlFor='stock-group'
								className='mb-2 block text-sm font-semibold text-slate-700'
							>
								Student Group
							</label>

							<select
								id='stock-group'
								value={group}
								onChange={event => setGroup(event.target.value)}
								className='h-12 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'
							>
								{GROUPS.map(item => (
									<option key={item.value} value={item.value}>
										{item.label}
									</option>
								))}
							</select>
						</div>
					</div>

					<div className='mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4'>
						<span className='rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700'>
							{currentGroup.label}
						</span>

						<span className='rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600'>
							{formatMonth(month)}
						</span>

						<span className='rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600'>
							5 Food Items
						</span>
					</div>
				</div>

				{/* ALERTS */}

				{(error || formError) && (
					<Alert type='error' message={formError || error} />
				)}

				{success && <Alert type='success' message={success} />}

				{/* TABS */}

				<div className='flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm'>
					<TabButton
						active={activeTab === 'manage'}
						onClick={() => changeTab('manage')}
						icon={<Boxes size={16} />}
					>
						Manage Stock
					</TabButton>

					<TabButton
						active={activeTab === 'current'}
						onClick={() => changeTab('current')}
						icon={<Package size={16} />}
					>
						Current Stock
					</TabButton>

					<TabButton
						active={activeTab === 'report'}
						onClick={handleReport}
						icon={<ClipboardList size={16} />}
					>
						Monthly Report
					</TabButton>
				</div>

				{/* =========================================
				    MANAGE STOCK TAB
				========================================= */}

				{activeTab === 'manage' && (
					<>
						{/* SUMMARY CARDS */}

						<div className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5'>
							<SummaryCard
								label='Opening Stock'
								value={summary.opening}
								icon={<Package size={19} />}
								color='indigo'
							/>

							<SummaryCard
								label='Received Stock'
								value={summary.received}
								icon={<TrendingUp size={19} />}
								color='emerald'
							/>

							<SummaryCard
								label='Total Stock'
								value={summary.total}
								icon={<Boxes size={19} />}
								color='blue'
							/>

							<SummaryCard
								label='Consumed Stock'
								value={summary.used}
								icon={<TrendingDown size={19} />}
								color='orange'
							/>

							<SummaryCard
								label='Closing Stock'
								value={summary.closing}
								icon={<Package size={19} />}
								color={summary.closing < 0 ? 'red' : 'violet'}
							/>
						</div>

						{/* STOCK FORM */}

						<form
							onSubmit={handleSave}
							className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'
						>
							<div className='flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between'>
								<div>
									<h2 className='text-lg font-bold text-slate-900'>
										Monthly Stock Details
									</h2>

									<p className='mt-1 text-sm text-slate-500'>
										{currentGroup.label} · {formatMonth(month)}
									</p>
									<p className='mt-2 text-xs font-medium text-indigo-600'>
										Enter Opening and Received quantities in kg (example:
										125.500).
									</p>
								</div>

								<div className='flex flex-wrap items-center gap-2'>
									<span className='inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600'>
										<Package size={15} />5 Food Items
									</span>

									<span
										className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${
											isEditing
												? 'bg-amber-50 text-amber-700'
												: 'bg-emerald-50 text-emerald-700'
										}`}
									>
										{isEditing ? <Edit3 size={14} /> : <Lock size={14} />}

										{isEditing ? 'Editing Enabled' : 'Read Only'}
									</span>
								</div>
							</div>

							{loading ? (
								<LoadingState text='Loading monthly stock...' />
							) : (
								<>
									<div className='overflow-x-auto'>
										<table className='w-full min-w-225'>
											<thead className='bg-slate-50'>
												<tr>
													{[
														'Food Item',
														'Opening (kg)',
														'Received (kg)',
														'Total (kg)',
														'Used (kg)',
														'Closing (kg)',
														'Details'
													].map(label => (
														<th
															key={label}
															className='px-4 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500'
														>
															{label}
														</th>
													))}
												</tr>
											</thead>

											<tbody className='divide-y divide-slate-100'>
												{calculatedRows.map(row => (
													<tr
														key={row.item}
														className='transition hover:bg-slate-50'
													>
														<td className='px-4 py-4'>
															<div className='flex items-center gap-3'>
																<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-600'>
																	{ICONS[row.item]}
																</div>

																<span className='text-sm font-bold text-slate-800'>
																	{LABELS[row.item]}
																</span>
															</div>
														</td>

														<td className='px-4 py-4'>
															<StockInput
																value={form[row.item]?.opening ?? ''}
																label={`${LABELS[row.item]} opening stock`}
																disabled={!isEditing || saving}
																onChange={value =>
																	handleChange(row.item, 'opening', value)
																}
															/>
														</td>

														<td className='px-4 py-4'>
															<StockInput
																value={form[row.item]?.received ?? ''}
																label={`${LABELS[row.item]} received stock`}
																disabled={!isEditing || saving}
																onChange={value =>
																	handleChange(row.item, 'received', value)
																}
															/>
														</td>

														<td className='px-4 py-4'>
															<ValuePill value={row.total} color='blue' />
														</td>

														<td className='px-4 py-4'>
															<ValuePill value={row.used} color='orange' />
														</td>

														<td className='px-4 py-4'>
															<ValuePill
																value={row.closing}
																color={row.closing < 0 ? 'red' : 'emerald'}
															/>
														</td>

														<td className='px-4 py-4'>
															<button
																type='button'
																onClick={() => handleItemDetails(row.item)}
																className='inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100'
															>
																<Search size={14} />
																View
															</button>
														</td>
													</tr>
												))}
											</tbody>

											<tfoot className='border-t-2 border-slate-200 bg-slate-50'>
												<tr>
													<td className='px-4 py-4 text-sm font-bold text-slate-900'>
														Grand Total
													</td>

													<td className='px-4 py-4 text-sm font-bold'>
														{formatKg(summary.opening)}
													</td>

													<td className='px-4 py-4 text-sm font-bold'>
														{formatKg(summary.received)}
													</td>

													<td className='px-4 py-4 text-sm font-bold text-blue-700'>
														{formatKg(summary.total)}
													</td>

													<td className='px-4 py-4 text-sm font-bold text-orange-700'>
														{formatKg(summary.used)}
													</td>

													<td className='px-4 py-4 text-sm font-bold text-emerald-700'>
														{formatKg(summary.closing)}
													</td>

													<td />
												</tr>
											</tfoot>
										</table>
									</div>

									{/* CALCULATION INFORMATION */}

									<div className='border-t border-slate-100 bg-indigo-50/50 p-5'>
										<div className='flex flex-col gap-3 sm:flex-row sm:items-start'>
											<div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm'>
												<CheckCircle2 size={20} />
											</div>

											<div>
												<p className='text-sm font-bold text-slate-900'>
													Stock Calculation
												</p>

												<p className='mt-1 text-sm text-slate-600'>
													Total Stock = Opening Stock + Received Stock
												</p>

												<p className='text-sm text-slate-600'>
													Closing Stock = Total Stock − Used Stock
												</p>

												<p className='mt-2 text-xs leading-5 text-indigo-700'>
													Used quantities are calculated through Daily Entry
													using beneficiary counts and configured food rates.
												</p>
											</div>
										</div>
									</div>

									{/* EDIT / SAVE ACTIONS */}

									<div className='flex flex-col gap-4 border-t border-slate-100 bg-white p-5 sm:flex-row sm:items-center sm:justify-between'>
										<div>
											<p className='text-sm font-semibold text-slate-800'>
												{hasUnsavedChanges
													? 'You have unsaved stock changes'
													: isEditing
														? 'Ready to enter stock quantities'
														: 'Stock is currently protected'}
											</p>

											<p className='mt-1 text-xs text-slate-500'>
												{isEditing
													? 'Update opening and received quantities, then save.'
													: 'Click Edit Stock to modify the saved quantities.'}
											</p>
										</div>

										<div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
											{isEditing ? (
												<>
													{stockItems.length > 0 && (
														<button
															type='button'
															onClick={handleCancelEdit}
															disabled={saving}
															className='inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50'
														>
															<X size={16} />
															Cancel
														</button>
													)}

													<div className='sm:w-44'>
														<Button
															type='submit'
															loading={saving}
															disabled={
																saving ||
																loading ||
																hasNegativeClosing ||
																invalidInput ||
																!month
															}
															className='w-full'
														>
															<Save size={16} />
															{stockItems.length > 0
																? 'Update Stock'
																: 'Save Stock'}
														</Button>
													</div>
												</>
											) : (
												<button
													type='button'
													onClick={handleEdit}
													className='inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700'
												>
													<Edit3 size={17} />
													Edit Stock
												</button>
											)}
										</div>
									</div>
								</>
							)}
						</form>
					</>
				)}

				{/* =========================================
				    CURRENT STOCK TAB
				========================================= */}

				{activeTab === 'current' && (
					<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
						<div className='flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between'>
							<div>
								<h2 className='text-lg font-bold text-slate-900'>
									Current Stock Balance
								</h2>

								<p className='mt-1 text-sm text-slate-500'>
									Live stock quantities for {currentGroup.label} in{' '}
									{formatMonth(month)}.
								</p>
							</div>

							<button
								type='button'
								onClick={handleCurrentStock}
								disabled={currentLoading}
								className='inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50'
							>
								<RefreshCw
									size={15}
									className={currentLoading ? 'animate-spin' : ''}
								/>
								Refresh Balance
							</button>
						</div>

						{currentLoading ? (
							<LoadingState text='Loading current stock...' />
						) : currentStock.length === 0 ? (
							<EmptyState text='No stock records found for this month and group.' />
						) : (
							<StockTable rows={currentStock} />
						)}
					</div>
				)}

				{/* =========================================
				    MONTHLY REPORT TAB
				========================================= */}

				{activeTab === 'report' && (
					<div className='space-y-6'>
						<div className='flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between'>
							<div>
								<h2 className='text-lg font-bold text-slate-900'>
									Monthly Stock Report
								</h2>

								<p className='mt-1 text-sm text-slate-500'>
									Group-wise and combined stock summary for {formatMonth(month)}
									.
								</p>
							</div>

							<button
								type='button'
								onClick={() => dispatch(fetchMonthlyStockReport(month))}
								disabled={reportLoading}
								className='inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50'
							>
								<RefreshCw
									size={15}
									className={reportLoading ? 'animate-spin' : ''}
								/>
								Reload Report
							</button>
						</div>

						{reportLoading ? (
							<LoadingState text='Generating monthly report...' />
						) : report ? (
							<>
								<div className='grid gap-5 lg:grid-cols-2'>
									<ReportGroup
										title='Balvatika + Class 1–5'
										data={report.groups?.balvatika_1_5}
									/>

									<ReportGroup
										title='Class 6–8'
										data={report.groups?.['6_8']}
									/>
								</div>

								<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
									<div className='border-b border-slate-100 p-5'>
										<div className='flex items-center gap-3'>
											<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
												<Boxes size={20} />
											</div>

											<div>
												<h3 className='font-bold text-slate-900'>
													Combined Item-wise Report
												</h3>

												<p className='mt-1 text-sm text-slate-500'>
													Total quantities from both stock groups.
												</p>
											</div>
										</div>
									</div>

									<StockTable rows={report.total?.items || []} />
								</div>

								<div className='overflow-hidden rounded-2xl border border-indigo-100 bg-indigo-50'>
									<div className='border-b border-indigo-100 p-5'>
										<h3 className='font-bold text-indigo-900'>
											Overall Stock Summary
										</h3>

										<p className='mt-1 text-sm text-indigo-700'>
											Combined stock quantities for both groups.
										</p>
									</div>

									<SummaryGrid summary={report.total?.summary} />
								</div>
							</>
						) : (
							<EmptyState text='No monthly report data available. Please reload the report.' />
						)}
					</div>
				)}

				{/* =========================================
				    ITEM DETAILS MODAL
				========================================= */}

				{selectedFood && (
					<div
						className='fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm'
						onClick={closeItemDetails}
					>
						<div
							role='dialog'
							aria-modal='true'
							aria-label={`${LABELS[selectedFood]} stock details`}
							className='w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl'
							onClick={event => event.stopPropagation()}
						>
							<div className='flex items-center justify-between border-b border-slate-100 p-5'>
								<div>
									<div className='flex items-center gap-2'>
										<div className='flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-600'>
											{ICONS[selectedFood]}
										</div>

										<h2 className='font-bold text-slate-900'>
											{LABELS[selectedFood]} Stock Details
										</h2>
									</div>

									<p className='mt-2 text-xs text-slate-500'>
										{currentGroup.label} · {formatMonth(month)}
									</p>
								</div>

								<button
									type='button'
									onClick={closeItemDetails}
									className='rounded-lg p-2 text-slate-500 transition hover:bg-slate-100'
									aria-label='Close item details'
								>
									<X size={19} />
								</button>
							</div>

							<div className='p-5'>
								{itemLoading ? (
									<LoadingState text='Loading item details...' />
								) : selectedItem ? (
									<div className='grid grid-cols-2 gap-3'>
										<DetailValue
											label='Opening Stock'
											value={selectedItem.opening}
										/>

										<DetailValue
											label='Received Stock'
											value={selectedItem.received}
										/>

										<DetailValue
											label='Total Stock'
											value={selectedItem.total}
										/>

										<DetailValue label='Used Stock' value={selectedItem.used} />

										<DetailValue
											label='Closing Stock'
											value={selectedItem.closing}
										/>

										<DetailValue
											label='Measurement Unit'
											value='Kilograms (kg)'
										/>
									</div>
								) : (
									<EmptyState text='No stock details found.' />
								)}
							</div>
						</div>
					</div>
				)}
			</div>
		</div>
	)
}

// =====================================================
// REUSABLE COMPONENTS
// =====================================================

function TabButton({ active, onClick, icon, children }) {
	return (
		<button
			type='button'
			onClick={onClick}
			className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
				active
					? 'bg-indigo-600 text-white shadow-sm'
					: 'text-slate-600 hover:bg-slate-100'
			}`}
		>
			{icon}
			{children}
		</button>
	)
}

function Alert({ type, message }) {
	const isSuccess = type === 'success'

	return (
		<div
			className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
				isSuccess
					? 'border-emerald-200 bg-emerald-50 text-emerald-700'
					: 'border-red-200 bg-red-50 text-red-700'
			}`}
		>
			{isSuccess ? (
				<CheckCircle2 size={19} className='shrink-0' />
			) : (
				<X size={19} className='shrink-0' />
			)}

			<div className='min-w-0'>
				<p className='font-semibold'>
					{isSuccess ? 'Operation Successful' : 'Something Went Wrong'}
				</p>

				<p className='mt-1 wrap-break-word'>{message}</p>
			</div>
		</div>
	)
}

function SummaryCard({ label, value, icon, color }) {
	const colors = {
		indigo: 'bg-indigo-50 text-indigo-700',
		emerald: 'bg-emerald-50 text-emerald-700',
		blue: 'bg-blue-50 text-blue-700',
		orange: 'bg-orange-50 text-orange-700',
		red: 'bg-red-50 text-red-700',
		violet: 'bg-violet-50 text-violet-700'
	}

	return (
		<div className='rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md'>
			<div
				className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${colors[color]}`}
			>
				{icon}
			</div>

			<p className='text-xs font-semibold text-slate-500'>{label}</p>

			<p className='mt-2 wrap-break-word text-lg font-bold text-slate-900'>
				{formatKg(value)} kg
			</p>
		</div>
	)
}

function StockInput({ value, onChange, label, disabled = false }) {
	const inputId = `stock-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

	return (
		<div className='w-36'>
			<div
				className={`group relative flex h-12 items-center overflow-hidden rounded-xl border bg-white transition-all ${
					disabled
						? 'border-slate-200 bg-slate-50'
						: 'border-slate-300 shadow-sm hover:border-indigo-300 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100'
				}`}
			>
				<input
					id={inputId}
					type='text'
					inputMode='decimal'
					autoComplete='off'
					maxLength={12}
					value={value}
					disabled={disabled}
					onChange={event => onChange(event.target.value)}
					placeholder='0.000'
					aria-label={label}
					className='h-full min-w-0 flex-1 bg-transparent px-3 text-right text-base font-bold tabular-nums text-slate-800 outline-none placeholder:font-medium placeholder:text-slate-300 disabled:cursor-not-allowed disabled:text-slate-400'
				/>
				<span
					className={`mr-2 inline-flex h-7 min-w-9 items-center justify-center rounded-lg px-2 text-xs font-bold ${disabled ? 'bg-slate-100 text-slate-400' : 'bg-indigo-50 text-indigo-700'}`}
				>
					kg
				</span>
			</div>
			<p className='mt-1 text-[10px] font-medium text-slate-400'>
				Up to 3 decimals
			</p>
		</div>
	)
}

function ValuePill({ value, color }) {
	const colors = {
		blue: 'bg-blue-50 text-blue-700',
		orange: 'bg-orange-50 text-orange-700',
		emerald: 'bg-emerald-50 text-emerald-700',
		red: 'bg-red-50 text-red-700'
	}

	return (
		<span
			className={`inline-flex min-w-24 justify-center rounded-lg px-3 py-2 text-xs font-bold ${colors[color]}`}
		>
			{formatKg(value)} kg
		</span>
	)
}

function LoadingState({ text }) {
	return (
		<div className='flex min-h-52 flex-col items-center justify-center gap-3 p-6 text-center'>
			<RefreshCw size={27} className='animate-spin text-indigo-600' />

			<p className='text-sm font-medium text-slate-500'>{text}</p>
		</div>
	)
}

function EmptyState({ text }) {
	return (
		<div className='p-10 text-center'>
			<div className='mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100'>
				<Package size={28} className='text-slate-400' />
			</div>

			<p className='mt-3 text-sm font-medium text-slate-500'>{text}</p>
		</div>
	)
}

function StockTable({ rows = [] }) {
	if (!rows.length) {
		return <EmptyState text='No stock records available.' />
	}

	return (
		<div className='overflow-x-auto'>
			<table className='w-full min-w-170'>
				<thead className='bg-slate-50'>
					<tr>
						{[
							'Food Item',
							'Opening (kg)',
							'Received (kg)',
							'Total (kg)',
							'Used (kg)',
							'Closing (kg)'
						].map(label => (
							<th
								key={label}
								className='px-4 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500'
							>
								{label}
							</th>
						))}
					</tr>
				</thead>

				<tbody className='divide-y divide-slate-100'>
					{rows.map((row, index) => (
						<tr
							key={row._id || `${row.item}-${index}`}
							className='transition hover:bg-slate-50'
						>
							<td className='px-4 py-4 text-sm font-bold text-slate-800'>
								<div className='flex items-center gap-3'>
									<div className='flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 font-bold text-indigo-600'>
										{ICONS[row.item] || <Package size={16} />}
									</div>

									{LABELS[row.item] || row.item}
								</div>
							</td>

							<td className='px-4 py-4 text-sm text-slate-600'>
								{formatKg(gramsToKg(row.opening))}
							</td>

							<td className='px-4 py-4 text-sm text-slate-600'>
								{formatKg(gramsToKg(row.received))}
							</td>

							<td className='px-4 py-4 text-sm font-semibold text-blue-700'>
								{formatKg(gramsToKg(row.total))}
							</td>

							<td className='px-4 py-4 text-sm font-semibold text-orange-700'>
								{formatKg(gramsToKg(row.used))}
							</td>

							<td className='px-4 py-4 text-sm font-semibold text-emerald-700'>
								{formatKg(gramsToKg(row.closing))}
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}

function ReportGroup({ title, data }) {
	return (
		<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
			<div className='border-b border-slate-100 p-5'>
				<div className='flex items-center gap-3'>
					<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
						<Package size={20} />
					</div>

					<div>
						<h3 className='font-bold text-slate-900'>{title}</h3>

						<p className='mt-1 text-xs text-slate-500'>
							Group-wise monthly stock summary
						</p>
					</div>
				</div>
			</div>

			{data ? (
				<>
					<SummaryGrid summary={data.summary} />

					<div className='border-t border-slate-100'>
						<StockTable rows={data.items || []} />
					</div>
				</>
			) : (
				<EmptyState text='No stock data for this group.' />
			)}
		</div>
	)
}

function SummaryGrid({ summary = {} }) {
	const fields = [
		['Opening', summary.opening],
		['Received', summary.received],
		['Total', summary.total],
		['Used', summary.used],
		['Closing', summary.closing]
	]

	return (
		<div className='grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 lg:grid-cols-5'>
			{fields.map(([label, value]) => (
				<div
					key={label}
					className='rounded-xl border border-slate-100 bg-slate-50 p-3'
				>
					<p className='text-xs font-medium text-slate-500'>{label}</p>

					<p className='mt-2 wrap-break-word text-sm font-bold text-slate-800'>
						{formatKg(gramsToKg(value))} kg
					</p>
				</div>
			))}
		</div>
	)
}

function DetailValue({ label, value }) {
	return (
		<div className='rounded-xl border border-slate-100 bg-slate-50 p-4'>
			<p className='text-xs font-medium text-slate-500'>{label}</p>

			<p className='mt-2 wrap-break-word text-base font-bold text-slate-900'>
				{typeof value === 'number'
					? `${formatKg(gramsToKg(value))} kg`
					: (value ?? '—')}
			</p>
		</div>
	)
}
