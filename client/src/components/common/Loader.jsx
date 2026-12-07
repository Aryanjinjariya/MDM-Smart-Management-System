function Loader({ fullscreen = false }) {
	if (fullscreen) {
		return (
			<div className='fixed inset-0 z-100 flex min-h-screen items-center justify-center bg-slate-50/95 backdrop-blur-sm'>
				<div className='flex flex-col items-center'>
					<div className='relative flex h-14 w-14 items-center justify-center'>
						<div className='absolute inset-0 rounded-full border-4 border-indigo-100' />

						<div className='absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-indigo-600' />

						<div className='flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-blue-600 shadow-md shadow-indigo-200'>
							<span className='text-sm font-extrabold text-white'>M</span>
						</div>
					</div>

					<p className='mt-4 text-sm font-semibold text-slate-700'>
						Loading...
					</p>

					<p className='mt-1 text-xs text-slate-400'>MDM Smart Management</p>
				</div>
			</div>
		)
	}

	return (
		<div className='flex w-full items-center justify-center py-10'>
			<div className='relative flex h-10 w-10 items-center justify-center'>
				<div className='absolute inset-0 rounded-full border-4 border-indigo-100' />

				<div className='absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-indigo-600' />

				<div className='h-3 w-3 rounded-full bg-indigo-600' />
			</div>
		</div>
	)
}
export default Loader
