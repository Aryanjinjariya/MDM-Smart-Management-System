import {
	ArrowRight,
	Building2,
	CheckCircle2,
	MapPin,
	School as SchoolIcon,
	ShieldCheck
} from 'lucide-react'
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'

import Button from '../../components/common/Button'
import Input from '../../components/common/input'
import { setupSchool } from '../../features/school/schoolslice'

export default function SchoolSetup() {
	const dispatch = useDispatch()
	const navigate = useNavigate()

	const { loading, error } = useSelector(state => state.school)

	const [form, setForm] = useState({
		name: '',
		address: '',
		kendraNo: '',
		city: '',
		district: '',
		state: 'Gujarat',
		pincode: ''
	})

	const handleChange = e => {
		const { name, value } = e.target

		setForm(prev => ({
			...prev,
			[name]: value
		}))
	}

	const submit = async e => {
		e.preventDefault()

		if (!form.name.trim()) {
			return
		}

		const schoolData = {
			name: form.name.trim(),
			address: form.address.trim(),
			kendraNo: form.kendraNo.trim(),
			city: form.city.trim(),
			district: form.district.trim(),
			state: form.state.trim(),
			pincode: form.pincode.trim()
		}

		try {
			await dispatch(setupSchool(schoolData)).unwrap()

			// setupSchool should save the returned school
			// in the school Redux slice.
			navigate('/dashboard', { replace: true })
		} catch (err) {
			console.error('School setup failed:', err)
		}
	}

	return (
		<div className='min-h-screen bg-slate-50 flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8'>
			<div className='w-full max-w-4xl'>
				<div className='overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60'>
					{/* Header */}
					<div className='relative overflow-hidden bg-linear-to-br from-indigo-600 via-indigo-600 to-blue-700 px-6 py-8 sm:px-10 sm:py-10'>
						<div className='absolute -right-16 -top-16 h-40 w-40 rounded-full bg-white/10' />
						<div className='absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-white/5' />

						<div className='relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between'>
							<div className='flex items-start gap-4'>
								<div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20 backdrop-blur-sm'>
									<SchoolIcon className='h-7 w-7 text-white' />
								</div>

								<div>
									<div className='mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-50 ring-1 ring-white/10'>
										<ShieldCheck className='h-3.5 w-3.5' />
										Account Setup
									</div>

									<h1 className='text-2xl font-bold tracking-tight text-white sm:text-3xl'>
										School Setup
									</h1>

									<p className='mt-2 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base'>
										Add your school details to complete your account and start
										managing your MDM operations.
									</p>
								</div>
							</div>

							<div className='hidden sm:flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white/10 ring-1 ring-white/10'>
								<Building2 className='h-10 w-10 text-white/90' />
							</div>
						</div>
					</div>

					{/* Progress */}
					<div className='border-b border-slate-200 bg-slate-50/80 px-6 py-4 sm:px-10'>
						<div className='flex items-center gap-3'>
							<div className='flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-white'>
								<CheckCircle2 className='h-5 w-5' />
							</div>

							<div className='h-px flex-1 bg-indigo-200' />

							<div className='flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-600'>
								<span className='text-xs font-bold'>2</span>
							</div>

							<div className='h-px flex-1 bg-slate-200' />

							<div className='flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-400'>
								<span className='text-xs font-bold'>3</span>
							</div>
						</div>

						<div className='mt-2 flex justify-between text-[11px] font-medium'>
							<span className='text-indigo-600'>Account</span>
							<span className='text-indigo-600'>School Setup</span>
							<span className='text-slate-400'>Dashboard</span>
						</div>
					</div>

					{/* Form */}
					<div className='px-6 py-7 sm:px-10 sm:py-9'>
						<div className='mb-7'>
							<div className='flex items-center gap-3'>
								<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
									<Building2 className='h-5 w-5' />
								</div>

								<div>
									<h2 className='text-lg font-bold text-slate-900'>
										School Information
									</h2>
									<p className='text-sm text-slate-500'>
										Enter the basic details of your school.
									</p>
								</div>
							</div>
						</div>

						{/* Error */}
						{error && (
							<div className='mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700'>
								<div className='mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-100'>
									<span className='text-xs font-bold'>!</span>
								</div>

								<div>
									<p className='font-semibold'>Unable to save school</p>
									<p className='mt-0.5 text-red-600'>{error}</p>
								</div>
							</div>
						)}

						<form onSubmit={submit} className='space-y-7'>
							{/* Basic Details */}
							<div>
								<div className='mb-4 flex items-center gap-2'>
									<div className='h-1.5 w-1.5 rounded-full bg-indigo-600' />
									<h3 className='text-sm font-semibold uppercase tracking-wide text-slate-700'>
										Basic Details
									</h3>
								</div>

								<div className='grid grid-cols-1 gap-5 md:grid-cols-2'>
									<Input
										label='School name'
										name='name'
										placeholder='Enter school name'
										required
										value={form.name}
										onChange={handleChange}
										autoComplete='organization'
									/>
									<Input
										label='Kendra No.'
										name='kendraNo'
										placeholder='Enter Kendra number'
										value={form.kendraNo}
										onChange={handleChange}
										autoComplete='off'
									/>

									<Input
										label='City / Village'
										name='city'
										placeholder='Enter city or village'
										value={form.city}
										onChange={handleChange}
										autoComplete='address-level2'
									/>
								</div>
							</div>

							{/* Location Details */}
							<div>
								<div className='mb-4 flex items-center gap-2'>
									<div className='h-1.5 w-1.5 rounded-full bg-indigo-600' />
									<h3 className='text-sm font-semibold uppercase tracking-wide text-slate-700'>
										Location Details
									</h3>
								</div>

								<div className='grid grid-cols-1 gap-5 md:grid-cols-2'>
									<Input
										label='District'
										name='district'
										placeholder='Enter district'
										value={form.district}
										onChange={handleChange}
										autoComplete='address-level2'
									/>

									<Input
										label='State'
										name='state'
										placeholder='Enter state'
										value={form.state}
										onChange={handleChange}
										autoComplete='address-level1'
									/>

									<div className='md:col-span-2'>
										<Input
											label='School address'
											name='address'
											placeholder='Enter complete school address'
											value={form.address}
											onChange={handleChange}
											autoComplete='street-address'
										/>
									</div>

									<Input
										label='Pincode'
										name='pincode'
										placeholder='Enter 6-digit pincode'
										value={form.pincode}
										onChange={handleChange}
										autoComplete='postal-code'
										maxLength={6}
									/>
								</div>
							</div>

							{/* Information */}
							<div className='flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4'>
								<div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm'>
									<MapPin className='h-4.5 w-4.5' />
								</div>

								<div>
									<p className='text-sm font-semibold text-slate-800'>
										Keep your school information accurate
									</p>

									<p className='mt-1 text-xs leading-5 text-slate-600'>
										These details are used throughout the management system for
										school records and reports.
									</p>
								</div>
							</div>

							{/* Submit */}
							<div className='border-t border-slate-200 pt-6'>
								<Button
									type='submit'
									loading={loading}
									disabled={loading || !form.name.trim()}
									className='group min-h-12.5! rounded-xl bg-indigo-600 shadow-lg shadow-indigo-200 hover:bg-indigo-700'
								>
									<span>
										{loading ? 'Saving School...' : 'Save School & Continue'}
									</span>

									{!loading && (
										<ArrowRight className='h-4.5 w-4.5 transition-transform duration-200 group-hover:translate-x-0.5' />
									)}
								</Button>
							</div>
						</form>
					</div>

					{/* Footer */}
					<div className='border-t border-slate-200 bg-slate-50 px-6 py-4 sm:px-10'>
						<div className='flex flex-col gap-2 text-center text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:text-left'>
							<p>
								Your school information is securely associated with your
								account.
							</p>

							<div className='flex items-center justify-center gap-1.5 text-slate-400'>
								<ShieldCheck className='h-3.5 w-3.5' />
								<span>Secure Setup</span>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}
