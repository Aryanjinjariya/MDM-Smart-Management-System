import {
	Check,
	CheckCircle2,
	Eye,
	Flame,
	Info,
	Package,
	RefreshCw,
	Save,
	Scale,
	Sparkles
} from 'lucide-react'

import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'

import Button from '../../components/common/Button'

import {
	clearFoodRateError,
	fetchFoodRates,
	saveFoodRatesBulk,
	updateFoodRate
} from '../../features/foodRates/foodRatesSlice'

// =========================================================
// CONSTANTS
// =========================================================

const ITEMS = ['wheat', 'rice', 'dal', 'oil', 'chana']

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

const ITEM_LABELS = {
	wheat: 'Wheat',
	rice: 'Rice',
	dal: 'Dal',
	oil: 'Oil',
	chana: 'Chana'
}

const ITEM_DESCRIPTIONS = {
	wheat: 'Wheat / grain quantity',
	rice: 'Rice quantity',
	dal: 'Dal / pulse quantity',
	oil: 'Cooking oil quantity',
	chana: 'Chana / gram quantity'
}

const ITEM_ICONS = {
	wheat: 'W',
	rice: 'R',
	dal: 'D',
	oil: 'O',
	chana: 'C'
}

const EMPTY_VALUES = {
	wheat: '',
	rice: '',
	dal: '',
	oil: '',
	chana: ''
}

// =========================================================
// UNIT CONVERSION
// Database: grams
// UI: kilograms
// =========================================================

const gramsToKg = grams => Number(grams || 0) / 1000

const kgToGrams = kg => Number(kg || 0) * 1000

const formatKg = value => {
	const number = Number(value)

	return Number.isFinite(number) ? number.toFixed(3) : '0.000'
}

const formatNumber = value =>
	Number(value || 0).toLocaleString('en-IN', {
		minimumFractionDigits: 3,
		maximumFractionDigits: 3
	})

// =========================================================
// VALIDATION
// =========================================================

const isValidRate = value => {
	if (value === '' || value === undefined || value === null) {
		return false
	}

	const number = Number(value)

	if (!Number.isFinite(number) || number < 0) {
		return false
	}

	const decimalPart = String(value).split('.')[1]

	return !decimalPart || decimalPart.length <= 3
}

const getRate = (rates, item) => rates.find(rate => rate.item === item)

const getErrorMessage = error =>
	typeof error === 'string'
		? error
		: error?.message || 'Something went wrong. Please try again.'

// =========================================================
// COMPONENT
// =========================================================

