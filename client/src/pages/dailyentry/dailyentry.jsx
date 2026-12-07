import {
	CalendarDays,
	Check,
	CheckCircle2,
	ChevronDown,
	ClipboardCheck,
	Package,
	Pencil,
	Plus,
	RefreshCw,
	Trash2,
	Users,
	Utensils,
	X
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'

import Button from '../../components/common/Button'
import DataTable from '../../components/common/DataTable'

import {
	createDailyEntry,
	deleteDailyEntry,
	fetchDailyEntries,
	fetchMonthlyEnrollment,
	saveMonthlyEnrollment,
	selectEnrollmentError,
	selectEnrollmentIsExisting,
	selectEnrollmentLoading,
	selectEnrollmentSaving,
	selectMonthlyEnrollment,
	updateDailyEntry
} from '../../features/dailyEntry/dailyEntrySlice'

// =====================================================
// CONSTANTS
// =====================================================

const FOOD_ITEMS = [
	{ value: 'wheat', label: 'Wheat' },
	{ value: 'rice', label: 'Rice' },
	{ value: 'dal', label: 'Dal' },
	{ value: 'oil', label: 'Oil' },
	{ value: 'chana', label: 'Chana' }
]

const ENTRY_GROUPS = [
	{
		value: 'balvatika',
		label: 'Balvatika',
		stockGroup: 'balvatika_1_5'
	},
	{
		value: 'class1_5',
		label: 'Class 1–5',
		stockGroup: 'balvatika_1_5'
	},
	{
		value: 'class6_8',
		label: 'Class 6–8',
		stockGroup: '6_8'
	}
]

const CATEGORY_FIELDS = [
	['sc_boy', 'SC Boys'],
	['sc_girl', 'SC Girls'],
	['st_boy', 'ST Boys'],
	['st_girl', 'ST Girls'],
	['obc_boy', 'OBC Boys'],
	['obc_girl', 'OBC Girls'],
	['other_boy', 'Other Boys'],
	['other_girl', 'Other Girls']
]

// =====================================================
// HELPERS
// =====================================================

const getLocalDate = () => {
	const date = new Date()

	return [
		date.getFullYear(),
		String(date.getMonth() + 1).padStart(2, '0'),
		String(date.getDate()).padStart(2, '0')
	].join('-')
}

const createCategory = () =>
	Object.fromEntries(CATEGORY_FIELDS.map(([field]) => [field, 0]))

const createEnrollmentForm = () => ({
	balvatika_total: createCategory(),
	class1_5_total: createCategory(),
	class6_8_total: createCategory()
})

const createInitialForm = () => ({
	date: getLocalDate(),

	balvatika_total: createCategory(),
	balvatika_present: createCategory(),
	balvatika_beneficiary: createCategory(),

	class1_5_total: createCategory(),
	class1_5_present: createCategory(),
	class1_5_beneficiary: createCategory(),

	class6_8_total: createCategory(),
	class6_8_present: createCategory(),
	class6_8_beneficiary: createCategory(),

	items: []
})

const normalizeCategory = category => {
	const result = {}

	CATEGORY_FIELDS.forEach(([field]) => {
		const value = Number(category?.[field] ?? 0)

		result[field] = Number.isFinite(value) && value >= 0 ? value : 0
	})

	return result
}

const normalizeEnrollment = enrollment => ({
	balvatika_total: normalizeCategory(enrollment?.balvatika_total),
	class1_5_total: normalizeCategory(enrollment?.class1_5_total),
	class6_8_total: normalizeCategory(enrollment?.class6_8_total)
})

const getCategoryTotal = category =>
	CATEGORY_FIELDS.reduce(
		(sum, [field]) => sum + Number(category?.[field] || 0),
		0
	)

const getGroupLabel = value =>
	ENTRY_GROUPS.find(group => group.value === value)?.label || value

const getFoodLabel = value =>
	FOOD_ITEMS.find(item => item.value === value)?.label || value

const formatDate = value => {
	if (!value) return '-'

	const date = new Date(value)

	if (Number.isNaN(date.getTime())) return '-'

	return date.toLocaleDateString('en-IN', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric'
	})
}

const getEntryGroupTotal = (entry, group, type) => {
	const category = entry?.[`${group}_${type}`]

	if (!category) return 0

	if (category.total !== undefined && category.total !== null) {
		return Number(category.total) || 0
	}

	return getCategoryTotal(category)
}

const normalizeEntry = entry => ({
	date: entry.date ? String(entry.date).slice(0, 10) : getLocalDate(),

	balvatika_total: normalizeCategory(entry.balvatika_total),
	balvatika_present: normalizeCategory(entry.balvatika_present),
	balvatika_beneficiary: normalizeCategory(entry.balvatika_beneficiary),

	class1_5_total: normalizeCategory(entry.class1_5_total),
	class1_5_present: normalizeCategory(entry.class1_5_present),
	class1_5_beneficiary: normalizeCategory(entry.class1_5_beneficiary),

	class6_8_total: normalizeCategory(entry.class6_8_total),
	class6_8_present: normalizeCategory(entry.class6_8_present),
	class6_8_beneficiary: normalizeCategory(entry.class6_8_beneficiary),

	items: Array.isArray(entry.items)
		? entry.items.map(item => ({
				entry_group: item.entry_group,
				stock_group:
					item.stock_group ||
					ENTRY_GROUPS.find(group => group.value === item.entry_group)
						?.stockGroup,
				item: item.item
			}))
		: []
})

// =====================================================
// DAILY API PAYLOAD
// =====================================================

