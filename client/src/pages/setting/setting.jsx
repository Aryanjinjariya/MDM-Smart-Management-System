import {
	Bell,
	Building2,
	CheckCircle2,
	ChevronRight,
	Globe,
	KeyRound,
	Lock,
	LogOut,
	MapPin,
	Save,
	School,
	Settings2,
	ShieldCheck,
	User,
	UserRound
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'

import Button from '../../components/common/Button'
import Input from '../../components/common/Input'
import { logoutUser } from '../../features/auth/authSlice'

const Setting = () => {
	const dispatch = useDispatch()
	const { t, i18n } = useTranslation()

	const user = useSelector(state => state.auth.user)
	const school = useSelector(state => state.school.data)

	const [language, setLanguage] = useState(
		localStorage.getItem('mdm_language') || i18n.resolvedLanguage || 'en'
	)

	const [profile, setProfile] = useState({
		name: '',
		email: '',
		phone: ''
	})

	const [password, setPassword] = useState({
		currentPassword: '',
		newPassword: '',
		confirmPassword: ''
	})

	const [notifications, setNotifications] = useState(
		() => localStorage.getItem('mdm_notifications') !== 'false'
	)

	useEffect(() => {
		const syncLanguage = lng => setLanguage(lng)

		i18n.on('languageChanged', syncLanguage)

		return () => i18n.off('languageChanged', syncLanguage)
	}, [i18n])

	useEffect(() => {
		if (user) {
			setProfile({
				name: user.name || '',
				email: user.email || '',
				phone: user.phone || ''
			})
		}
	}, [user])

	const handleProfileChange = e => {
		const { name, value } = e.target

		setProfile(prev => ({
			...prev,
			[name]: value
		}))
	}

	const saveProfile = () => {
		if (!profile.name.trim()) {
			toast.error(t('fullNameRequired'))
			return
		}

		const updatedUser = {
			...user,
			...profile,
			name: profile.name.trim()
		}

		localStorage.setItem('mdm_user', JSON.stringify(updatedUser))

		toast.success(t('profileSavedLocally'))
	}

	const changePassword = e => {
		e.preventDefault()

		if (!password.currentPassword) {
			toast.error(t('enterCurrentPassword'))
			return
		}

		if (!password.newPassword) {
			toast.error(t('enterNewPassword'))
			return
		}

		if (password.newPassword.length < 6) {
			toast.error(t('passwordMinLength'))
			return
		}

		if (!password.confirmPassword) {
			toast.error(t('confirmNewPassword'))
			return
		}

		if (password.newPassword !== password.confirmPassword) {
			toast.error(t('passwordMismatch'))
			return
		}

		toast.info(t('passwordBackendNotConnected'))
	}

	const handleLanguageChange = async e => {
		const selectedLanguage = e.target.value

		try {
			await i18n.changeLanguage(selectedLanguage)

			localStorage.setItem('mdm_language', selectedLanguage)
			setLanguage(selectedLanguage)

			toast.success(i18n.t('languageChanged'))
		} catch (error) {
			console.error('Language change error:', error)
			toast.error(t('languageChangeFailed'))
		}
	}

	const handleNotificationChange = e => {
		const value = e.target.checked

		setNotifications(value)
		localStorage.setItem('mdm_notifications', String(value))

		toast.success(
			value ? t('notificationsEnabled') : t('notificationsDisabled')
		)
	}

	const logout = () => {
		dispatch(logoutUser())
	}

	const getInitials = () => {
		if (!profile.name) return 'U'

		return profile.name
			.split(' ')
			.filter(Boolean)
			.map(word => word.charAt(0))
			.join('')
			.substring(0, 2)
			.toUpperCase()
	}

	const schoolName = school?.schoolName || school?.name || t('notConfigured')

	return (
		<div className='min-h-screen bg-[#f5f7fb]'>
			<div className='mx-auto max-w-375 space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-8'>
				{/* PAGE HEADER */}
				<section className='relative isolate overflow-hidden rounded-3xl bg-[#172554] shadow-xl shadow-indigo-950/10'>
					<div className='absolute inset-0 -z-10 bg-linear-to-br from-indigo-600 via-blue-700 to-[#172554]' />

					<div className='absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full bg-blue-400/20 blur-3xl' />
					<div className='absolute -bottom-32 left-1/3 -z-10 h-72 w-72 rounded-full bg-indigo-300/20 blur-3xl' />

					<div className='flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:p-10'>
						<div className='flex items-center gap-4'>
							<div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-lg backdrop-blur-md sm:h-16 sm:w-16'>
								<Settings2 size={30} />
							</div>

							<div>
								<div className='mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-200'>
									<span>{t('appName')}</span>
									<ChevronRight size={13} />
									<span>Account</span>
								</div>

								<h1 className='text-2xl font-bold tracking-tight text-white sm:text-3xl'>
									{t('settings')}
								</h1>

								<p className='mt-2 max-w-xl text-sm leading-6 text-blue-100'>
									{t('manageAccount')}
								</p>
							</div>
						</div>

						<div className='flex w-fit items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md'>
							<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300'>
								<ShieldCheck size={22} />
							</div>

							<div>
								<p className='text-sm font-bold text-white'>
									{t('accountSettings')}
								</p>
								<p className='mt-0.5 text-xs text-blue-100'>
									{t('accountStatus')}
								</p>
							</div>
						</div>
					</div>
				</section>

				{/* SUMMARY CARDS */}
				<div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3'>
					<SummaryCard
						icon={<UserRound size={22} />}
						label={t('account')}
						value={profile.name || t('user')}
						description={profile.email || t('noEmail')}
						color='indigo'
					/>

					<SummaryCard
						icon={<School size={22} />}
						label={t('school')}
						value={schoolName}
						description={school ? t('connected') : t('notConfigured')}
						color='emerald'
					/>

					<SummaryCard
						icon={<Bell size={22} />}
						label={t('notifications')}
						value={notifications ? t('enabled') : t('disabled')}
						description={t('receiveNotifications')}
						color='blue'
					/>
				</div>

				{/* MAIN GRID */}
				<div className='grid grid-cols-1 items-start gap-6 xl:grid-cols-12'>
					{/* LEFT CONTENT */}
					<div className='space-y-6 xl:col-span-8'>
						{/* PROFILE SETTINGS */}
						<SettingsCard
							icon={<User size={20} />}
							iconColor='indigo'
							title={t('profile')}
							description={t('personalInformation')}
							badge='01'
						>
							<div className='mb-7 flex flex-col gap-4 rounded-2xl border border-indigo-100 bg-linear-to-r from-indigo-50 via-white to-blue-50 p-5 sm:flex-row sm:items-center'>
								<div className='flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 to-blue-600 text-xl font-bold text-white shadow-lg shadow-indigo-200'>
									{getInitials()}
								</div>

								<div className='min-w-0 flex-1'>
									<p className='text-lg font-bold text-slate-900'>
										{profile.name || t('user')}
									</p>
									<p className='mt-1 truncate text-sm text-slate-500'>
										{profile.email || t('noEmail')}
									</p>

									<div className='mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-600'>
										<CheckCircle2 size={14} />
										{t('active')}
									</div>
								</div>

								<div className='hidden rounded-xl bg-white p-3 text-indigo-600 shadow-sm sm:block'>
									<UserRound size={27} />
								</div>
							</div>

							<div className='mb-5 flex items-center gap-2'>
								<div className='h-5 w-1 rounded-full bg-indigo-600' />
								<h3 className='text-sm font-bold text-slate-800'>
									Personal Details
								</h3>
							</div>

							<div className='grid grid-cols-1 gap-5 md:grid-cols-2'>
								<Input
									label={t('fullName')}
									name='name'
									value={profile.name}
									onChange={handleProfileChange}
									placeholder={t('enterName')}
									required
								/>

								<Input
									label={t('email')}
									name='email'
									type='email'
									value={profile.email}
									disabled
									placeholder={t('email')}
								/>

								<Input
									label={t('phone')}
									name='phone'
									value={profile.phone}
									onChange={handleProfileChange}
									placeholder={t('enterPhone')}
								/>
							</div>

							<div className='mt-7 flex flex-col justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center'>
								<p className='text-xs leading-5 text-slate-400'>
									Your account information and contact details.
								</p>

								<div className='w-full sm:w-auto'>
									<Button
										onClick={saveProfile}
										className='flex! w-full! items-center! justify-center! gap-2 sm:w-auto! sm:min-w-42.5!'
									>
										<Save size={17} />
										{t('saveProfile')}
									</Button>
								</div>
							</div>
						</SettingsCard>

						{/* SCHOOL INFORMATION */}
						<SettingsCard
							icon={<School size={20} />}
							iconColor='emerald'
							title={t('schoolInformation')}
							description='View your registered school details.'
							badge='02'
						>
							{school ? (
								<>
									<div className='mb-5 flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4'>
										<div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700'>
											<Building2 size={23} />
										</div>

										<div className='min-w-0'>
											<p className='truncate text-sm font-bold text-slate-800'>
												{school.schoolName || school.name || t('school')}
											</p>
											<p className='mt-1 text-xs font-medium text-emerald-700'>
												{t('connected')}
											</p>
										</div>

										<CheckCircle2
											className='ml-auto shrink-0 text-emerald-600'
											size={22}
										/>
									</div>

									<div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
										<DetailCard
											icon={<School size={17} />}
											label={t('schoolName')}
											value={
												school.schoolName || school.name || t('notAvailable')
											}
										/>

										<DetailCard
											icon={<ShieldCheck size={17} />}
											label={t('schoolCode')}
											value={school.schoolCode || t('notAvailable')}
										/>

										<DetailCard
											icon={<MapPin size={17} />}
											label={t('district')}
											value={school.district || t('notAvailable')}
										/>

										<DetailCard
											icon={<Globe size={17} />}
											label={t('taluka')}
											value={school.taluka || t('notAvailable')}
										/>
									</div>
								</>
							) : (
								<div className='rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center'>
									<div className='mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm'>
										<Building2 size={27} />
									</div>

									<h3 className='mt-4 text-base font-bold text-slate-800'>
										{t('schoolNotConfigured')}
									</h3>

									<p className='mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500'>
										{t('completeSchoolSetup')}
									</p>
								</div>
							)}
						</SettingsCard>

						{/* SECURITY SETTINGS */}
						<SettingsCard
							icon={<Lock size={20} />}
							iconColor='amber'
							title={t('security')}
							description={t('changeAccountPassword')}
							badge='03'
						>
							<div className='mb-6 flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50/70 p-4'>
								<div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700'>
									<KeyRound size={20} />
								</div>

								<div>
									<p className='text-sm font-bold text-amber-900'>
										{t('security')}
									</p>
									<p className='mt-1 text-xs leading-5 text-amber-700'>
										{t('passwordHint')}
									</p>
								</div>
							</div>

							<form onSubmit={changePassword}>
								<div className='grid grid-cols-1 gap-5 md:grid-cols-2'>
									<div className='md:col-span-2'>
										<Input
											label={t('currentPassword')}
											name='currentPassword'
											type='password'
											value={password.currentPassword}
											onChange={e =>
												setPassword(prev => ({
													...prev,
													currentPassword: e.target.value
												}))
											}
											placeholder={t('enterCurrentPassword')}
										/>
									</div>

									<Input
										label={t('newPassword')}
										name='newPassword'
										type='password'
										value={password.newPassword}
										onChange={e =>
											setPassword(prev => ({
												...prev,
												newPassword: e.target.value
											}))
										}
										placeholder={t('enterNewPassword')}
									/>

									<Input
										label={t('confirmPassword')}
										name='confirmPassword'
										type='password'
										value={password.confirmPassword}
										onChange={e =>
											setPassword(prev => ({
												...prev,
												confirmPassword: e.target.value
											}))
										}
										placeholder={t('confirmNewPassword')}
									/>
								</div>

								<div className='mt-7 flex justify-end border-t border-slate-100 pt-5'>
									<div className='w-full sm:w-auto'>
										<Button
											type='submit'
											className='flex! w-full! items-center! justify-center! gap-2 sm:w-auto! sm:min-w-47.5!'
										>
											<Lock size={17} />
											{t('changePassword')}
										</Button>
									</div>
								</div>
							</form>
						</SettingsCard>
					</div>

					{/* RIGHT SIDEBAR */}
					<div className='space-y-6 xl:col-span-4'>
						{/* PREFERENCES */}
						<SettingsCard
							icon={<Globe size={20} />}
							iconColor='blue'
							title={t('preferences')}
							description={t('customizeExperience')}
							badge='04'
							compact
						>
							<div>
								<div className='mb-4 flex items-center gap-3'>
									<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600'>
										<Globe size={19} />
									</div>

									<div>
										<p className='text-sm font-bold text-slate-800'>
											{t('language')}
										</p>
										<p className='mt-1 text-xs text-slate-500'>
											{t('selectLanguage')}
										</p>
									</div>
								</div>

								<select
									value={language}
									onChange={handleLanguageChange}
									className='h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 outline-none transition hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-50'
								>
									<option value='en'>English</option>
									<option value='gu'>ગુજરાતી</option>
									<option value='hi'>हिन्दी</option>
								</select>
							</div>

							<div className='mt-6 border-t border-slate-100 pt-6'>
								<div className='flex items-center justify-between gap-3'>
									<div className='flex items-center gap-3'>
										<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
											<Bell size={19} />
										</div>

										<div>
											<p className='text-sm font-bold text-slate-800'>
												{t('notifications')}
											</p>
											<p className='mt-1 text-xs text-slate-500'>
												{t('receiveNotifications')}
											</p>
										</div>
									</div>

									<label className='relative inline-flex shrink-0 cursor-pointer items-center'>
										<input
											type='checkbox'
											className='peer sr-only'
											checked={notifications}
											onChange={handleNotificationChange}
										/>

										<div className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-indigo-600 peer-focus:ring-4 peer-focus:ring-indigo-100 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:border after:border-slate-300 after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full peer-checked:after:border-white" />
									</label>
								</div>
							</div>
						</SettingsCard>

						{/* ACCOUNT STATUS */}
						<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
							<div className='border-b border-slate-100 bg-linear-to-r from-emerald-50 to-white p-5'>
								<div className='flex items-center gap-3'>
									<div className='flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700'>
										<ShieldCheck size={22} />
									</div>

									<div>
										<h2 className='text-base font-bold text-slate-900'>
											{t('accountStatus')}
										</h2>
										<p className='mt-1 text-xs text-slate-500'>
											{t('currentAccountInfo')}
										</p>
									</div>
								</div>
							</div>

							<div className='space-y-4 p-5'>
								<StatusRow label={t('account')} value={t('active')} active />

								<StatusRow
									label={t('school')}
									value={school ? t('connected') : t('pending')}
									active={Boolean(school)}
								/>

								<StatusRow
									label={t('notifications')}
									value={notifications ? t('enabled') : t('disabled')}
									active={notifications}
								/>
							</div>
						</div>

						{/* LOGOUT */}
						<div className='overflow-hidden rounded-2xl border border-red-100 bg-white shadow-sm'>
							<div className='border-b border-red-100 bg-linear-to-r from-red-50 to-orange-50 p-5'>
								<div className='flex items-center gap-3'>
									<div className='flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-600'>
										<LogOut size={21} />
									</div>

									<div>
										<h2 className='text-base font-bold text-slate-900'>
											{t('account')}
										</h2>
										<p className='mt-1 text-xs text-slate-500'>
											{t('signOutAccount')}
										</p>
									</div>
								</div>
							</div>

							<div className='p-5'>
								<p className='mb-5 text-sm leading-6 text-slate-500'>
									{t('logoutDescription')}
								</p>

								<Button
									onClick={logout}
									className='flex! w-full! items-center! justify-center! gap-2 bg-red-600! shadow-none! hover:bg-red-700!'
								>
									<LogOut size={17} />
									{t('logout')}
								</Button>
							</div>
						</div>

						{/* SECURITY NOTE */}
						<div className='rounded-2xl border border-indigo-100 bg-indigo-50/70 p-5'>
							<div className='flex gap-3'>
								<div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm'>
									<Lock size={18} />
								</div>

								<div>
									<h3 className='text-sm font-bold text-indigo-950'>
										{t('security')}
									</h3>
									<p className='mt-1 text-xs leading-5 text-indigo-700'>
										Keep your account credentials private and sign out when
										using a shared computer.
									</p>
								</div>
							</div>
						</div>
					</div>
				</div>

				{/* FOOTER */}
				<footer className='flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-5 text-center shadow-sm sm:flex-row sm:text-left'>
					<div className='flex items-center gap-2'>
						<div className='flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600'>
							<School size={17} />
						</div>

						<div>
							<p className='text-sm font-bold text-slate-800'>{t('appName')}</p>
							<p className='mt-0.5 text-xs text-slate-400'>
								{t('accountApplicationSettings')}
							</p>
						</div>
					</div>

					<div className='flex items-center gap-2 text-xs font-medium text-slate-400'>
						<ShieldCheck size={15} />
						{t('accountSettings')}
					</div>
				</footer>
			</div>
		</div>
	)
}

/* =========================================
   SUMMARY CARD
========================================= */

const SummaryCard = ({ icon, label, value, description, color }) => {
	const colors = {
		indigo: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
		emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
		blue: 'bg-blue-50 text-blue-600 ring-blue-100'
	}

	return (
		<div className='group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-slate-200/50'>
			<div className='flex items-start justify-between gap-3'>
				<div className='min-w-0 flex-1'>
					<p className='text-xs font-bold uppercase tracking-wider text-slate-400'>
						{label}
					</p>

					<p className='mt-3 truncate text-lg font-bold text-slate-900'>
						{value}
					</p>

					<p className='mt-1 truncate text-xs text-slate-500'>{description}</p>
				</div>

				<div
					className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 transition group-hover:scale-105 ${colors[color]}`}
				>
					{icon}
				</div>
			</div>
		</div>
	)
}

/* =========================================
   SETTINGS CARD
========================================= */

const SettingsCard = ({
	icon,
	iconColor,
	title,
	description,
	badge,
	children,
	compact = false
}) => {
	const colors = {
		indigo: 'bg-indigo-50 text-indigo-600',
		emerald: 'bg-emerald-50 text-emerald-600',
		amber: 'bg-amber-50 text-amber-600',
		blue: 'bg-blue-50 text-blue-600'
	}

	return (
		<section className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:shadow-md'>
			<div
				className={`flex items-center gap-3 border-b border-slate-100 ${compact ? 'p-5' : 'p-5 sm:px-6 sm:py-5'}`}
			>
				<div
					className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${colors[iconColor]}`}
				>
					{icon}
				</div>

				<div className='min-w-0 flex-1'>
					<h2 className='text-base font-bold text-slate-900'>{title}</h2>
					<p className='mt-1 text-xs leading-5 text-slate-500 sm:text-sm'>
						{description}
					</p>
				</div>

				{badge && (
					<span className='rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-400'>
						{badge}
					</span>
				)}
			</div>

			<div className={compact ? 'p-5' : 'p-5 sm:p-6'}>{children}</div>
		</section>
	)
}

/* =========================================
   SCHOOL DETAIL CARD
========================================= */

const DetailCard = ({ icon, label, value }) => (
	<div className='rounded-xl border border-slate-200 bg-white p-4 transition duration-200 hover:border-indigo-200 hover:bg-indigo-50/30'>
		<div className='mb-3 flex items-center gap-2 text-indigo-500'>
			{icon}
			<p className='text-xs font-bold uppercase tracking-wide text-slate-400'>
				{label}
			</p>
		</div>

		<p className='wrap-break-word text-sm font-bold text-slate-800'>{value}</p>
	</div>
)

/* =========================================
   ACCOUNT STATUS ROW
========================================= */

const StatusRow = ({ label, value, active = false }) => (
	<div className='flex items-center justify-between gap-3'>
		<span className='text-sm font-medium text-slate-500'>{label}</span>

		<span
			className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${active ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}
		>
			<span
				className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-amber-500'}`}
			/>
			{value}
		</span>
	</div>
)

export default Setting
