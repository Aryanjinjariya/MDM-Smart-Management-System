function Input({
	label,
	name,
	type = 'text',
	placeholder = '',
	value,
	onChange,
	required = false,
	minLength,
	autoComplete
}) {
	return (
		<div className='w-full'>
			{label && (
				<label
					htmlFor={name}
					className='block mb-1.5 text-sm font-medium text-slate-700'
				>
					{label}
					{required && <span className='text-red-500 ml-1'>*</span>}
				</label>
			)}

			<input
				id={name}
				name={name}
				type={type}
				placeholder={placeholder}
				value={value}
				onChange={onChange}
				required={required}
				minLength={minLength}
				autoComplete={autoComplete}
				className='
					w-full
					h-11
					px-3.5
					rounded-xl
					border
					border-slate-300
					bg-white
					text-sm
					text-slate-900
					placeholder:text-slate-400
					outline-none
					transition-all
					duration-200
					focus:border-indigo-500
					focus:ring-4
					focus:ring-indigo-100
					hover:border-slate-400
				'
			/>
		</div>
	)
}
export default Input