const preparePayload = form => ({
	date: form.date,

	// Registered totals are maintained separately
	// in the MonthlyEnrollment collection.

	balvatika_present: normalizeCategory(form.balvatika_present),
	balvatika_beneficiary: normalizeCategory(form.balvatika_beneficiary),

	class1_5_present: normalizeCategory(form.class1_5_present),
	class1_5_beneficiary: normalizeCategory(form.class1_5_beneficiary),

	class6_8_present: normalizeCategory(form.class6_8_present),
	class6_8_beneficiary: normalizeCategory(form.class6_8_beneficiary),

	// Backend calculates consumption using beneficiaries
	// and the configured food rate.
	items: form.items.map(({ entry_group, item }) => ({
		entry_group,
		item
	}))
})

// =====================================================
// REUSABLE STYLES
// =====================================================

const inputClass =
	'h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'

const selectClass =
	'h-11 w-full appearance-none rounded-xl border border-slate-300 bg-white px-3.5 pr-10 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'

// =====================================================
// COMPONENT
// =====================================================

export default function DailyEntry() {
	const dispatch = useDispatch()

	const {
		items: entries = [],
		loading = false,
		saving = false,
		updating = false,
		deleting = false,
		error
	} = useSelector(state => state.dailyEntry || {})

	const enrollment = useSelector(selectMonthlyEnrollment)
	const enrollmentLoading = useSelector(selectEnrollmentLoading)
	const enrollmentSaving = useSelector(selectEnrollmentSaving)
	const enrollmentError = useSelector(selectEnrollmentError)
	const enrollmentIsExisting = useSelector(selectEnrollmentIsExisting)

	const [form, setForm] = useState(createInitialForm)
	const [enrollmentForm, setEnrollmentForm] = useState(createEnrollmentForm)

	const [selectedGroup, setSelectedGroup] = useState('balvatika')
	const [selectedItem, setSelectedItem] = useState('rice')

	const [validationError, setValidationError] = useState('')
	const [enrollmentValidationError, setEnrollmentValidationError] = useState('')

	const [editingId, setEditingId] = useState(null)

	const isEditing = Boolean(editingId)
	const isSubmitting = saving || updating

	const selectedMonth = form.date?.slice(0, 7)

	// =====================================================
	// FETCH MONTHLY ENTRIES AND REGISTRATION
	// =====================================================

	useEffect(() => {
		if (!selectedMonth) return

		dispatch(fetchDailyEntries({ month: selectedMonth }))
		dispatch(fetchMonthlyEnrollment(selectedMonth))
	}, [dispatch, selectedMonth])

	// =====================================================
	// LOAD MONTHLY REGISTRATION INTO FORM
	// =====================================================

	useEffect(() => {
		if (enrollment) {
			setEnrollmentForm(normalizeEnrollment(enrollment))
		} else {
			setEnrollmentForm(createEnrollmentForm())
		}

		setEnrollmentValidationError('')
	}, [enrollment, selectedMonth])

	// =====================================================
	// FORM RESET
	// =====================================================

	const resetForm = () => {
		setForm(createInitialForm())
		setSelectedGroup('balvatika')
		setSelectedItem('rice')
		setEditingId(null)
		setValidationError('')
	}

	// =====================================================
	// DAILY INPUT HANDLER
	// =====================================================

	const updateCategory = (categoryName, field, value) => {
		if (value !== '' && !/^\d+$/.test(value)) return

		setForm(prev => ({
			...prev,
			[categoryName]: {
				...prev[categoryName],
				[field]: value === '' ? '' : Number(value)
			}
		}))

		setValidationError('')
	}

	// =====================================================
	// MONTHLY REGISTRATION INPUT HANDLER
	// =====================================================

	const updateEnrollmentCategory = (categoryName, field, value) => {
		if (value !== '' && !/^\d+$/.test(value)) return

		setEnrollmentForm(prev => ({
			...prev,
			[categoryName]: {
				...prev[categoryName],
				[field]: value === '' ? '' : Number(value)
			}
		}))

		setEnrollmentValidationError('')
	}

	// =====================================================
	// VALIDATE MONTHLY REGISTRATION
	// =====================================================

	const validateEnrollment = () => {
		for (const group of ENTRY_GROUPS) {
			const category = enrollmentForm[`${group.value}_total`]

			for (const [field, label] of CATEGORY_FIELDS) {
				const value = Number(category?.[field] ?? 0)

				if (!Number.isInteger(value) || value < 0) {
					return `${group.label}: ${label} must be a valid non-negative whole number.`
				}
			}
		}

		return ''
	}

	// =====================================================
	// SAVE / EDIT MONTHLY REGISTRATION
	// =====================================================

	const handleSaveEnrollment = async () => {
		setEnrollmentValidationError('')

		if (!selectedMonth) {
			setEnrollmentValidationError('Please select a valid month.')
			return
		}

		if (enrollmentLoading) {
			setEnrollmentValidationError('Please wait until registration is loaded.')
			return
		}

		const validation = validateEnrollment()

		if (validation) {
			setEnrollmentValidationError(validation)
			return
		}

		const payload = {
			month: selectedMonth,
			balvatika_total: normalizeCategory(enrollmentForm.balvatika_total),
			class1_5_total: normalizeCategory(enrollmentForm.class1_5_total),
			class6_8_total: normalizeCategory(enrollmentForm.class6_8_total)
		}

		try {
			await dispatch(saveMonthlyEnrollment(payload)).unwrap()

			setEnrollmentValidationError('')

			// Backend synchronizes registered totals
			// in existing daily entries after an edit.
			await dispatch(fetchDailyEntries({ month: selectedMonth }))
		} catch (error) {
			setEnrollmentValidationError(
				typeof error === 'string'
					? error
					: 'Unable to save monthly registration.'
			)
		}
	}

	// =====================================================
	// FOOD ITEM HANDLERS
	// =====================================================

	const addFoodItem = () => {
		setValidationError('')

		const exists = form.items.some(
			item => item.entry_group === selectedGroup && item.item === selectedItem
		)

		if (exists) {
			setValidationError(
				'This food item is already selected for this student group.'
			)
			return
		}

		const group = ENTRY_GROUPS.find(item => item.value === selectedGroup)

		if (!group) return

		setForm(prev => ({
			...prev,
			items: [
				...prev.items,
				{
					entry_group: selectedGroup,
					stock_group: group.stockGroup,
					item: selectedItem
				}
			]
		}))
	}

	const removeFoodItem = index => {
		setForm(prev => ({
			...prev,
			items: prev.items.filter((_, i) => i !== index)
		}))
	}

	// =====================================================
	// ATTENDANCE VALIDATION
	// =====================================================

	const validateAttendance = () => {
		for (const group of ENTRY_GROUPS) {
			const registered = enrollmentForm[`${group.value}_total`]
			const present = form[`${group.value}_present`]
			const beneficiary = form[`${group.value}_beneficiary`]

			for (const [field, label] of CATEGORY_FIELDS) {
				const total = Number(registered?.[field] ?? 0)
				const attended = Number(present?.[field] ?? 0)
				const beneficiaries = Number(beneficiary?.[field] ?? 0)

				const values = [total, attended, beneficiaries]

				if (values.some(value => !Number.isInteger(value) || value < 0)) {
					return `${group.label}: ${label} must contain valid non-negative whole numbers.`
				}

				if (attended > total) {
					return `${group.label}: ${label} present students cannot exceed registered students.`
				}

				if (beneficiaries > attended) {
					return `${group.label}: ${label} beneficiaries cannot exceed present students.`
				}
			}
		}

		return ''
	}

	// =====================================================
	// FOOD SELECTION VALIDATION
	// =====================================================

	const validateFoodSelections = () => {
		for (const group of ENTRY_GROUPS) {
			const beneficiaries = getCategoryTotal(form[`${group.value}_beneficiary`])

			const hasFood = form.items.some(item => item.entry_group === group.value)

			if (beneficiaries > 0 && !hasFood) {
				return `Please select at least one food item for ${group.label}, because beneficiaries are recorded.`
			}

			if (beneficiaries === 0 && hasFood) {
				return `Remove food items selected for ${group.label}, because no beneficiaries are recorded.`
			}
		}

		return ''
	}

	// =====================================================
	// SUBMIT DAILY ENTRY
	// =====================================================

	const submit = async event => {
		event.preventDefault()
		setValidationError('')

		if (!form.date) {
			setValidationError('Date is required.')
			return
		}

		if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) {
			setValidationError('Please select a valid date.')
			return
		}

		if (enrollmentLoading) {
			setValidationError('Please wait until monthly registration is loaded.')
			return
		}

		if (!enrollmentIsExisting || !enrollment) {
			setValidationError(
				'Please save monthly registered students before creating daily entries.'
			)
			return
		}

		const attendanceError = validateAttendance()

		if (attendanceError) {
			setValidationError(attendanceError)
			return
		}

		const foodError = validateFoodSelections()

		if (foodError) {
			setValidationError(foodError)
			return
		}

		const payload = preparePayload(form)
		const wasEditing = isEditing

		const result = wasEditing
			? await dispatch(
					updateDailyEntry({
						id: editingId,
						payload
					})
				)
			: await dispatch(createDailyEntry(payload))

		const action = wasEditing ? updateDailyEntry : createDailyEntry

		if (action.fulfilled.match(result)) {
			const savedMonth = payload.date.slice(0, 7)

			resetForm()

			dispatch(fetchDailyEntries({ month: savedMonth }))
		} else {
			setValidationError(
				result.payload || result.error?.message || 'Unable to save daily entry.'
			)
		}
	}

	// =====================================================
	// EDIT DAILY ENTRY
	// =====================================================

	const handleEdit = entry => {
		if (!entry?._id) return

		setForm(normalizeEntry(entry))
		setEditingId(entry._id)
		setSelectedGroup('balvatika')
		setSelectedItem('rice')
		setValidationError('')

		window.scrollTo({
			top: 0,
			behavior: 'smooth'
		})
	}

	// =====================================================
	// DELETE DAILY ENTRY
	// =====================================================

	const handleDelete = async entry => {
		if (!entry?._id) return

		const confirmed = window.confirm(
			`Are you sure you want to delete the daily entry for ${formatDate(entry.date)}? The backend should restore the consumed stock.`
		)

		if (!confirmed) return

		setValidationError('')

		const result = await dispatch(deleteDailyEntry(entry._id))

		if (deleteDailyEntry.fulfilled.match(result)) {
			if (editingId === entry._id) {
				resetForm()
			}

			const entryMonth = String(entry.date).slice(0, 7)

			dispatch(fetchDailyEntries({ month: entryMonth }))
		} else {
			setValidationError(
				result.payload ||
					result.error?.message ||
					'Unable to delete daily entry.'
			)
		}
	}

	// =====================================================
	// GROUP SUMMARY
	// =====================================================

	const groupTotals = useMemo(() => {
		const result = {}

		ENTRY_GROUPS.forEach(group => {
			result[group.value] = {
				total: getCategoryTotal(enrollmentForm[`${group.value}_total`]),
				present: getCategoryTotal(form[`${group.value}_present`]),
				beneficiary: getCategoryTotal(form[`${group.value}_beneficiary`])
			}
		})

		return result
	}, [form, enrollmentForm])

	const overallTotal = ENTRY_GROUPS.reduce(
		(sum, group) => sum + groupTotals[group.value].total,
		0
	)

	const overallPresent = ENTRY_GROUPS.reduce(
		(sum, group) => sum + groupTotals[group.value].present,
		0
	)

	const overallBeneficiary = ENTRY_GROUPS.reduce(
		(sum, group) => sum + groupTotals[group.value].beneficiary,
		0
	)

	const attendancePercentage =
		overallTotal > 0 ? Math.round((overallPresent / overallTotal) * 100) : 0

	const beneficiaryPercentage =
		overallPresent > 0
			? Math.round((overallBeneficiary / overallPresent) * 100)
			: 0

	// =====================================================
	// CATEGORY INPUT COMPONENT
	// =====================================================

	const renderCategoryInputs = (categoryName, title, description, type) => {
		const category = form[categoryName]
		const groupKey = categoryName.replace(/_(total|present|beneficiary)$/, '')
		const registered = enrollmentForm[`${groupKey}_total`] || {}
		const attended = form[`${groupKey}_present`] || {}

		const styles = {
			total: {
				icon: 'bg-indigo-100 text-indigo-700',
				badge: 'bg-indigo-50 text-indigo-700',
				border: 'focus-within:border-indigo-400 focus-within:ring-indigo-100',
				label: 'Registered'
			},
			present: {
				icon: 'bg-emerald-100 text-emerald-700',
				badge: 'bg-emerald-50 text-emerald-700',
				border: 'focus-within:border-emerald-400 focus-within:ring-emerald-100',
				label: 'Attending'
			},
			beneficiary: {
				icon: 'bg-amber-100 text-amber-700',
				badge: 'bg-amber-50 text-amber-700',
				border: 'focus-within:border-amber-400 focus-within:ring-amber-100',
				label: 'Meal recipients'
			}
		}

		const style = styles[type]
		const categoryTotal = getCategoryTotal(category)

		return (
			<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white'>
				<div className='flex flex-col gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between'>
					<div className='flex items-center gap-3'>
						<div
							className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.icon}`}
						>
							<Users size={16} />
						</div>

						<div>
							<h4 className='text-sm font-bold text-slate-900'>{title}</h4>
							<p className='mt-0.5 text-xs text-slate-500'>{description}</p>
						</div>
					</div>

					<div
						className={`inline-flex w-fit items-center gap-2 rounded-xl px-3 py-2 ${style.badge}`}
					>
						<span className='text-[10px] font-bold uppercase tracking-wider'>
							{style.label}
						</span>
						<span className='text-lg font-extrabold tabular-nums'>
							{categoryTotal}
						</span>
						<span className='text-[10px] font-semibold'>students</span>
					</div>
				</div>

				<div className='grid grid-cols-2 gap-3 p-3 sm:grid-cols-4 sm:p-4'>
					{CATEGORY_FIELDS.map(([field, label]) => {
						const value = category?.[field] ?? ''
						const numericValue = Number(value || 0)

						const exceedsTotal =
							type === 'present' &&
							numericValue > Number(registered[field] || 0)

						const exceedsPresent =
							type === 'beneficiary' &&
							numericValue > Number(attended[field] || 0)

						const invalid = exceedsTotal || exceedsPresent

						return (
							<label
								key={field}
								className={`block rounded-xl border bg-slate-50/70 p-3 transition ${
									invalid
										? 'border-red-300 bg-red-50/60'
										: 'border-slate-200 hover:border-slate-300'
								}`}
							>
								<span className='mb-2 flex min-h-8 items-center justify-between gap-2'>
									<span className='text-xs font-bold text-slate-700'>
										{label}
									</span>
									<span className='text-[10px] font-semibold text-slate-400'>
										Students
									</span>
								</span>

								<input
									type='text'
									inputMode='numeric'
									pattern='[0-9]*'
									name={`${categoryName}_${field}`}
									aria-label={`${title} - ${label}`}
									autoComplete='off'
									value={value}
									placeholder='Enter number'
									onChange={event =>
										updateCategory(categoryName, field, event.target.value)
									}
									className={`h-11 w-full rounded-lg border bg-white px-3 text-base font-bold tabular-nums text-slate-900 outline-none transition placeholder:font-medium placeholder:text-slate-300 focus:ring-4 ${
										invalid
											? 'border-red-300 focus:border-red-500 focus:ring-red-100'
											: `border-slate-200 ${style.border} focus:ring-4`
									}`}
								/>

								{invalid && (
									<span className='mt-1.5 block text-[10px] font-semibold text-red-600'>
										{exceedsTotal
											? 'Cannot exceed registered'
											: 'Cannot exceed present'}
									</span>
								)}
							</label>
						)
					})}
				</div>
			</div>
		)
	}

	// =====================================================
	// ATTENDANCE GROUP COMPONENT
	// =====================================================

	const renderAttendanceGroup = (groupKey, title, description) => {
		const totals = groupTotals[groupKey]

		return (
			<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
				<div className='border-b border-slate-100 bg-slate-50/60 p-4 sm:p-5'>
					<div className='mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
						<div className='flex items-center gap-3'>
							<div className='flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
								<Users size={19} />
							</div>

							<div>
								<h3 className='font-bold text-slate-900'>{title}</h3>
								<p className='text-xs text-slate-500'>{description}</p>
							</div>
						</div>

						<div className='grid grid-cols-3 gap-2'>
							<div className='rounded-xl bg-indigo-50 px-3 py-2 text-center'>
								<p className='text-[10px] font-semibold uppercase tracking-wide text-indigo-500'>
									Registered
								</p>
								<p className='text-sm font-bold text-indigo-700'>
									{totals.total}
								</p>
							</div>

							<div className='rounded-xl bg-emerald-50 px-3 py-2 text-center'>
								<p className='text-[10px] font-semibold uppercase tracking-wide text-emerald-500'>
									Present
								</p>
								<p className='text-sm font-bold text-emerald-700'>
									{totals.present}
								</p>
							</div>

							<div className='rounded-xl bg-amber-50 px-3 py-2 text-center'>
								<p className='text-[10px] font-semibold uppercase tracking-wide text-amber-500'>
									Beneficiary
								</p>
								<p className='text-sm font-bold text-amber-700'>
									{totals.beneficiary}
								</p>
							</div>
						</div>
					</div>
				</div>

				<div className='space-y-3 p-3 sm:space-y-4 sm:p-4'>
					<div className='rounded-xl border border-indigo-100 bg-indigo-50/60 p-3'>
						<div className='flex items-center justify-between gap-3'>
							<div>
								<p className='text-xs font-bold text-indigo-800'>
									Monthly Registered Students
								</p>
								<p className='mt-1 text-xs text-indigo-600'>
									Managed in Monthly Registration above
								</p>
							</div>

							<span className='text-xl font-extrabold text-indigo-700'>
								{totals.total}
							</span>
						</div>
					</div>

					{renderCategoryInputs(
						`${groupKey}_present`,
						'Present Students',
						'Students attending today',
						'present'
					)}

					{renderCategoryInputs(
						`${groupKey}_beneficiary`,
						'Beneficiary Students',
						'Students receiving the meal',
						'beneficiary'
					)}
				</div>
			</div>
		)
	}

	// =====================================================
	// HISTORY TABLE
	// =====================================================

	const columns = [
		{
			key: 'date',
			label: 'Date',
			render: row => (
				<span className='font-medium text-slate-700'>
					{formatDate(row.date)}
				</span>
			)
		},
		{
			key: 'balvatika',
			label: 'Balvatika (T / P / B)',
			render: row => (
				<span className='whitespace-nowrap text-sm font-semibold text-slate-800'>
					{getEntryGroupTotal(row, 'balvatika', 'total')}
					{' / '}
					{getEntryGroupTotal(row, 'balvatika', 'present')}
					{' / '}
					<span className='text-amber-700'>
						{getEntryGroupTotal(row, 'balvatika', 'beneficiary')}
					</span>
				</span>
			)
		},
		{
			key: 'class1_5',
			label: 'Class 1–5 (T / P / B)',
			render: row => (
				<span className='whitespace-nowrap text-sm font-semibold text-slate-800'>
					{getEntryGroupTotal(row, 'class1_5', 'total')}
					{' / '}
					{getEntryGroupTotal(row, 'class1_5', 'present')}
					{' / '}
					<span className='text-amber-700'>
						{getEntryGroupTotal(row, 'class1_5', 'beneficiary')}
					</span>
				</span>
			)
		},
		{
			key: 'class6_8',
			label: 'Class 6–8 (T / P / B)',
			render: row => (
				<span className='whitespace-nowrap text-sm font-semibold text-slate-800'>
					{getEntryGroupTotal(row, 'class6_8', 'total')}
					{' / '}
					{getEntryGroupTotal(row, 'class6_8', 'present')}
					{' / '}
					<span className='text-amber-700'>
						{getEntryGroupTotal(row, 'class6_8', 'beneficiary')}
					</span>
				</span>
			)
		},
		{
			key: 'items',
			label: 'Food Items',
			render: row => (
				<span className='inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700'>
					{row.items?.length || 0}
				</span>
			)
		},
		{
			key: 'total_present',
			label: 'Total Present',
			render: row => (
				<span className='font-bold text-emerald-700'>
					{getEntryGroupTotal(row, 'balvatika', 'present') +
						getEntryGroupTotal(row, 'class1_5', 'present') +
						getEntryGroupTotal(row, 'class6_8', 'present')}
				</span>
			)
		},
		{
			key: 'total_beneficiary',
			label: 'Total Beneficiaries',
			render: row => (
				<span className='font-bold text-amber-700'>
					{getEntryGroupTotal(row, 'balvatika', 'beneficiary') +
						getEntryGroupTotal(row, 'class1_5', 'beneficiary') +
						getEntryGroupTotal(row, 'class6_8', 'beneficiary')}
				</span>
			)
		},
		{
			key: 'actions',
			label: 'Actions',
			render: row => (
				<div className='flex items-center gap-2'>
					<button
						type='button'
						title='Edit entry'
						onClick={() => handleEdit(row)}
						disabled={deleting || updating}
						className='flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600 transition hover:bg-indigo-100 disabled:opacity-50'
					>
						<Pencil size={16} />
					</button>

					<button
						type='button'
						title='Delete entry'
						onClick={() => handleDelete(row)}
						disabled={deleting || updating}
						className='flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 bg-red-50 text-red-600 transition hover:bg-red-100 disabled:opacity-50'
					>
						<Trash2 size={16} />
					</button>
				</div>
			)
		}
	]

	// =====================================================
	// SUMMARY CARDS
	// =====================================================

	const summaryCards = [
		{
			label: 'Registered Students',
			value: overallTotal,
			color: 'text-slate-900',
			icon: <Users size={19} />,
			bg: 'bg-indigo-50 text-indigo-600'
		},
		{
			label: 'Present Today',
			value: overallPresent,
			color: 'text-emerald-600',
			icon: <CheckCircle2 size={19} />,
			bg: 'bg-emerald-50 text-emerald-600'
		},
		{
			label: 'Beneficiaries',
			value: overallBeneficiary,
			color: 'text-amber-600',
			icon: <Utensils size={19} />,
			bg: 'bg-amber-50 text-amber-600'
		},
		{
			label: 'Attendance',
			value: `${attendancePercentage}%`,
			color: 'text-blue-600',
			icon: <ClipboardCheck size={19} />,
			bg: 'bg-blue-50 text-blue-600'
		}
	]

	// =====================================================
	// UI
	// =====================================================

	return (
		<section className='min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8'>
			<div className='mx-auto max-w-7xl'>
				{/* PAGE HEADER */}

				<div className='mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between'>
					<div>
						<div className='mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700'>
							<ClipboardCheck size={14} />
							Daily Management
						</div>

						<h1 className='text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl'>
							Daily Entry
						</h1>

						<p className='mt-2 max-w-2xl text-sm leading-6 text-slate-500'>
							Manage monthly student registration, daily attendance, meal
							beneficiaries and food consumption.
						</p>
					</div>

					<div className='flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm'>
						<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
							<CalendarDays size={19} />
						</div>

						<div>
							<p className='text-[11px] font-semibold uppercase tracking-wider text-slate-400'>
								Entry Date
							</p>
							<p className='text-sm font-bold text-slate-900'>
								{formatDate(form.date)}
							</p>
						</div>
					</div>
				</div>

				{/* ERROR MESSAGE */}

				{(validationError || error) && (
					<div className='mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-700'>
						<X size={18} className='mt-0.5 shrink-0' />

						<div>
							<p className='font-semibold'>Unable to process entry</p>
							<p className='mt-1'>{validationError || error}</p>
						</div>
					</div>
				)}

				{/* SUMMARY CARDS */}

				<div className='mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4'>
					{summaryCards.map(card => (
						<div
							key={card.label}
							className='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'
						>
							<div className='flex items-start justify-between'>
								<div>
									<p className='text-xs font-semibold uppercase tracking-wider text-slate-400'>
										{card.label}
									</p>
									<p className={`mt-2 text-2xl font-bold ${card.color}`}>
										{card.value}
									</p>
								</div>

								<div className={`rounded-xl p-2.5 ${card.bg}`}>{card.icon}</div>
							</div>
						</div>
					))}
				</div>

				<form onSubmit={submit}>
					{/* EDITING BANNER */}

					{isEditing && (
						<div className='mb-5 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between'>
							<div className='flex items-center gap-3'>
								<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700'>
									<Pencil size={18} />
								</div>

								<div>
									<p className='text-sm font-bold text-amber-900'>
										Editing Daily Entry
									</p>
									<p className='text-xs text-amber-700'>
										Update present and beneficiary counts for this date.
									</p>
								</div>
							</div>

							<button
								type='button'
								onClick={resetForm}
								className='inline-flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-white px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-100'
							>
								<X size={16} />
								Cancel Editing
							</button>
						</div>
					)}

					{/* ENTRY DATE */}

					<div className='mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
						<div className='border-b border-slate-100 px-5 py-4 sm:px-6'>
							<div className='flex items-center gap-3'>
								<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
									<CalendarDays size={19} />
								</div>

								<div>
									<h2 className='font-bold text-slate-900'>Entry Date</h2>
									<p className='text-xs text-slate-500'>
										Select the date for this daily record.
									</p>
								</div>
							</div>
						</div>

						<div className='p-5 sm:p-6'>
							<label className='block max-w-sm'>
								<span className='mb-2 block text-sm font-semibold text-slate-700'>
									Date
								</span>

								<input
									type='date'
									value={form.date}
									onChange={event =>
										setForm(prev => ({
											...prev,
											date: event.target.value
										}))
									}
									required
									className='h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'
								/>
							</label>
						</div>
					</div>

					{/* MONTHLY REGISTERED STUDENTS */}

					<div className='mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
						<div className='border-b border-slate-100 px-5 py-5 sm:px-6'>
							<div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
								<div className='flex items-center gap-3'>
									<div className='flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
										<Users size={20} />
									</div>

									<div>
										<h2 className='font-bold text-slate-900'>
											Monthly Student Registration
										</h2>
										<p className='text-xs text-slate-500'>
											Enter registered students once for this month.
										</p>
									</div>
								</div>

								<span
									className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
										enrollmentIsExisting
											? 'bg-emerald-50 text-emerald-700'
											: 'bg-amber-50 text-amber-700'
									}`}
								>
									{enrollmentIsExisting ? (
										<>
											<CheckCircle2 size={14} />
											Registration Saved
										</>
									) : (
										<>
											<Plus size={14} />
											Registration Not Added
										</>
									)}
								</span>
							</div>
						</div>

						<div className='p-5 sm:p-6'>
							<div className='mb-5 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-800'>
								Registered student counts are stored separately for each month.
								You can edit the existing registration when necessary. Daily
								present and beneficiary counts are recorded separately for each
								date.
							</div>

							{enrollmentLoading ? (
								<div className='flex items-center justify-center gap-3 py-10 text-sm text-slate-500'>
									<span className='h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600' />
									Loading monthly registration...
								</div>
							) : (
								<div className='space-y-5'>
									{ENTRY_GROUPS.map(group => {
										const categoryName = `${group.value}_total`
										const category = enrollmentForm[categoryName]

										return (
											<div
												key={group.value}
												className='overflow-hidden rounded-2xl border border-slate-200'
											>
												<div className='flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3'>
													<div>
														<h3 className='text-sm font-bold text-slate-900'>
															{group.label}
														</h3>
														<p className='text-xs text-slate-500'>
															Monthly registered student count
														</p>
													</div>

													<span className='rounded-lg bg-indigo-100 px-3 py-1.5 text-sm font-bold text-indigo-700'>
														{getCategoryTotal(category)} Students
													</span>
												</div>

												<div className='grid grid-cols-2 gap-3 p-3 sm:grid-cols-4 sm:p-4'>
													{CATEGORY_FIELDS.map(([field, label]) => (
														<label
															key={field}
															className='rounded-xl border border-slate-200 bg-slate-50/70 p-3'
														>
															<span className='mb-2 block min-h-8 text-xs font-bold text-slate-700'>
																{label}
															</span>

															<input
																type='text'
																inputMode='numeric'
																pattern='[0-9]*'
																autoComplete='off'
																value={category?.[field] ?? ''}
																placeholder='Enter number'
																onChange={event =>
																	updateEnrollmentCategory(
																		categoryName,
																		field,
																		event.target.value
																	)
																}
																className={inputClass}
															/>
														</label>
													))}
												</div>
											</div>
										)
									})}
								</div>
							)}

							{(enrollmentValidationError || enrollmentError) && (
								<div className='mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700'>
									{enrollmentValidationError || enrollmentError}
								</div>
							)}

							<div className='mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between'>
								<div>
									<p className='text-sm font-bold text-slate-800'>
										{enrollmentIsExisting
											? 'Monthly registration already exists'
											: 'Create monthly registration'}
									</p>
									<p className='mt-1 text-xs text-slate-500'>
										{enrollmentIsExisting
											? 'Saving will update this month’s existing record.'
											: 'Saving will create the registration for this month.'}
									</p>
								</div>

								<button
									type='button'
									onClick={handleSaveEnrollment}
									disabled={enrollmentLoading || enrollmentSaving}
									className='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60'
								>
									{enrollmentSaving ? (
										<>
											<span className='h-4 w-4 animate-spin rounded-full border-2 border-indigo-300 border-t-white' />
											Saving Registration...
										</>
									) : enrollmentIsExisting ? (
										<>
											<RefreshCw size={17} />
											Update Registration
										</>
									) : (
										<>
											<Plus size={17} />
											Add Registration
										</>
									)}
								</button>
							</div>
						</div>
					</div>

					{/* ATTENDANCE */}

					<div className='mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
						<div className='border-b border-slate-100 px-5 py-5 sm:px-6'>
							<div className='flex items-center gap-3'>
								<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600'>
									<Users size={19} />
								</div>

								<div>
									<h2 className='font-bold text-slate-900'>
										Student Attendance & Beneficiaries
									</h2>
									<p className='text-xs text-slate-500'>
										Enter daily present and beneficiary students.
									</p>
								</div>
							</div>

							<div className='mt-4 flex flex-wrap gap-3 text-xs'>
								<span className='rounded-lg bg-indigo-50 px-3 py-2 font-semibold text-indigo-700'>
									Registered = Monthly total
								</span>
								<span className='rounded-lg bg-emerald-50 px-3 py-2 font-semibold text-emerald-700'>
									Present = Attending today
								</span>
								<span className='rounded-lg bg-amber-50 px-3 py-2 font-semibold text-amber-700'>
									Beneficiary = Meal recipients
								</span>
							</div>
						</div>

						<div className='space-y-5 p-5 sm:p-6'>
							{renderAttendanceGroup(
								'balvatika',
								'Balvatika',
								'Pre-primary student attendance'
							)}

							{renderAttendanceGroup(
								'class1_5',
								'Class 1–5',
								'Primary student attendance'
							)}

							{renderAttendanceGroup(
								'class6_8',
								'Class 6–8',
								'Upper primary student attendance'
							)}
						</div>
					</div>

					{/* FOOD CONSUMPTION */}

					<div className='mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
						<div className='border-b border-slate-100 px-5 py-5 sm:px-6'>
							<div className='flex items-center gap-3'>
								<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600'>
									<Utensils size={19} />
								</div>

								<div>
									<h2 className='font-bold text-slate-900'>Food Consumption</h2>
									<p className='text-xs text-slate-500'>
										Select food items consumed by each beneficiary group.
									</p>
								</div>
							</div>

							<div className='mt-4 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800'>
								Food stock consumption is calculated using beneficiary students
								and the configured food rate, not total attendance.
							</div>
						</div>

						<div className='p-5 sm:p-6'>
							<div className='grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end'>
								<label className='block'>
									<span className='mb-2 block text-sm font-semibold text-slate-700'>
										Student Group
									</span>

									<div className='relative'>
										<select
											value={selectedGroup}
											onChange={event => setSelectedGroup(event.target.value)}
											className={selectClass}
										>
											{ENTRY_GROUPS.map(group => (
												<option key={group.value} value={group.value}>
													{group.label}
												</option>
											))}
										</select>

										<ChevronDown
											size={17}
											className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
										/>
									</div>
								</label>

								<label className='block'>
									<span className='mb-2 block text-sm font-semibold text-slate-700'>
										Food Item
									</span>

									<div className='relative'>
										<select
											value={selectedItem}
											onChange={event => setSelectedItem(event.target.value)}
											className={selectClass}
										>
											{FOOD_ITEMS.map(item => (
												<option key={item.value} value={item.value}>
													{item.label}
												</option>
											))}
										</select>

										<ChevronDown
											size={17}
											className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
										/>
									</div>
								</label>

								<div className='md:min-w-35'>
									<Button
										type='button'
										onClick={addFoodItem}
										className='w-full'
									>
										<Plus size={17} />
										Add Item
									</Button>
								</div>
							</div>

							<div className='mt-6'>
								<div className='mb-3 flex items-center justify-between'>
									<div>
										<h3 className='text-sm font-bold text-slate-900'>
											Selected Food Items
										</h3>
										<p className='mt-1 text-xs text-slate-500'>
											Items selected for this day's consumption.
										</p>
									</div>

									<span className='rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700'>
										{form.items.length} selected
									</span>
								</div>

								{form.items.length === 0 ? (
									<div className='rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center'>
										<div className='mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200'>
											<Package size={25} />
										</div>

										<h3 className='mt-4 text-sm font-bold text-slate-800'>
											No food items selected
										</h3>

										<p className='mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500'>
											Select a student group and food item above, then click Add
											Item.
										</p>
									</div>
								) : (
									<div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
										{form.items.map((foodItem, index) => (
											<div
												key={`${foodItem.entry_group}-${foodItem.item}`}
												className='group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow-md'
											>
												<div className='flex min-w-0 items-center gap-3'>
													<div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600'>
														<Check size={18} strokeWidth={2.5} />
													</div>

													<div className='min-w-0'>
														<p className='truncate text-sm font-bold text-slate-900'>
															{getFoodLabel(foodItem.item)}
														</p>

														<p className='mt-0.5 text-xs text-slate-500'>
															{getGroupLabel(foodItem.entry_group)}
														</p>
													</div>
												</div>

												<button
													type='button'
													onClick={() => removeFoodItem(index)}
													title='Remove item'
													className='ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600'
												>
													<Trash2 size={17} />
												</button>
											</div>
										))}
									</div>
								)}
							</div>
						</div>
					</div>

					{/* SUBMIT SECTION */}

					<div className='mb-8 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-600 to-blue-600 p-5 shadow-lg shadow-indigo-100 sm:p-6'>
						<div className='flex flex-col gap-5 md:flex-row md:items-center md:justify-between'>
							<div className='text-white'>
								<div className='flex items-center gap-2'>
									<ClipboardCheck size={20} />
									<h2 className='font-bold'>
										{isEditing
											? 'Update this daily entry?'
											: "Ready to save today's entry?"}
									</h2>
								</div>

								<p className='mt-1 text-sm text-indigo-100'>
									{overallTotal} registered · {overallPresent} present ·{' '}
									{overallBeneficiary} beneficiaries · {form.items.length} food
									items
								</p>

								<p className='mt-1 text-xs text-indigo-100'>
									{beneficiaryPercentage}% of present students are meal
									beneficiaries.
								</p>
							</div>

							<div className='flex flex-col gap-2 sm:flex-row'>
								{isEditing && (
									<button
										type='button'
										onClick={resetForm}
										className='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10'
									>
										<X size={17} />
										Cancel
									</button>
								)}

								<button
									type='submit'
									disabled={
										isSubmitting ||
										deleting ||
										enrollmentLoading ||
										!enrollmentIsExisting
									}
									className='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60'
								>
									{isSubmitting ? (
										<>
											<span className='h-4 w-4 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-700' />
											{isEditing ? 'Updating...' : 'Saving...'}
										</>
									) : (
										<>
											{isEditing ? (
												<RefreshCw size={18} />
											) : (
												<Check size={18} />
											)}

											{isEditing ? 'Update Entry' : 'Save Daily Entry'}
										</>
									)}
								</button>
							</div>
						</div>

						{!enrollmentLoading && !enrollmentIsExisting && (
							<p className='mt-3 text-xs font-medium text-indigo-100'>
								Save the monthly student registration before saving daily
								attendance.
							</p>
						)}
					</div>
				</form>

				{/* DAILY ENTRY HISTORY */}

				<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
					<div className='flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:px-6 md:flex-row md:items-center md:justify-between'>
						<div className='flex items-center gap-3'>
							<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600'>
								<CalendarDays size={19} />
							</div>

							<div>
								<h2 className='font-bold text-slate-900'>
									Daily Entry History
								</h2>

								<p className='text-xs text-slate-500'>
									Records for {selectedMonth}
								</p>
							</div>
						</div>

						<div className='flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2'>
							<span className='text-xs font-medium text-slate-500'>
								Records
							</span>

							<span className='text-sm font-bold text-slate-900'>
								{entries.length}
							</span>
						</div>
					</div>

					<div className='overflow-x-auto p-4 sm:p-6'>
						<div className='mb-3 flex flex-wrap gap-3 text-xs'>
							<span className='font-semibold text-slate-500'>
								T / P / B means:
							</span>
							<span className='font-semibold text-indigo-700'>Total</span>
							<span className='font-semibold text-emerald-700'>Present</span>
							<span className='font-semibold text-amber-700'>Beneficiary</span>
						</div>

						{loading ? (
							<div className='flex items-center justify-center gap-3 py-8 text-sm text-slate-500'>
								<span className='h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600' />
								Loading daily entries...
							</div>
						) : entries.length > 0 ? (
							<DataTable columns={columns} rows={entries} />
						) : (
							<div className='py-10 text-center'>
								<div className='mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400'>
									<CalendarDays size={21} />
								</div>

								<p className='mt-3 text-sm font-semibold text-slate-700'>
									No daily entries found
								</p>

								<p className='mt-1 text-xs text-slate-500'>
									There are no records for this month yet.
								</p>
							</div>
						)}

						{deleting && (
							<div className='py-3 text-center text-xs font-medium text-red-600'>
								Deleting entry and restoring stock...
							</div>
						)}
					</div>
				</div>
			</div>
		</section>
	)
}