export default function FoodRates() {
	const dispatch = useDispatch()

	const {
		items = [],
		loading = false,
		saving = false,
		updating = false,
		error
	} = useSelector(state => state.foodRates || {})

	const [group, setGroup] = useState(GROUPS[0].value)
	const [values, setValues] = useState(EMPTY_VALUES)
	const [success, setSuccess] = useState('')
	const [localError, setLocalError] = useState('')
	const [previewOpen, setPreviewOpen] = useState(true)
	const [editingItem, setEditingItem] = useState(null)
	const [updatingItem, setUpdatingItem] = useState(null)
	const [editOriginalValue, setEditOriginalValue] = useState('')

	const busy = loading || saving || updating || updatingItem !== null

	// =====================================================
	// FETCH FOOD RATES
	// =====================================================

	useEffect(() => {
		dispatch(clearFoodRateError())

		setSuccess('')
		setLocalError('')
		setValues(EMPTY_VALUES)
		setEditingItem(null)
		setUpdatingItem(null)
		setEditOriginalValue('')

		dispatch(fetchFoodRates({ group }))
	}, [group, dispatch])

	// =====================================================
	// LOAD DATABASE VALUES
	// Database grams -> UI kilograms
	// =====================================================

	useEffect(() => {
		const nextValues = { ...EMPTY_VALUES }

		items
			.filter(rate => rate.group === group)
			.forEach(rate => {
				if (ITEMS.includes(rate.item)) {
					nextValues[rate.item] = formatKg(gramsToKg(rate.gram_per_student))
				}
			})

		setValues(nextValues)
	}, [items, group])

	// =====================================================
	// CURRENT GROUP RATES
	// =====================================================

	const currentRates = useMemo(
		() => items.filter(rate => rate.group === group),
		[items, group]
	)

	const configuredCount = ITEMS.filter(item =>
		currentRates.some(rate => rate.item === item)
	).length

	const configuredPercentage = Math.round(
		(configuredCount / ITEMS.length) * 100
	)

	const selectedGroup = GROUPS.find(item => item.value === group)?.label || ''

	// =====================================================
	// PREVIEW
	// All preview values are in kilograms
	// =====================================================

	const previewItems = useMemo(
		() =>
			ITEMS.map(item => {
				const value = values[item]
				const valid = isValidRate(value)

				return {
					item,
					label: ITEM_LABELS[item],
					value: valid ? Number(value) : null,
					valid
				}
			}),
		[values]
	)

	const previewTotal = previewItems.reduce(
		(total, item) => total + (item.valid ? item.value : 0),
		0
	)

	const enteredCount = previewItems.filter(item => item.valid).length

	// =====================================================
	// UNSAVED CHANGES
	// Compare UI kg values with saved DB values converted to kg
	// =====================================================

	const hasUnsavedChanges = useMemo(
		() =>
			ITEMS.some(item => {
				const savedRate = getRate(currentRates, item)

				const savedValue = savedRate
					? Number(formatKg(gramsToKg(savedRate.gram_per_student)))
					: null

				const currentValue =
					values[item] === '' || values[item] === undefined
						? null
						: Number(values[item])

				return currentValue !== savedValue
			}),
		[values, currentRates]
	)

	// =====================================================
	// INPUT CHANGE
	// =====================================================

	const handleChange = (item, value) => {
		setSuccess('')
		setLocalError('')

		dispatch(clearFoodRateError())

		if (value === '') {
			setValues(prev => ({
				...prev,
				[item]: ''
			}))
			return
		}

		if (!/^\d*\.?\d{0,3}$/.test(value)) return

		const number = Number(value)

		if (!Number.isFinite(number) || number < 0) return

		setValues(prev => ({
			...prev,
			[item]: value
		}))
	}

	// =====================================================
	// INDIVIDUAL EDIT
	// =====================================================

	const handleEdit = item => {
		const savedRate = getRate(currentRates, item)

		if (!savedRate) return

		const savedValue = formatKg(gramsToKg(savedRate.gram_per_student))

		setEditOriginalValue(savedValue)

		setValues(prev => ({
			...prev,
			[item]: savedValue
		}))

		setEditingItem(item)
		setSuccess('')
		setLocalError('')

		dispatch(clearFoodRateError())
	}

	const handleCancelEdit = item => {
		setValues(prev => ({
			...prev,
			[item]: editOriginalValue
		}))

		setEditingItem(null)
		setEditOriginalValue('')
		setLocalError('')
	}

	// =====================================================
	// UPDATE INDIVIDUAL RATE
	// UI kilograms -> Database grams
	// =====================================================

	const handleUpdateItem = async item => {
		const rawValue = values[item]

		if (!isValidRate(rawValue)) {
			setLocalError(
				`Enter a valid kg rate for ${ITEM_LABELS[item]} with a maximum of 3 decimal places.`
			)
			return
		}

		const kgValue = Number(Number(rawValue).toFixed(3))
		const gramsValue = kgToGrams(kgValue)

		setSuccess('')
		setLocalError('')
		dispatch(clearFoodRateError())

		setUpdatingItem(item)

		try {
			await dispatch(
				updateFoodRate({
					group,
					item,
					gram_per_student: gramsValue
				})
			).unwrap()

			await dispatch(fetchFoodRates({ group })).unwrap()

			setEditingItem(null)
			setEditOriginalValue('')

			setSuccess(`${ITEM_LABELS[item]} rate updated successfully.`)
		} catch (err) {
			setLocalError(getErrorMessage(err))
			console.error(`Unable to update ${item} rate:`, err)
		} finally {
			setUpdatingItem(null)
		}
	}

	// =====================================================
	// SAVE ALL RATES
	// UI kilograms -> Database grams
	// =====================================================

	const handleSave = async () => {
		setSuccess('')
		setLocalError('')
		dispatch(clearFoodRateError())

		if (editingItem !== null) {
			setLocalError('Please finish or cancel the individual edit first.')
			return
		}

		const invalidItem = ITEMS.find(item => !isValidRate(values[item]))

		if (invalidItem) {
			setLocalError(
				`Please enter a valid kg rate for ${ITEM_LABELS[invalidItem]} (maximum 3 decimal places).`
			)
			return
		}

		const payload = {
			group,
			items: ITEMS.map(item => ({
				item,
				gram_per_student: kgToGrams(Number(Number(values[item]).toFixed(3)))
			}))
		}

		try {
			await dispatch(saveFoodRatesBulk(payload)).unwrap()

			await dispatch(fetchFoodRates({ group })).unwrap()

			setSuccess('All food rates have been saved successfully in the database.')
		} catch (err) {
			setLocalError(getErrorMessage(err))
			console.error('Food rate save failed:', err)
		}
	}

	// =====================================================
	// RELOAD
	// =====================================================

	const handleReload = async () => {
		setSuccess('')
		setLocalError('')
		dispatch(clearFoodRateError())

		try {
			setEditingItem(null)
			setEditOriginalValue('')

			await dispatch(fetchFoodRates({ group })).unwrap()
		} catch (err) {
			setLocalError(getErrorMessage(err))
			console.error('Unable to reload food rates:', err)
		}
	}

	// =====================================================
	// UI
	// =====================================================

	return (
		<section className='min-h-full bg-slate-50 px-4 py-5 sm:px-6 lg:px-8'>
			<div className='mx-auto max-w-7xl space-y-6'>
				{/* HEADER */}

				<div className='relative overflow-hidden rounded-3xl bg-linear-to-br from-indigo-600 via-indigo-600 to-blue-700 p-6 text-white shadow-lg sm:p-8'>
					<div className='absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10' />
					<div className='absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-white/5' />

					<div className='relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between'>
						<div className='max-w-2xl'>
							<div className='mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15'>
								<Scale size={25} />
							</div>

							<h1 className='text-2xl font-bold sm:text-3xl'>
								Food Rates Management
							</h1>

							<p className='mt-2 text-sm leading-6 text-indigo-100 sm:text-base'>
								Configure food consumption quantities in kilograms per
								beneficiary for each student group. Preview your rates before
								saving.
							</p>
						</div>

						<div className='flex flex-col gap-3 sm:flex-row'>
							<button
								type='button'
								onClick={handleReload}
								disabled={busy}
								className='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-50'
							>
								<RefreshCw
									size={18}
									className={loading ? 'animate-spin' : ''}
								/>
								Reload
							</button>

							<div className='min-w-45'>
								<Button
									type='button'
									onClick={handleSave}
									loading={saving}
									disabled={busy || editingItem !== null}
									className='bg-white text-indigo-700! shadow-none hover:bg-indigo-50'
								>
									<Save size={17} />
									Save All Rates
								</Button>
							</div>
						</div>
					</div>
				</div>

				{/* GROUP SELECTOR */}

				<div className='rounded-2xl border border-slate-200 bg-white p-2 shadow-sm'>
					<div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
						{GROUPS.map(item => {
							const active = group === item.value

							return (
								<button
									type='button'
									key={item.value}
									onClick={() => setGroup(item.value)}
									disabled={busy}
									className={`relative flex min-h-13 items-center justify-center rounded-xl px-4 text-sm font-semibold transition ${
										active
											? 'bg-indigo-600 text-white shadow-md'
											: 'text-slate-600 hover:bg-slate-50'
									}`}
								>
									{active && <Check size={17} className='mr-2' />}
									{item.label}
								</button>
							)
						})}
					</div>
				</div>

				{/* ALERTS */}

				{(error || localError) && (
					<div className='flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700'>
						<Info size={19} className='mt-0.5 shrink-0' />
						<div>
							<p className='font-semibold'>Unable to complete the operation</p>
							<p className='mt-1'>{localError || error}</p>
						</div>
					</div>
				)}

				{success && (
					<div className='flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700'>
						<CheckCircle2 size={20} className='shrink-0' />
						<div>
							<p className='font-semibold'>Saved successfully</p>
							<p>{success}</p>
						</div>
					</div>
				)}

				{/* SUMMARY */}

				<div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
					<div className='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'>
						<div className='flex items-center justify-between'>
							<div>
								<p className='text-xs font-semibold uppercase tracking-wider text-slate-500'>
									Saved Rates
								</p>
								<p className='mt-2 text-3xl font-bold text-slate-900'>
									{configuredCount}
									<span className='text-sm text-slate-400'>
										{' '}
										/ {ITEMS.length}
									</span>
								</p>
							</div>
							<Package size={26} className='text-indigo-600' />
						</div>

						<div className='mt-4 h-2 overflow-hidden rounded-full bg-slate-100'>
							<div
								className='h-full rounded-full bg-indigo-600 transition-all'
								style={{ width: `${configuredPercentage}%` }}
							/>
						</div>

						<p className='mt-2 text-xs text-slate-500'>
							{configuredPercentage}% configured in database
						</p>
					</div>

					<div className='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'>
						<p className='text-xs font-semibold uppercase tracking-wider text-slate-500'>
							Selected Student Group
						</p>
						<p className='mt-3 text-lg font-bold text-slate-900'>
							{selectedGroup}
						</p>
						<p className='mt-2 text-xs text-slate-500'>
							Currently editing this group's food rates
						</p>
					</div>

					<div className='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'>
						<p className='text-xs font-semibold uppercase tracking-wider text-slate-500'>
							Form Status
						</p>
						<p
							className={`mt-3 text-lg font-bold ${
								hasUnsavedChanges ? 'text-amber-600' : 'text-emerald-600'
							}`}
						>
							{hasUnsavedChanges ? 'Unsaved Changes' : 'Up to Date'}
						</p>
						<p className='mt-2 text-xs text-slate-500'>
							{hasUnsavedChanges
								? 'Save your changes to update MongoDB.'
								: 'Form matches the currently loaded saved rates.'}
						</p>
					</div>
				</div>

				{/* RATE INPUTS */}

				<div>
					<div className='mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
						<div>
							<div className='flex items-center gap-2'>
								<Flame size={19} className='text-indigo-600' />
								<h2 className='text-lg font-bold text-slate-900'>
									Consumption Rates
								</h2>
							</div>

							<p className='mt-1 text-sm text-slate-500'>
								Enter the food quantity required for one beneficiary.
							</p>
						</div>

						<div className='flex items-center gap-2 text-xs font-medium text-slate-500'>
							<Scale size={15} />
							Unit: kg / beneficiary
						</div>
					</div>

					{loading ? (
						<div className='rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center'>
							<RefreshCw
								size={28}
								className='mx-auto animate-spin text-indigo-600'
							/>
							<p className='mt-4 font-semibold text-slate-800'>
								Loading food rates...
							</p>
							<p className='mt-1 text-sm text-slate-500'>
								Fetching saved values from the database.
							</p>
						</div>
					) : (
						<div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3'>
							{ITEMS.map(item => {
								const hasValue = values[item] !== ''
								const isSaved = currentRates.some(rate => rate.item === item)

								return (
									<div
										key={item}
										className='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md'
									>
										<div className='flex items-center justify-between'>
											<div className='flex items-center gap-3'>
												<div className='flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-lg font-bold text-indigo-600'>
													{ITEM_ICONS[item]}
												</div>

												<div>
													<h3 className='font-bold text-slate-900'>
														{ITEM_LABELS[item]}
													</h3>
													<p className='text-xs text-slate-500'>
														{ITEM_DESCRIPTIONS[item]}
													</p>
												</div>
											</div>

											{hasValue && (
												<CheckCircle2 size={20} className='text-emerald-600' />
											)}
										</div>

										<div className='mt-5'>
											<label
												htmlFor={`food-rate-${item}`}
												className='mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500'
											>
												Kilograms per beneficiary
											</label>

											<div className='relative'>
												<input
													id={`food-rate-${item}`}
													type='text'
													inputMode='decimal'
													value={values[item] ?? ''}
													onChange={event =>
														handleChange(item, event.target.value)
													}
													placeholder='0.000'
													disabled={
														saving ||
														updatingItem !== null ||
														(isSaved && editingItem !== item)
													}
													className='h-14 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 pr-14 text-lg font-bold tabular-nums text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400'
												/>

												<span className='absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl border-l border-slate-200 bg-slate-100 text-sm font-bold text-slate-500'>
													kg
												</span>
											</div>

											<p className='mt-2 text-[11px] text-slate-400'>
												Maximum 3 decimal places (1 g precision)
											</p>
										</div>

										<div className='mt-3 flex justify-between text-xs'>
											<span className='text-slate-400'>Consumption unit</span>
											<span
												className={
													hasValue
														? 'font-semibold text-emerald-600'
														: 'font-semibold text-amber-600'
												}
											>
												{hasValue ? 'Entered' : 'Not entered'}
											</span>
										</div>

										{isSaved && (
											<div className='mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4'>
												{editingItem === item ? (
													<>
														<button
															type='button'
															onClick={() => handleUpdateItem(item)}
															disabled={updatingItem === item || saving}
															className='inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60'
														>
															{updatingItem === item ? (
																<RefreshCw size={16} className='animate-spin' />
															) : (
																<Save size={16} />
															)}
															{updatingItem === item ? 'Updating...' : 'Update'}
														</button>

														<button
															type='button'
															onClick={() => handleCancelEdit(item)}
															disabled={updatingItem === item}
															className='inline-flex min-h-10 flex-1 items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50'
														>
															Cancel
														</button>
													</>
												) : (
													<button
														type='button'
														onClick={() => handleEdit(item)}
														disabled={busy || editingItem !== null}
														className='inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50'
													>
														<Info size={16} />
														Edit Rate
													</button>
												)}
											</div>
										)}
									</div>
								)
							})}
						</div>
					)}
				</div>

				{/* LIVE PREVIEW */}

				<div className='overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm'>
					<div className='flex flex-col gap-3 border-b border-slate-100 bg-indigo-50/60 p-5 sm:flex-row sm:items-center sm:justify-between'>
						<div className='flex items-center gap-3'>
							<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm'>
								<Eye size={20} />
							</div>

							<div>
								<h2 className='font-bold text-slate-900'>
									Live Food Rates Preview
								</h2>
								<p className='text-xs text-slate-500'>
									Preview updates automatically as you enter values.
								</p>
							</div>
						</div>

						<button
							type='button'
							onClick={() => setPreviewOpen(prev => !prev)}
							className='rounded-lg border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50'
						>
							{previewOpen ? 'Hide Preview' : 'Show Preview'}
						</button>
					</div>

					{previewOpen && (
						<div className='p-5'>
							<div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
								<div>
									<p className='text-xs font-semibold uppercase tracking-wide text-slate-500'>
										Student Group
									</p>
									<p className='mt-1 font-bold text-slate-900'>
										{selectedGroup}
									</p>
								</div>

								<div className='rounded-xl bg-indigo-50 px-4 py-3'>
									<p className='text-xs text-indigo-600'>Entered Items</p>
									<p className='text-xl font-bold text-indigo-700'>
										{enteredCount} / {ITEMS.length}
									</p>
								</div>
							</div>

							<div className='overflow-x-auto rounded-xl border border-slate-200'>
								<table className='w-full min-w-112.5 text-sm'>
									<thead className='bg-slate-50 text-left text-xs uppercase text-slate-500'>
										<tr>
											<th className='px-4 py-3'>Food Item</th>
											<th className='px-4 py-3 text-right'>KG / Beneficiary</th>
											<th className='px-4 py-3 text-center'>Status</th>
										</tr>
									</thead>

									<tbody className='divide-y divide-slate-100'>
										{previewItems.map(item => (
											<tr key={item.item}>
												<td className='px-4 py-3 font-semibold text-slate-800'>
													{item.label}
												</td>

												<td className='px-4 py-3 text-right font-bold tabular-nums text-slate-900'>
													{item.valid ? `${formatKg(item.value)} kg` : '—'}
												</td>

												<td className='px-4 py-3 text-center'>
													<span
														className={`rounded-full px-3 py-1 text-xs font-semibold ${
															item.valid
																? 'bg-emerald-50 text-emerald-700'
																: 'bg-amber-50 text-amber-700'
														}`}
													>
														{item.valid ? 'Ready' : 'Pending'}
													</span>
												</td>
											</tr>
										))}
									</tbody>

									<tfoot className='bg-indigo-50'>
										<tr>
											<td className='px-4 py-3 font-bold text-slate-900'>
												Total
											</td>

											<td className='px-4 py-3 text-right font-bold tabular-nums text-indigo-700'>
												{formatNumber(previewTotal)} kg
											</td>

											<td className='px-4 py-3 text-center text-xs font-semibold text-indigo-700'>
												Per beneficiary
											</td>
										</tr>
									</tfoot>
								</table>
							</div>

							<p className='mt-3 text-xs leading-5 text-slate-500'>
								This preview shows the total food quantity in kilograms per
								beneficiary across the selected food items. Values are saved
								only after you click Save All Rates.
							</p>
						</div>
					)}
				</div>

				{/* SAVE ACTION */}

				<div className='sticky bottom-4 z-20'>
					<div className='flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-5'>
						<div className='flex items-center gap-3'>
							<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
								<Sparkles size={19} />
							</div>

							<div>
								<p className='text-sm font-semibold text-slate-900'>
									{hasUnsavedChanges
										? 'You have unsaved changes'
										: 'Rates are up to date'}
								</p>

								<p className='text-xs text-slate-500'>
									Save your rates to update MongoDB.
								</p>
							</div>
						</div>

						<div className='sm:w-52'>
							<Button
								type='button'
								onClick={handleSave}
								loading={saving}
								disabled={busy || editingItem !== null}
							>
								<Save size={17} />
								Save All Rates
							</Button>
						</div>
					</div>
				</div>

				{/* INFORMATION */}

				<div className='flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-5'>
					<Info size={20} className='mt-0.5 shrink-0 text-indigo-600' />

					<div>
						<h3 className='text-sm font-bold text-slate-900'>
							How these rates are used
						</h3>

						<p className='mt-1 text-sm leading-6 text-slate-600'>
							Food rates are entered and displayed in kilograms per beneficiary.
							Before saving, the application converts kilograms into grams.
							Daily Entry continues to calculate food consumption in grams based
							on the number of beneficiaries and deducts the calculated quantity
							from monthly stock.
						</p>

						<p className='mt-2 text-xs font-medium text-indigo-700'>
							Calculation: Beneficiaries × KG per beneficiary = Total
							consumption in kg. The backend converts and processes the
							equivalent quantity in grams.
						</p>
					</div>
				</div>
			</div>
		</section>
	)
}
