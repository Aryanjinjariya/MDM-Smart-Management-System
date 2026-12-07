import {
	ChevronDown,
	LogOut,
	Menu,
	School,
	Settings,
	User,
	UserRound
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'

import { logoutUser } from '../../features/auth/authSlice'

function Header({ onMenu }) {
	const dispatch = useDispatch()
	const navigate = useNavigate()

	const [schoolOpen, setSchoolOpen] = useState(false)
	const [userOpen, setUserOpen] = useState(false)

	const schoolRef = useRef(null)
	const userRef = useRef(null)

	const user = useSelector(state => state.auth.user)
	const schoolState = useSelector(state => state.school)

	const school = schoolState?.school || schoolState?.data || null

	const schoolName =
		school?.name ||
		(typeof user?.school === 'object' ? user.school?.name : null) ||
		'School Management'

	const userName = user?.name || 'User'

	const initials = userName
		.trim()
		.split(/\s+/)
		.slice(0, 2)
		.map(name => name.charAt(0).toUpperCase())
		.join('')

	// Close dropdowns when clicking outside
	useEffect(() => {
		const handleOutsideClick = event => {
			if (!schoolRef.current?.contains(event.target)) {
				setSchoolOpen(false)
			}

			if (!userRef.current?.contains(event.target)) {
				setUserOpen(false)
			}
		}

		const handleEscape = event => {
			if (event.key === 'Escape') {
				setSchoolOpen(false)
				setUserOpen(false)
			}
		}

		document.addEventListener('mousedown', handleOutsideClick)
		document.addEventListener('keydown', handleEscape)

		return () => {
			document.removeEventListener('mousedown', handleOutsideClick)
			document.removeEventListener('keydown', handleEscape)
		}
	}, [])

	const handleSchoolClick = () => {
		setSchoolOpen(prev => !prev)
		setUserOpen(false)
	}

	const handleUserClick = () => {
		setUserOpen(prev => !prev)
		setSchoolOpen(false)
	}

	const handleNavigate = path => {
		setSchoolOpen(false)
		setUserOpen(false)
		navigate(path)
	}

	const handleLogout = async () => {
		setUserOpen(false)

		dispatch(logoutUser())

		navigate('/login', {
			replace: true
		})
	}

	return (
		<header className='sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur'>
			<div className='flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8'>
				{/* LEFT SECTION */}
				<div className='flex min-w-0 items-center gap-3'>
					{/* Mobile Menu */}
					<button
						type='button'
						onClick={onMenu}
						aria-label='Open navigation menu'
						className='flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 lg:hidden'
					>
						<Menu className='h-5 w-5' />
					</button>

					{/* Brand */}
					<div className='flex min-w-0 items-center gap-3'>
						<div className='hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-blue-600 shadow-sm sm:flex'>
							<School className='h-5 w-5 text-white' />
						</div>

						<div className='min-w-0'>
							<h1 className='truncate text-sm font-bold text-slate-900 sm:text-base'>
								MDM Smart Management
							</h1>

							<p className='hidden truncate text-xs text-slate-500 sm:block'>
								School Meal & Stock Management
							</p>
						</div>
					</div>
				</div>

				{/* RIGHT SECTION */}
				<div className='flex items-center gap-2 sm:gap-3'>
					{/* SCHOOL DROPDOWN */}
					<div ref={schoolRef} className='relative hidden md:block'>
						<button
							type='button'
							onClick={handleSchoolClick}
							aria-expanded={schoolOpen}
							className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition-all ${
								schoolOpen
									? 'border-indigo-200 bg-indigo-50'
									: 'border-slate-200 bg-slate-50 hover:border-indigo-200 hover:bg-indigo-50'
							}`}
						>
							<div className='flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600'>
								<School className='h-3.5 w-3.5' />
							</div>

							<div className='max-w-45 text-left'>
								<p className='text-[10px] font-medium uppercase tracking-wide text-slate-400'>
									School
								</p>

								<p className='truncate text-xs font-semibold text-slate-700'>
									{schoolName}
								</p>
							</div>

							<ChevronDown
								className={`h-4 w-4 text-slate-400 transition-transform ${schoolOpen ? 'rotate-180' : ''}`}
							/>
						</button>

						{schoolOpen && (
							<div className='absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl'>
								<div className='border-b border-slate-100 bg-slate-50 px-4 py-3'>
									<p className='text-xs font-semibold uppercase tracking-wide text-slate-400'>
										School Details
									</p>

									<p className='mt-1 truncate text-sm font-bold text-slate-800'>
										{schoolName}
									</p>
								</div>

								<button
									type='button'
									onClick={() => handleNavigate('/dashboard/school')}
									className='flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-600'
								>
									<School className='h-4 w-4' />
									View School Information
								</button>
							</div>
						)}
					</div>

					{/* Divider */}
					<div className='hidden h-8 w-px bg-slate-200 sm:block' />

					{/* ADMINISTRATOR DROPDOWN */}
					<div ref={userRef} className='relative'>
						<button
							type='button'
							onClick={handleUserClick}
							aria-expanded={userOpen}
							className={`flex items-center gap-2 rounded-xl border border-transparent p-1.5 transition hover:border-slate-200 hover:bg-slate-50 ${
								userOpen ? 'border-slate-200 bg-slate-50' : ''
							}`}
						>
							<div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 to-blue-600 text-xs font-bold text-white shadow-sm'>
								{initials || <User className='h-4 w-4' />}
							</div>

							<div className='hidden max-w-32.5 text-left sm:block'>
								<p className='truncate text-sm font-semibold text-slate-800'>
									{userName}
								</p>

								<p className='truncate text-[11px] text-slate-500'>
									Administrator
								</p>
							</div>

							<ChevronDown
								className={`hidden h-4 w-4 text-slate-400 transition-transform sm:block ${userOpen ? 'rotate-180' : ''}`}
							/>
						</button>

						{userOpen && (
							<div className='absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl'>
								{/* User Information */}
								<div className='border-b border-slate-100 bg-slate-50 px-4 py-4'>
									<div className='flex items-center gap-3'>
										<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 to-blue-600 text-sm font-bold text-white'>
											{initials || <User className='h-4 w-4' />}
										</div>

										<div className='min-w-0'>
											<p className='truncate text-sm font-bold text-slate-800'>
												{userName}
											</p>

											<p className='truncate text-xs text-slate-500'>
												Administrator
											</p>
										</div>
									</div>
								</div>

								{/* Profile */}
								<button
									type='button'
									onClick={() => handleNavigate('/dashboard/profile')}
									className='flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-600'
								>
									<UserRound className='h-4 w-4' />
									My Profile
								</button>

								{/* Settings */}
								<button
									type='button'
									onClick={() => handleNavigate('/dashboard/settings')}
									className='flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-600'
								>
									<Settings className='h-4 w-4' />
									Settings
								</button>

								<div className='border-t border-slate-100' />

								{/* Logout */}
								<button
									type='button'
									onClick={handleLogout}
									className='flex w-full items-center gap-3 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50'
								>
									<LogOut className='h-4 w-4' />
									Logout
								</button>
							</div>
						)}
					</div>
				</div>
			</div>
		</header>
	)
}

export default Header
