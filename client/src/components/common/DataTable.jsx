import { FileSearch } from 'lucide-react'
function DataTable({ columns = [], rows = [], empty = 'No records found.' }) {
	if (!rows.length) {
		return (
			<div className='flex min-h-55 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center'>
				<div className='flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200'>
					<FileSearch className='h-6 w-6' />
				</div>

				<h3 className='mt-4 text-sm font-semibold text-slate-700'>{empty}</h3>

				<p className='mt-1 max-w-sm text-xs leading-5 text-slate-400'>
					There are currently no records available to display.
				</p>
			</div>
		)
	}

	return (
		<div className='w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
			{/* Horizontal scroll for smaller screens */}
			<div className='w-full overflow-x-auto'>
				<table className='w-full min-w-180 border-collapse text-left'>
					{/* Table Header */}
					<thead>
						<tr className='border-b border-slate-200 bg-slate-50/80'>
							{columns.map(column => (
								<th
									key={column.key}
									className='whitespace-nowrap px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500'
								>
									{column.label}
								</th>
							))}
						</tr>
					</thead>

					{/* Table Body */}
					<tbody className='divide-y divide-slate-100'>
						{rows.map((row, index) => (
							<tr
								key={row._id || row.id || index}
								className='group transition-colors duration-150 hover:bg-indigo-50/30'
							>
								{columns.map(column => (
									<td
										key={column.key}
										className='px-5 py-3.5 text-sm text-slate-600'
									>
										{column.render
											? column.render(row)
											: (row[column.key] ?? '—')}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>

			{/* Table Footer */}
			<div className='flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-3'>
				<p className='text-xs font-medium text-slate-500'>
					Showing{' '}
					<span className='font-semibold text-slate-700'>{rows.length}</span>{' '}
					{rows.length === 1 ? 'record' : 'records'}
				</p>
			</div>
		</div>
	)
}
export default DataTable
