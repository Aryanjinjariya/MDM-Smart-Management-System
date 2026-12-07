import { useCallback, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'

import Header from './Header'
import Sidebar from './Sidebar'

function DashboardLayout() {
	const [open, setOpen] = useState(false)

	const closeSidebar = useCallback(() => {
		setOpen(false)
	}, [])

	const openSidebar = useCallback(() => {
		setOpen(true)
	}, [])

	// Close mobile sidebar when screen is resized to desktop
	useEffect(() => {
		const handleResize = () => {
			if (window.innerWidth >= 1024) {
				setOpen(false)
			}
		}

		window.addEventListener('resize', handleResize)

		return () => {
			window.removeEventListener('resize', handleResize)
		}
	}, [])

	// Prevent background scrolling while mobile sidebar is open
	useEffect(() => {
		if (!open) return

		const previousOverflow = document.body.style.overflow
		document.body.style.overflow = 'hidden'

		return () => {
			document.body.style.overflow = previousOverflow
		}
	}, [open])

	// Close sidebar using Escape key
	useEffect(() => {
		if (!open) return

		const handleEscape = event => {
			if (event.key === 'Escape') {
				closeSidebar()
			}
		}

		window.addEventListener('keydown', handleEscape)

		return () => {
			window.removeEventListener('keydown', handleEscape)
		}
	}, [open, closeSidebar])

	return (
		<div className='min-h-screen bg-slate-50 text-slate-800'>
			{/* Mobile Sidebar Overlay */}
			<div
				className={`
                    fixed inset-0 z-40 bg-slate-950/50
                    backdrop-blur-[2px] transition-all duration-300
                    lg:hidden
                    ${
											open
												? 'visible opacity-100'
												: 'invisible pointer-events-none opacity-0'
										}
                `}
				onClick={closeSidebar}
				aria-hidden='true'
			/>

			{/* Sidebar */}
			<Sidebar open={open} onClose={closeSidebar} />

			{/* Main Application Area */}
			<div className='min-h-screen transition-[padding] duration-300 lg:pl-72'>
				{/* Header */}
				<Header onMenu={openSidebar} />

				{/* Page Content */}
				<main className='min-h-[calc(100vh-64px)] px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7'>
					<div className='mx-auto w-full max-w-[1600px]'>
						{/* Page Content Container */}
						<div className='min-w-0'>
							<Outlet />
						</div>
					</div>
				</main>

				{/* Footer */}
				<footer className='border-t border-slate-200/80 bg-white/70 px-4 py-4 sm:px-6 lg:px-8'>
					<div className='mx-auto flex w-full max-w-[1600px] flex-col items-center justify-between gap-2 text-center text-xs text-slate-500 sm:flex-row sm:text-left'>
						<p>© {new Date().getFullYear()} MDM Smart Management System</p>

						<p className='font-medium text-slate-400'>
							School Management Dashboard
						</p>
					</div>
				</footer>
			</div>
		</div>
	)
}

export default DashboardLayout
