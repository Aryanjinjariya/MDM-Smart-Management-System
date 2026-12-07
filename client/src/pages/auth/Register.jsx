import { ShieldCheck, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'

import Button from '../../components/common/Button'
import Input from '../../components/common/Input'
import { clearAuthError, registerUser } from '../../features/auth/authSlice'

export default function Register() {
	const dispatch = useDispatch()
	const navigate = useNavigate()

	const { loading, error } = useSelector(state => state.auth)

	const [form, setForm] = useState({
		name: '',
		email: '',
		phone: '',
		password: ''
	})

	const handleChange = e => {
		const { name, value } = e.target

		setForm(prev => ({
			...prev,
			[name]: value
		}))

		if (error) {
			dispatch(clearAuthError())
		}
	}

	const submit = async e => {
		e.preventDefault()

		const result = await dispatch(registerUser(form))

		if (registerUser.fulfilled.match(result)) {
			navigate('/login', {
				replace: true,
				state: {
					message: 'Registration successful. Please login.'
				}
			})
		}
	}

	return (
		<div className='min-h-screen bg-slate-50 flex items-center justify-center px-4 py-8'>
			{/* Background decoration */}
			<div className='fixed inset-0 overflow-hidden pointer-events-none'>
				<div
					className='
					absolute
					-top-32
					-left-32
					w-96
					h-96
					bg-indigo-100
					rounded-full
					blur-3xl
					opacity-60
				'
				/>

				<div
					className='
					absolute
					-bottom-32
					-right-32
					w-96
					h-96
					bg-blue-100
					rounded-full
					blur-3xl
					opacity-60
				'
				/>
			</div>

			<div className='relative w-full max-w-md'>
				{/* Main Card */}
				<div
					className='
					bg-white
					border
					border-slate-200
					rounded-2xl
					shadow-xl
					shadow-slate-200/60
					p-7
					sm:p-9
				'
				>
					{/* Header */}
					<div className='text-center mb-8'>
						{/* Logo */}
						<div className='flex justify-center mb-5'>
							<div
								className='
								w-14
								h-14
								rounded-2xl
								bg-gradient-to-br
								from-indigo-600
								to-blue-600
								flex
								items-center
								justify-center
								shadow-lg
								shadow-indigo-200
							'
							>
								<span
									className='
									text-white
									text-2xl
									font-bold
								'
								>
									M
								</span>
							</div>
						</div>

						<h1
							className='
							text-2xl
							sm:text-3xl
							font-bold
							text-slate-900
							tracking-tight
						'
						>
							Create Account
						</h1>

						<p
							className='
							mt-2
							text-sm
							text-slate-500
						'
						>
							Create your account to manage school records
						</p>
					</div>

					{/* Error */}
					{error && (
						<div
							className='
							mb-5
							rounded-xl
							border
							border-red-200
							bg-red-50
							px-4
							py-3
						'
						>
							<div
								className='
								flex
								items-start
								gap-3
							'
							>
								<div
									className='
									mt-1
									h-2
									w-2
									rounded-full
									bg-red-500
									shrink-0
								'
								/>

								<div>
									<p
										className='
										text-sm
										font-medium
										text-red-800
									'
									>
										Registration failed
									</p>

									<p
										className='
										mt-0.5
										text-sm
										text-red-600
									'
									>
										{error}
									</p>
								</div>
							</div>
						</div>
					)}

					{/* Form */}
					<form onSubmit={submit} className='space-y-5'>
						{/* Full Name */}
						<Input
							label='Full Name'
							name='name'
							type='text'
							placeholder='Enter your full name'
							required
							autoComplete='name'
							value={form.name}
							onChange={handleChange}
						/>

						{/* Email */}
						<Input
							label='Email Address'
							name='email'
							type='email'
							placeholder='you@example.com'
							required
							autoComplete='email'
							value={form.email}
							onChange={handleChange}
						/>

						{/* Phone */}
						<Input
							label='Phone Number'
							name='phone'
							type='tel'
							placeholder='Enter your phone number'
							required
							autoComplete='tel'
							value={form.phone}
							onChange={handleChange}
						/>

						{/* Password */}
						<Input
							label='Password'
							name='password'
							type='password'
							placeholder='Minimum 6 characters'
							required
							minLength={6}
							autoComplete='new-password'
							value={form.password}
							onChange={handleChange}
						/>

						{/* Register Button */}
						<div className='pt-2'>
							<Button type='submit' loading={loading} className='w-full'>
								{!loading && <UserPlus size={18} strokeWidth={2} />}

								{loading ? 'Creating account...' : 'Create account'}
							</Button>
						</div>
					</form>

					{/* Divider */}
					<div className='relative my-7'>
						<div
							className='
							absolute
							inset-0
							flex
							items-center
						'
						>
							<div
								className='
								w-full
								border-t
								border-slate-200
							'
							/>
						</div>

						<div
							className='
							relative
							flex
							justify-center
						'
						>
							<span
								className='
								bg-white
								px-3
								text-xs
								text-slate-400
							'
							>
								MDM Smart Management
							</span>
						</div>
					</div>

					{/* Login Link */}
					<p
						className='
						text-center
						text-sm
						text-slate-500
					'
					>
						Already have an account?{' '}
						<Link
							to='/login'
							className='
								font-semibold
								text-indigo-600
								hover:text-indigo-700
								transition-colors
							'
						>
							Login
						</Link>
					</p>

					{/* Security */}
					<div
						className='
						mt-6
						flex
						items-center
						justify-center
						gap-2
						text-xs
						text-slate-400
					'
					>
						<ShieldCheck size={15} />

						<span>Your account is securely protected</span>
					</div>
				</div>

				{/* Footer */}
				<p
					className='
					text-center
					text-xs
					text-slate-400
					mt-6
				'
				>
					© {new Date().getFullYear()} MDM Smart Management
				</p>
			</div>
		</div>
	)
}
