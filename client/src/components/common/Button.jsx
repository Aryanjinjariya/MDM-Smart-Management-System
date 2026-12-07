function Button({
	children,
	type = 'button',
	loading = false,
	disabled = false,
	className = '',
	onClick
}) {
	return (
		<button
			type={type}
			disabled={disabled || loading}
			onClick={onClick}
			className={`
				w-full
				px-5
				py-2.5
				rounded-xl
				bg-indigo-600
				hover:bg-indigo-700
				active:bg-indigo-800
				text-white
				font-semibold
				text-sm
				flex
				items-center
				justify-center
				gap-2
				transition-all
				duration-200
				shadow-sm
				shadow-indigo-200
				disabled:opacity-60
				disabled:cursor-not-allowed
				${className}
			`}
		>
			{loading && (
				<span className='w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin' />
			)}

			{children}
		</button>
	)
}
export default Button
