import { LogIn, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'

import Button from '../../components/common/Button'
import Input from '../../components/common/input'
import { clearAuthError, loginUser } from '../../features/auth/authSlice'

export default function Login() {
	const dispatch = useDispatch()
	const navigate = useNavigate()

	const { loading, error, token, user } = useSelector(state => state.auth)

	const [form, setForm] = useState({
		email: '',
		password: ''
	})

	// Redirect already logged-in users
	useEffect(() => {
		if (token) {
			const hasSchool = !!(user?.school || user?.isSchoolSetup)

			navigate(hasSchool ? '/dashboard' : '/setup', { replace: true })
		}
	}, [token, user, navigate])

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

		try {
			const result = await dispatch(loginUser(form)).unwrap()

			const hasSchool = !!(result.user?.school || result.user?.isSchoolSetup)

			if (hasSchool) {
				navigate('/dashboard', { replace: true })
			} else {
				navigate('/setup', { replace: true })
			}
		} catch (err) {
			console.error('Login error:', err)
		}
	}

	return (
		<div className='relative flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8'>
			{/* Background */}
			<div className='pointer-events-none fixed inset-0 overflow-hidden'>
				<div className='absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-100 opacity-60 blur-3xl' />
				<div className='absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-blue-100 opacity-60 blur-3xl' />
			</div>

			<div className='relative w-full max-w-md'>
				{/* Login Card */}
				<div className='rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9'>
					{/* Header */}
					<div className='mb-8 text-center'>
						<div className='mb-5 flex justify-center'>
							<div className='flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 to-blue-600 shadow-lg shadow-indigo-200'>
								<span className='text-2xl font-bold text-white'>M</span>
							</div>
						</div>

						<h1 className='text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl'>
							Welcome back
						</h1>

						<p className='mt-2 text-sm text-slate-500'>
							Sign in to your MDM Smart Management account
						</p>
					</div>

					{/* Error */}
					{error && (
						<div className='mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3'>
							<div className='flex items-start gap-3'>
								<div className='mt-1 h-2 w-2 shrink-0 rounded-full bg-red-500' />

								<div>
									<p className='text-sm font-semibold text-red-800'>
										Login failed
									</p>

									<p className='mt-0.5 text-sm text-red-600'>{error}</p>
								</div>
							</div>
						</div>
					)}

					{/* Form */}
					<form onSubmit={submit} className='space-y-5'>
						<Input
							label='Email address'
							name='email'
							type='email'
							placeholder='you@example.com'
							required
							autoComplete='email'
							value={form.email}
							onChange={handleChange}
						/>

						<Input
							label='Password'
							name='password'
							type='password'
							placeholder='Enter your password'
							required
							autoComplete='current-password'
							value={form.password}
							onChange={handleChange}
						/>

						<div className='pt-2'>
							<Button type='submit' loading={loading} className='w-full'>
								{!loading && <LogIn size={18} strokeWidth={2} />}

								{loading ? 'Signing in...' : 'Sign in'}
							</Button>
						</div>
					</form>

					{/* Divider */}
					<div className='relative my-7'>
						<div className='absolute inset-0 flex items-center'>
							<div className='w-full border-t border-slate-200' />
						</div>

						<div className='relative flex justify-center'>
							<span className='bg-white px-3 text-xs text-slate-400'>
								MDM Smart Management
							</span>
						</div>
					</div>

					{/* Register */}
					<p className='text-center text-sm text-slate-500'>
						Don't have an account?{' '}
						<Link
							to='/register'
							className='font-semibold text-indigo-600 transition-colors hover:text-indigo-700'
						>
							Create account
						</Link>
					</p>

					{/* Security */}
					<div className='mt-6 flex items-center justify-center gap-2 text-xs text-slate-400'>
						<ShieldCheck size={15} />
						<span>Secure authentication</span>
					</div>
				</div>

				{/* Footer */}
				<p className='mt-6 text-center text-xs text-slate-400'>
					© {new Date().getFullYear()} MDM Smart Management
				</p>
			</div>
		</div>
	)
}
