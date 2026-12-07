import {
	Building2,
	CalendarDays,
	ChartNoAxesColumn,
	CheckCircle2,
	ClipboardList,
	Globe,
	MapPin,
	MapPinned,
	Package,
	Pencil,
	RefreshCw,
	Save,
	ShieldCheck,
	UserRound,
	X
} from 'lucide-react'

import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'

import { fetchSchool, updateSchool } from '../../features/school/schoolSlice'

export default function School() {
	const dispatch = useDispatch()

	const { data, loading, error } = useSelector(state => state.school)

	// ========================================
	// EDIT SCHOOL STATE
	// ========================================

	const [isEditOpen, setIsEditOpen] = useState(false)
	const [saving, setSaving] = useState(false)

	const [form, setForm] = useState({
		name: '',
		kendraNo: '',
		address: '',
		city: '',
		district: '',
		state: 'Gujarat',
		pincode: ''
	})

	// ========================================
	// FETCH SCHOOL
	// ========================================

	useEffect(() => {
		if (!data) {
			dispatch(fetchSchool())
		}
	}, [data, dispatch])

	// ========================================
	// REFRESH SCHOOL
	// ========================================

	const handleRefresh = () => {
		dispatch(fetchSchool())
	}

	// ========================================
	// OPEN EDIT MODAL
	// ========================================

	const handleEdit = () => {
		setForm({
			name: data?.name || '',
			kendraNo: data?.kendraNo || '',
			address: data?.address || '',
			city: data?.city || '',
			district: data?.district || '',
			state: data?.state || 'Gujarat',
			pincode: data?.pincode || ''
		})

		setIsEditOpen(true)
	}

	// ========================================
	// HANDLE FORM CHANGE
	// ========================================

	const handleChange = e => {
		const { name, value } = e.target

		setForm(prev => ({
			...prev,
			[name]: value
		}))
	}

	// ========================================
	// UPDATE SCHOOL
	// ========================================

	const handleUpdate = async e => {
		e.preventDefault()

		if (!form.name.trim()) {
			toast.error('School name is required')
			return
		}

		if (form.pincode && !/^\d{6}$/.test(form.pincode.trim())) {
			toast.error('Please enter a valid 6-digit pincode')
			return
		}

		const payload = {
			name: form.name.trim(),
			kendraNo: form.kendraNo.trim(),
			address: form.address.trim(),
			city: form.city.trim(),
			district: form.district.trim(),
			state: form.state.trim(),
			pincode: form.pincode.trim()
		}

		try {
			setSaving(true)

			// Step 1: Update school in MongoDB through backend API
			const updatedSchool = await dispatch(updateSchool(payload)).unwrap()

			if (!updatedSchool) {
				throw new Error('Updated school data was not returned')
			}

			// Step 2: Refresh school data from backend
			await dispatch(fetchSchool()).unwrap()

			// Step 3: Update form with saved values
			setForm({
				name: updatedSchool.name || '',
				kendraNo: updatedSchool.kendraNo || '',
				address: updatedSchool.address || '',
				city: updatedSchool.city || '',
				district: updatedSchool.district || '',
				state: updatedSchool.state || 'Gujarat',
				pincode: updatedSchool.pincode || ''
			})

			setIsEditOpen(false)

			toast.success('School details updated successfully!')
		} catch (error) {
			console.error('School update error:', error)

			toast.error(
				typeof error === 'string'
					? error
					: error.message || 'Unable to update school'
			)
		} finally {
			setSaving(false)
		}
	}

	// ========================================
	// DATE FORMAT
	// ========================================

	const formatDate = date => {
		if (!date) return '—'

		const parsedDate = new Date(date)

		if (Number.isNaN(parsedDate.getTime())) return '—'

		return parsedDate.toLocaleDateString('en-IN', {
			day: '2-digit',
			month: 'long',
			year: 'numeric'
		})
	}

	// ========================================
	// CREATED BY
	// ========================================

	const getCreator = createdBy => {
		if (!createdBy) return '—'

		if (typeof createdBy === 'object') {
			return createdBy.name || createdBy.email || createdBy._id || '—'
		}

		return String(createdBy)
	}

	const isActive = data?.isActive === true

	return (
		<section className='min-h-full bg-slate-50 px-4 py-5 sm:px-6 lg:px-8'>
			<div className='mx-auto max-w-7xl space-y-6'>
				{/* ========================================
				    PAGE HEADER
				======================================== */}

				<div className='relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-blue-700 p-6 text-white shadow-lg shadow-indigo-100 sm:p-8'>
					<div className='absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10' />
					<div className='absolute -bottom-28 right-32 h-56 w-56 rounded-full bg-white/5' />

					<div className='relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between'>
						<div>
							<div className='mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20'>
								<Building2 size={25} />
							</div>

							<h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>
								School
							</h1>

							<p className='mt-2 max-w-2xl text-sm leading-6 text-indigo-100 sm:text-base'>
								View your school profile and setup information associated with
								the MDM management system.
							</p>
						</div>

						<button
							type='button'
							onClick={handleRefresh}
							disabled={loading}
							className='inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50'
						>
							<RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
							{loading ? 'Refreshing...' : 'Refresh School'}
						</button>
					</div>
				</div>

				{/* ========================================
				    ERROR
				======================================== */}

				{error && (
					<div className='flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 shadow-sm'>
						<div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100'>
							<Building2 size={18} />
						</div>

						<div className='flex-1'>
							<p className='font-semibold'>Unable to load school information</p>
							<p className='mt-1 text-red-600'>{error}</p>
						</div>

						<button
							type='button'
							onClick={handleRefresh}
							disabled={loading}
							className='rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-200 disabled:opacity-50'
						>
							Retry
						</button>
					</div>
				)}

				{/* ========================================
				    LOADING
				======================================== */}

				{loading && !data ? (
					<div className='rounded-2xl border border-slate-200 bg-white px-6 py-16 shadow-sm'>
						<div className='flex flex-col items-center justify-center text-center'>
							<div className='flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600'>
								<RefreshCw size={27} className='animate-spin' />
							</div>

							<h3 className='mt-5 text-lg font-bold text-slate-900'>
								Loading school information
							</h3>

							<p className='mt-1 text-sm text-slate-500'>
								Please wait while we fetch your school details...
							</p>
						</div>
					</div>
				) : data ? (
					<div className='space-y-6'>
						{/* ========================================
						    SCHOOL PROFILE CARD
						======================================== */}

						<div className='overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm'>
							<div className='bg-gradient-to-r from-indigo-50 via-white to-blue-50 p-6 sm:p-8'>
								<div className='flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between'>
									<div className='flex items-center gap-5'>
										<div className='flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-200'>
											<Building2 size={38} />
										</div>

										<div className='min-w-0'>
											<p className='text-xs font-bold uppercase tracking-wider text-indigo-600'>
												School Profile
											</p>

											<h2 className='mt-1 break-words text-2xl font-bold text-slate-900 sm:text-3xl'>
												{data.name || '—'}
											</h2>

											<div
												className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${
													isActive
														? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
														: 'bg-red-50 text-red-700 ring-red-100'
												}`}
											>
												{isActive ? (
													<CheckCircle2 size={14} />
												) : (
													<ShieldCheck size={14} />
												)}

												<span>
													{isActive ? 'Active School' : 'Inactive School'}
												</span>
											</div>
										</div>
									</div>

									{/* EDIT SCHOOL BUTTON */}

									<div className='flex flex-wrap items-center gap-3'>
										<button
											type='button'
											onClick={handleEdit}
											className='inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700'
										>
											<Pencil size={17} />
											Edit School
										</button>

										<div className='hidden h-20 w-20 items-center justify-center rounded-full bg-indigo-100/60 text-indigo-300 sm:flex'>
											<Building2 size={38} />
										</div>
									</div>
								</div>
							</div>

							{/* PROFILE FOOTER */}

							<div className='grid grid-cols-1 border-t border-slate-100 sm:grid-cols-3'>
								<SummaryItem
									label='Status'
									value={isActive ? 'Active' : 'Inactive'}
									active={isActive}
								/>

								<SummaryItem label='Setup' value='Completed' />

								<SummaryItem
									label='Created'
									value={formatDate(data.createdAt)}
								/>
							</div>
						</div>

						{/* ========================================
						    SCHOOL DETAILS
						======================================== */}

						<div className='rounded-2xl border border-slate-200 bg-white shadow-sm'>
							<div className='border-b border-slate-200 px-5 py-5 sm:px-6'>
								<div className='flex items-center gap-3'>
									<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
										<Building2 size={19} />
									</div>

									<div>
										<h3 className='font-bold text-slate-900'>School Details</h3>

										<p className='mt-0.5 text-xs text-slate-500'>
											Basic information associated with your school.
										</p>
									</div>
								</div>
							</div>

							<div className='grid grid-cols-1 gap-4 p-5 sm:p-6 md:grid-cols-2 lg:grid-cols-3'>
								<DetailCard
									icon={<Building2 size={20} />}
									label='School Name'
									value={data.name}
								/>

								<DetailCard
									icon={<Building2 size={20} />}
									label='Kendra No.'
									value={data.kendraNo}
								/>

								<DetailCard
									icon={<MapPin size={20} />}
									label='School Address'
									value={data.address}
								/>

								<DetailCard
									icon={<MapPinned size={20} />}
									label='City / Village'
									value={data.city}
								/>

								<DetailCard
									icon={<MapPinned size={20} />}
									label='District'
									value={data.district}
								/>

								<DetailCard
									icon={<Globe size={20} />}
									label='State'
									value={data.state}
								/>

								<DetailCard
									icon={<MapPin size={20} />}
									label='Pincode'
									value={data.pincode}
								/>
							</div>
						</div>

						{/* ========================================
						    ACCOUNT INFORMATION
						======================================== */}

						<div className='rounded-2xl border border-slate-200 bg-white shadow-sm'>
							<div className='border-b border-slate-200 px-5 py-5 sm:px-6'>
								<div className='flex items-center gap-3'>
									<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
										<UserRound size={19} />
									</div>

									<div>
										<h3 className='font-bold text-slate-900'>
											Account Information
										</h3>

										<p className='mt-0.5 text-xs text-slate-500'>
											Information about the account associated with this school.
										</p>
									</div>
								</div>
							</div>

							<div className='grid grid-cols-1 gap-4 p-5 sm:p-6 md:grid-cols-2'>
								<DetailCard
									icon={<UserRound size={20} />}
									label='Created By'
									value={getCreator(data.createdBy)}
								/>

								<DetailCard
									icon={<CalendarDays size={20} />}
									label='Created At'
									value={formatDate(data.createdAt)}
								/>

								<DetailCard
									icon={<CalendarDays size={20} />}
									label='Last Updated'
									value={formatDate(data.updatedAt)}
								/>

								<DetailCard
									icon={<ShieldCheck size={20} />}
									label='School Status'
									value={isActive ? 'Active' : 'Inactive'}
								/>
							</div>
						</div>

						{/* ========================================
						    SETUP STATUS
						======================================== */}

						<div className='rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-green-50 p-5 shadow-sm sm:p-6'>
							<div className='flex items-start gap-4'>
								<div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm'>
									<CheckCircle2 size={22} />
								</div>

								<div>
									<h3 className='font-bold text-slate-900'>
										School Setup Complete
									</h3>

									<p className='mt-1 text-sm leading-6 text-slate-600'>
										Your school is connected to your account. You can now manage
										food rates, monthly stock, daily entries and reports from
										the dashboard.
									</p>
								</div>
							</div>
						</div>

						{/* ========================================
						    MANAGEMENT MODULES
						======================================== */}

						<div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
							<InfoCard
								icon={<Package size={20} />}
								title='Food Rates'
								description='Configure food consumption rates for each student group.'
							/>

							<InfoCard
								icon={<ClipboardList size={20} />}
								title='Daily Entry'
								description='Record student attendance and daily food consumption.'
							/>

							<InfoCard
								icon={<ChartNoAxesColumn size={20} />}
								title='Reports'
								description='View monthly stock and daily entry reports.'
							/>
						</div>
					</div>
				) : (
					/* ========================================
					   NO SCHOOL
					======================================== */

					<div className='rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 shadow-sm'>
						<div className='flex flex-col items-center justify-center text-center'>
							<div className='flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600'>
								<Building2 size={32} />
							</div>

							<h3 className='mt-5 text-lg font-bold text-slate-900'>
								No School Found
							</h3>

							<p className='mt-1 max-w-md text-sm leading-6 text-slate-500'>
								Your account is not currently associated with a school. Please
								complete your school setup first.
							</p>
						</div>
					</div>
				)}

				{/* ========================================
				    EDIT SCHOOL MODAL
				======================================== */}

				{isEditOpen && (
					<div className='fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm'>
						<div className='max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl'>
							{/* MODAL HEADER */}

							<div className='sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5'>
								<div className='flex items-center gap-3'>
									<div className='flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
										<Pencil size={20} />
									</div>

									<div>
										<h2 className='text-lg font-bold text-slate-900'>
											Edit School Details
										</h2>

										<p className='text-xs text-slate-500'>
											Update your school information
										</p>
									</div>
								</div>

								<button
									type='button'
									onClick={() => setIsEditOpen(false)}
									disabled={saving}
									className='flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50'
								>
									<X size={20} />
								</button>
							</div>

							{/* MODAL FORM */}

							<form onSubmit={handleUpdate} className='space-y-6 p-6'>
								{/* BASIC INFORMATION */}

								<div>
									<h3 className='mb-4 text-sm font-bold text-slate-800'>
										Basic Information
									</h3>

									<div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
										<FormField
											label='School Name'
											name='name'
											value={form.name}
											onChange={handleChange}
											placeholder='Enter school name'
											required
										/>

										<FormField
											label='Kendra No.'
											name='kendraNo'
											value={form.kendraNo}
											onChange={handleChange}
											placeholder='Enter Kendra number'
										/>
									</div>
								</div>

								{/* LOCATION INFORMATION */}

								<div>
									<h3 className='mb-4 text-sm font-bold text-slate-800'>
										Location Information
									</h3>

									<div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
										<div className='sm:col-span-2'>
											<FormField
												label='School Address'
												name='address'
												value={form.address}
												onChange={handleChange}
												placeholder='Enter school address'
											/>
										</div>

										<FormField
											label='City / Village'
											name='city'
											value={form.city}
											onChange={handleChange}
											placeholder='Enter city or village'
										/>

										<FormField
											label='District'
											name='district'
											value={form.district}
											onChange={handleChange}
											placeholder='Enter district'
										/>

										<FormField
											label='State'
											name='state'
											value={form.state}
											onChange={handleChange}
											placeholder='Enter state'
										/>

										<FormField
											label='Pincode'
											name='pincode'
											value={form.pincode}
											onChange={handleChange}
											placeholder='Enter 6-digit pincode'
											maxLength={6}
										/>
									</div>
								</div>

								{/* MODAL FOOTER */}

								<div className='flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end'>
									<button
										type='button'
										onClick={() => setIsEditOpen(false)}
										disabled={saving}
										className='rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50'
									>
										Cancel
									</button>

									<button
										type='submit'
										disabled={saving}
										className='inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60'
									>
										{saving ? (
											<>
												<RefreshCw size={17} className='animate-spin' />
												Saving...
											</>
										) : (
											<>
												<Save size={17} />
												Save Changes
											</>
										)}
									</button>
								</div>
							</form>
						</div>
					</div>
				)}
			</div>
		</section>
	)
}

// ========================================
// SUMMARY ITEM
// ========================================

function SummaryItem({ label, value, active }) {
	return (
		<div className='border-b border-slate-100 px-6 py-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0'>
			<p className='text-[11px] font-bold uppercase tracking-wider text-slate-400'>
				{label}
			</p>

			<div className='mt-1 flex items-center gap-2'>
				{label === 'Status' && (
					<span
						className={`h-2 w-2 rounded-full ${
							active ? 'bg-emerald-500' : 'bg-red-500'
						}`}
					/>
				)}

				<span className='text-sm font-semibold text-slate-700'>
					{value || '—'}
				</span>
			</div>
		</div>
	)
}

// ========================================
// DETAIL CARD
// ========================================

function DetailCard({ icon, label, value }) {
	return (
		<div className='group rounded-2xl border border-slate-200 bg-slate-50/60 p-5 transition-all duration-200 hover:border-indigo-200 hover:bg-indigo-50/30'>
			<div className='flex items-start gap-4'>
				<div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-slate-100 transition group-hover:bg-indigo-600 group-hover:text-white'>
					{icon}
				</div>

				<div className='min-w-0'>
					<p className='text-xs font-semibold uppercase tracking-wider text-slate-400'>
						{label}
					</p>

					<p className='mt-1 break-words text-sm font-bold text-slate-800'>
						{value || '—'}
					</p>
				</div>
			</div>
		</div>
	)
}

// ========================================
// INFORMATION CARD
// ========================================

function InfoCard({ icon, title, description }) {
	return (
		<div className='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md'>
			<div className='flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
				{icon}
			</div>

			<h3 className='mt-4 text-sm font-bold text-slate-900'>{title}</h3>

			<p className='mt-1.5 text-xs leading-5 text-slate-500'>{description}</p>
		</div>
	)
}

// ========================================
// EDIT FORM FIELD
// ========================================

function FormField({
	label,
	name,
	value,
	onChange,
	placeholder,
	required = false,
	maxLength
}) {
	return (
		<div>
			<label
				htmlFor={name}
				className='mb-2 block text-xs font-semibold text-slate-700'
			>
				{label}
				{required && <span className='ml-1 text-red-500'>*</span>}
			</label>

			<input
				id={name}
				type='text'
				name={name}
				value={value}
				onChange={onChange}
				placeholder={placeholder}
				required={required}
				maxLength={maxLength}
				className='w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10'
			/>
		</div>
	)
}
