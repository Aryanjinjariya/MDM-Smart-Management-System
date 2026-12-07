import { X } from 'lucide-react'

function Modal({ open, title, onClose, children, footer, size = 'md' }) {
	if (!open) return null

	const sizes = {
		sm: 'max-w-md',
		md: 'max-w-lg',
		lg: 'max-w-2xl',
		xl: 'max-w-4xl'
	}

	return (
		<div
			className='fixed inset-0 z-100 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm'
			onMouseDown={onClose}
			role='dialog'
			aria-modal='true'
			aria-labelledby='modal-title'
		>
			<div
				className={`
					flex max-h-[90vh] w-full ${sizes[size] || sizes.md}
					flex-col overflow-hidden
					rounded-2xl border border-slate-200
					bg-white shadow-2xl shadow-slate-900/20
					animate-in fade-in zoom-in-95 duration-200
				`}
				onMouseDown={e => e.stopPropagation()}
			>
				{/* Header */}
				<div className='flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-6'>
					<div className='min-w-0 pr-4'>
						<h3
							id='modal-title'
							className='truncate text-lg font-bold text-slate-900'
						>
							{title}
						</h3>
					</div>

					<button
						type='button'
						onClick={onClose}
						aria-label='Close modal'
						className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 transition-all duration-200 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-700 active:scale-95'
					>
						<X className='h-5 w-5' />
					</button>
				</div>

				{/* Body */}
				<div className='min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6'>
					{children}
				</div>

				{/* Footer */}
				{footer && (
					<div className='shrink-0 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6'>
						<div className='flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end'>
							{footer}
						</div>
					</div>
				)}
			</div>
		</div>
	)
}
export default Modal
