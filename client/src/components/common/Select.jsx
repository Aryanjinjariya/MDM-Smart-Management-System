import { ChevronDown } from 'lucide-react'

function Select({
	label,
	options = [],
	error,
	required = false,
	className = '',
	...props
}) {
	return (
		<div className='w-full'>
			{/* Label */}
			{label && (
				<label
					htmlFor={props.id || props.name}
					className='mb-1.5 block text-sm font-medium text-slate-700'
				>
					{label}

					{required && <span className='ml-1 text-red-500'>*</span>}
				</label>
			)}

			{/* Select */}
			<div className='relative'>
				<select
					{...props}
					required={required}
					className={`
						h-11 w-full appearance-none rounded-xl
						border bg-white
						px-3.5 pr-10
						text-sm text-slate-900
						outline-none
						transition-all duration-200
						cursor-pointer
						disabled:cursor-not-allowed
						disabled:bg-slate-100
						disabled:text-slate-500
						${
							error
								? 'border-red-300 focus:border-red-500 focus:ring-4 focus:ring-red-100'
								: 'border-slate-300 hover:border-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'
						}
						${className}
					`}
				>
					{options.map(option => (
						<option
							key={option.value}
							value={option.value}
							disabled={option.disabled}
						>
							{option.label}
						</option>
					))}
				</select>

				{/* Dropdown Icon */}
				<div className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'>
					<ChevronDown className='h-4 w-4' />
				</div>
			</div>

			{/* Error */}
			{error && (
				<p className='mt-1.5 text-xs font-medium text-red-600'>{error}</p>
			)}
		</div>
	)
}
export default Select
