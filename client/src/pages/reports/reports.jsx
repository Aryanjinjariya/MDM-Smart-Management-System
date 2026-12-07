import {
	BarChart3,
	CalendarDays,
	CheckCircle2,
	FileSpreadsheet,
	FileText,
	Layers,
	Package,
	RefreshCw,
	Users
} from 'lucide-react'
import { Fragment, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import * as XLSX from 'xlsx'
import {
	fetchDailyRangeReport,
	fetchStockReport
} from '../../features/reports/reportsSlice'
import WebPageReport from './report/webPageReport'

// cspell:ignore chana balvatika

// =====================================================
// CONSTANTS
// =====================================================

const ITEMS = ['wheat', 'rice', 'dal', 'oil', 'chana']

const ITEM_LABELS = {
	wheat: 'Wheat',
	rice: 'Rice',
	dal: 'Dal',
	oil: 'Oil',
	chana: 'Chana'
}

const GROUPS = [
	{ key: 'balvatika', title: 'Balvatika' },
	{ key: 'class1_5', title: 'Class 1-5' },
	{ key: 'class6_8', title: 'Class 6-8' }
]

const getCurrentMonth = () => {
	const date = new Date()
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

const getMonthStart = month => `${month}-01`

const getToday = () => {
	const date = new Date()
	return [
		date.getFullYear(),
		String(date.getMonth() + 1).padStart(2, '0'),
		String(date.getDate()).padStart(2, '0')
	].join('-')
}

// =====================================================
// RESPONSE NORMALIZATION
// =====================================================

const unwrapResponse = response => {
	let data = response

	for (let i = 0; i < 4; i++) {
		if (
			data &&
			typeof data === 'object' &&
			!Array.isArray(data) &&
			data.data &&
			typeof data.data === 'object'
		) {
			data = data.data
		} else if (
			data &&
			typeof data === 'object' &&
			!Array.isArray(data) &&
			data.result &&
			typeof data.result === 'object'
		) {
			data = data.result
		} else {
			break
		}
	}

	return data || {}
}

const getDailyEntries = report => {
	if (Array.isArray(report)) return report

	const source = unwrapResponse(report)

	const candidates = [
		source?.daily_entries,
		source?.entries,
		source?.dailyEntries,
		source?.records,
		source?.data?.daily_entries,
		source?.data?.entries,
		source?.result?.daily_entries,
		source?.result?.entries
	]

	return candidates.find(Array.isArray) || []
}

const normalizeDailyReport = response => {
	const source = unwrapResponse(response)

	return {
		...source,
		fromDate:
			source?.fromDate || source?.from_date || source?.filters?.fromDate || '',
		toDate: source?.toDate || source?.to_date || source?.filters?.toDate || '',
		daily_entries: getDailyEntries(source),
		item_consumption:
			source?.item_consumption ||
			source?.itemConsumption ||
			source?.consumption ||
			{}
	}
}

const getStockItems = groupData => {
	if (Array.isArray(groupData)) return groupData

	const items =
		groupData?.items ||
		groupData?.stock ||
		groupData?.records ||
		groupData?.data?.items ||
		groupData?.data?.stock ||
		[]

	return Array.isArray(items) ? items : []
}

const getStockGroup = (groups, key) => {
	if (!groups) return null

	if (key === 'balvatika_1_5') {
		return groups.balvatika_1_5 || groups.balvatika || groups.class1_5 || null
	}

	if (key === '6_8') {
		return groups['6_8'] || groups.class6_8 || null
	}

	return null
}

const number = value => {
	const parsed = Number(value)
	return Number.isFinite(parsed) ? parsed : 0
}

const normalizeStockItems = groupData => {
	const items = getStockItems(groupData)

	return ITEMS.map(itemName => {
		const found = items.find(item => item?.item === itemName) || {}

		return {
			item: itemName,
			opening: number(found.opening),
			received: number(found.received),
			total: number(found.total),
			used: number(found.used),
			closing: number(found.closing)
		}
	})
}

// Balvatika has no separate database stock record.
// Therefore, its report rows intentionally contain zero values.
const createZeroStockGroup = () => ({
	name: 'Balvatika',
	summary: {
		opening: 0,
		received: 0,
		total: 0,
		used: 0,
		closing: 0
	},
	items: ITEMS.map(item => ({
		item,
		opening: 0,
		received: 0,
		total: 0,
		used: 0,
		closing: 0,
		unit: 'g'
	}))
})

// Calculate a group total from its item rows.
const calculateStockSummary = items =>
	items.reduce(
		(summary, item) => {
			summary.opening += number(item.opening)
			summary.received += number(item.received)
			summary.total += number(item.total)
			summary.used += number(item.used)
			summary.closing += number(item.closing)
			return summary
		},
		{
			opening: 0,
			received: 0,
			total: 0,
			used: 0,
			closing: 0
		}
	)

// Calculate the combined stock from all three report groups.
// Balvatika is zero; Class 1-5 uses the combined database group.
const calculateCombinedStock = (
	balvatikaData,
	class1To5Data,
	class6To8Data
) => {
	const balvatikaItems = normalizeStockItems(balvatikaData)
	const class1To5Items = normalizeStockItems(class1To5Data)
	const class6To8Items = normalizeStockItems(class6To8Data)

	const items = ITEMS.map(itemName => {
		const balvatika = balvatikaItems.find(item => item.item === itemName) || {}
		const class1To5 = class1To5Items.find(item => item.item === itemName) || {}
		const class6To8 = class6To8Items.find(item => item.item === itemName) || {}

		return {
			item: itemName,
			opening:
				number(balvatika.opening) +
				number(class1To5.opening) +
				number(class6To8.opening),
			received:
				number(balvatika.received) +
				number(class1To5.received) +
				number(class6To8.received),
			total:
				number(balvatika.total) +
				number(class1To5.total) +
				number(class6To8.total),
			used:
				number(balvatika.used) +
				number(class1To5.used) +
				number(class6To8.used),
			closing:
				number(balvatika.closing) +
				number(class1To5.closing) +
				number(class6To8.closing),
			unit: 'g'
		}
	})

	return {
		name: 'Combined Total',
		items,
		summary: calculateStockSummary(items)
	}
}

const normalizeStockReport = response => {
	const source = unwrapResponse(response)
	const groups = source?.groups || source?.data?.groups || {}

	// The database's balvatika_1_5 group is shown under Class 1-5.
	const databaseClass1To5 = getStockGroup(groups, 'balvatika_1_5')
	const databaseClass6To8 = getStockGroup(groups, '6_8')

	const balvatika = createZeroStockGroup()

	const class1To5 = {
		...(databaseClass1To5 || {}),
		name: 'Class 1-5',
		items: normalizeStockItems(databaseClass1To5)
	}

	const class6To8 = {
		...(databaseClass6To8 || {}),
		name: 'Class 6-8',
		items: normalizeStockItems(databaseClass6To8)
	}

	const combined = calculateCombinedStock(balvatika, class1To5, class6To8)

	return {
		...source,
		month: source?.month || source?.data?.month || '',
		groups: {
			balvatika,
			class1_5: class1To5,
			class6_8: class6To8
		},
		total: combined
	}
}

// =====================================================
// FORMAT HELPERS
// =====================================================

const formatNumber = value => number(value).toLocaleString('en-IN')

const gramsToKg = value => number(value) / 1000

const formatKg = value =>
	gramsToKg(value).toLocaleString('en-IN', {
		minimumFractionDigits: 3,
		maximumFractionDigits: 3
	})

const formatMonth = month => {
	if (!month) return ''

	const [year, monthNumber] = month.split('-')

	return new Date(Number(year), Number(monthNumber) - 1, 1).toLocaleDateString(
		'en-IN',
		{
			month: 'long',
			year: 'numeric'
		}
	)
}

const formatDate = value => {
	if (!value) return '-'

	const dateOnly = String(value).slice(0, 10)
	const date = /^\d{4}-\d{2}-\d{2}$/.test(dateOnly)
		? new Date(`${dateOnly}T00:00:00`)
		: new Date(value)

	if (Number.isNaN(date.getTime())) return '-'

	return date.toLocaleDateString('en-IN', {
		day: '2-digit',
		month: 'short',
		year: 'numeric'
	})
}

const formatDateRange = (fromDate, toDate) => {
	if (!fromDate || !toDate) return ''
	return `${formatDate(fromDate)} - ${formatDate(toDate)}`
}

// =====================================================
// ATTENDANCE HELPERS
// =====================================================

const getCategoryBreakdown = category => {
	const scBoy = number(category?.sc_boy)
	const scGirl = number(category?.sc_girl)
	const stBoy = number(category?.st_boy)
	const stGirl = number(category?.st_girl)
	const obcBoy = number(category?.obc_boy)
	const obcGirl = number(category?.obc_girl)
	const otherBoy = number(category?.other_boy)
	const otherGirl = number(category?.other_girl)

	const totalBoys = scBoy + stBoy + obcBoy + otherBoy
	const totalGirls = scGirl + stGirl + obcGirl + otherGirl

	return {
		scBoy,
		scGirl,
		stBoy,
		stGirl,
		obcBoy,
		obcGirl,
		otherBoy,
		otherGirl,
		totalBoys,
		totalGirls,
		totalStudents: totalBoys + totalGirls
	}
}

const getStudentBreakdown = (entry, group) => ({
	total: getCategoryBreakdown(entry?.[`${group}_total`]),
	present: getCategoryBreakdown(entry?.[`${group}_present`]),
	beneficiary: getCategoryBreakdown(entry?.[`${group}_beneficiary`])
})

const getEntryAttendance = entry => {
	const result = {
		balvatika: { total: 0, present: 0, beneficiary: 0 },
		class1_5: { total: 0, present: 0, beneficiary: 0 },
		class6_8: { total: 0, present: 0, beneficiary: 0 },
		total: { total: 0, present: 0, beneficiary: 0 }
	}

	GROUPS.forEach(group => {
		const data = getStudentBreakdown(entry, group.key)

		result[group.key] = {
			total: data.total.totalStudents,
			present: data.present.totalStudents,
			beneficiary: data.beneficiary.totalStudents
		}

		result.total.total += data.total.totalStudents
		result.total.present += data.present.totalStudents
		result.total.beneficiary += data.beneficiary.totalStudents
	})

	return result
}

const getAttendanceSummary = entries => {
	const summary = {
		balvatika: { total: 0, present: 0, beneficiary: 0 },
		class1_5: { total: 0, present: 0, beneficiary: 0 },
		class6_8: { total: 0, present: 0, beneficiary: 0 },
		total: { total: 0, present: 0, beneficiary: 0 }
	}

	;(entries || []).forEach(entry => {
		const attendance = getEntryAttendance(entry)

		GROUPS.forEach(group => {
			summary[group.key].total += attendance[group.key].total
			summary[group.key].present += attendance[group.key].present
			summary[group.key].beneficiary += attendance[group.key].beneficiary
		})

		summary.total.total += attendance.total.total
		summary.total.present += attendance.total.present
		summary.total.beneficiary += attendance.total.beneficiary
	})

	return summary
}

// =====================================================
// EXCEL HELPERS
// =====================================================

const styleWorksheet = worksheet => {
	const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:A1')
	worksheet['!cols'] = []

	for (let column = range.s.c; column <= range.e.c; column++) {
		let maxLength = 12

		for (let row = range.s.r; row <= range.e.r; row++) {
			const address = XLSX.utils.encode_cell({ r: row, c: column })
			const cell = worksheet[address]

			if (cell?.v !== undefined && cell?.v !== null) {
				maxLength = Math.max(maxLength, String(cell.v).length)
			}
		}

		worksheet['!cols'].push({
			wch: Math.min(maxLength + 3, 35)
		})
	}

	worksheet['!freeze'] = { xSplit: 0, ySplit: 1 }
}

const addWorksheet = (workbook, rows, sheetName) => {
	const worksheet = XLSX.utils.json_to_sheet(
		rows?.length ? rows : [{ Information: 'No records found' }]
	)

	styleWorksheet(worksheet)
	XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)
}

// Stock Excel quantities are numeric kilograms with three decimal places.
const createStockRows = groupData => {
	const items = normalizeStockItems(groupData)

	return items.map(item => ({
		Item: ITEM_LABELS[item.item] || item.item,
		Opening: gramsToKg(item.opening),
		Received: gramsToKg(item.received),
		Total: gramsToKg(item.total),
		Used: gramsToKg(item.used),
		Closing: gramsToKg(item.closing),
		Unit: 'kg'
	}))
}

const createStockSummaryRows = report => {
	const summary = report?.total?.summary || {}

	return [
		{
			Report: 'Monthly Stock Report',
			Month: formatMonth(report?.month)
		},
		{},
		{ Metric: 'Opening', Quantity: gramsToKg(summary.opening), Unit: 'kg' },
		{ Metric: 'Received', Quantity: gramsToKg(summary.received), Unit: 'kg' },
		{ Metric: 'Total', Quantity: gramsToKg(summary.total), Unit: 'kg' },
		{ Metric: 'Used', Quantity: gramsToKg(summary.used), Unit: 'kg' },
		{ Metric: 'Closing', Quantity: gramsToKg(summary.closing), Unit: 'kg' }
	]
}

// Apply Excel number formatting to all numeric cells.
const applyStockExcelNumberFormat = worksheet => {
	if (!worksheet['!ref']) return

	const range = XLSX.utils.decode_range(worksheet['!ref'])

	for (let row = range.s.r; row <= range.e.r; row++) {
		for (let column = range.s.c; column <= range.e.c; column++) {
			const cell = worksheet[XLSX.utils.encode_cell({ r: row, c: column })]

			if (cell && typeof cell.v === 'number') {
				cell.z = '0.000'
			}
		}
	}
}

const addStockWorksheet = (workbook, rows, sheetName) => {
	const worksheet = XLSX.utils.json_to_sheet(
		rows?.length ? rows : [{ Information: 'No records found' }]
	)

	styleWorksheet(worksheet)
	applyStockExcelNumberFormat(worksheet)
	XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)
}

// =====================================================
// DAILY EXCEL DATA
// =====================================================

const createAttendanceRows = report => {
	const entries = getDailyEntries(report)
	const attendance = getAttendanceSummary(entries)

	return [
		{
			Report: 'Daily Entry Report',
			FromDate: report?.fromDate || '',
			ToDate: report?.toDate || ''
		},
		{},
		{
			Group: 'Balvatika',
			Total: attendance.balvatika.total,
			Present: attendance.balvatika.present,
			Beneficiaries: attendance.balvatika.beneficiary
		},
		{
			Group: 'Class 1-5',
			Total: attendance.class1_5.total,
			Present: attendance.class1_5.present,
			Beneficiaries: attendance.class1_5.beneficiary
		},
		{
			Group: 'Class 6-8',
			Total: attendance.class6_8.total,
			Present: attendance.class6_8.present,
			Beneficiaries: attendance.class6_8.beneficiary
		},
		{
			Group: 'Overall Total',
			Total: attendance.total.total,
			Present: attendance.total.present,
			Beneficiaries: attendance.total.beneficiary
		},
		{},
		{ Metric: 'Total Daily Entries', Count: entries.length },
		{
			Note: 'Date-range totals are cumulative daily counts (student-days), not unique students.'
		}
	]
}

const createConsumptionRows = report =>
	ITEMS.map(item => {
		const row = report?.item_consumption?.[item] || {}

		return {
			Item: ITEM_LABELS[item],
			'Balvatika + Class 1-5': gramsToKg(row.balvatika_1_5),
			'Class 6-8': gramsToKg(row['6_8']),
			Total: gramsToKg(row.total),
			Unit: 'kg'
		}
	})

const createDailyEntryRows = report => {
	const entries = getDailyEntries(report)

	if (!entries.length) {
		return [{ Date: 'No daily entries found', Information: 'No records found' }]
	}

	return entries.map(entry => {
		const attendance = getEntryAttendance(entry)

		return {
			Date: formatDate(entry.date),
			'Balvatika Total': attendance.balvatika.total,
			'Balvatika Present': attendance.balvatika.present,
			'Balvatika Beneficiaries': attendance.balvatika.beneficiary,
			'Class 1-5 Total': attendance.class1_5.total,
			'Class 1-5 Present': attendance.class1_5.present,
			'Class 1-5 Beneficiaries': attendance.class1_5.beneficiary,
			'Class 6-8 Total': attendance.class6_8.total,
			'Class 6-8 Present': attendance.class6_8.present,
			'Class 6-8 Beneficiaries': attendance.class6_8.beneficiary,
			'Overall Total': attendance.total.total,
			'Overall Present': attendance.total.present,
			'Overall Beneficiaries': attendance.total.beneficiary,
			'Food Items': Number(entry.items?.length || 0)
		}
	})
}

const createDailyItemRows = report => {
	const entries = getDailyEntries(report)
	const rows = []

	entries.forEach(entry => {
		;(entry.items || []).forEach(item => {
			rows.push({
				Date: formatDate(entry.date),
				Item: ITEM_LABELS[item.item] || item.item,
				Group:
					item.stock_group === '6_8' ? 'Class 6-8' : 'Balvatika + Class 1-5',
				Beneficiaries: number(item.beneficiaries),
				GramsPerBeneficiary: number(
					item.gram_per_student || item.grams_per_student
				),
				QuantityKg: gramsToKg(item.total_gram),
				Unit: 'kg'
			})
		})
	})

	return rows.length
		? rows
		: [{ Information: 'No food consumption details found' }]
}

// =====================================================
// CATEGORY-WISE STUDENT EXCEL DATA
// =====================================================

const getStudentMetricRows = (entries, group, metric) => {
	const rows = (entries || []).map(entry => {
		const data = getStudentBreakdown(entry, group)[metric]

		return {
			Date: formatDate(entry.date),
			'SC Boys': data.scBoy,
			'SC Girls': data.scGirl,
			'ST Boys': data.stBoy,
			'ST Girls': data.stGirl,
			'OBC Boys': data.obcBoy,
			'OBC Girls': data.obcGirl,
			'Other Boys': data.otherBoy,
			'Other Girls': data.otherGirl,
			'Total Boys': data.totalBoys,
			'Total Girls': data.totalGirls,
			'Total Students': data.totalStudents
		}
	})

	if (!rows.length) {
		return [{ Information: 'No student records found for this group' }]
	}

	const totalRow = { Date: 'DATE RANGE TOTAL' }

	Object.keys(rows[0])
		.filter(key => key !== 'Date')
		.forEach(column => {
			totalRow[column] = rows.reduce((sum, row) => sum + number(row[column]), 0)
		})

	return [...rows, totalRow]
}

const createStudentBreakdownRows = (entries, group) => {
	const result = []

	const addSection = (title, rows) => {
		result.push({ Section: title })
		result.push(...rows)
		result.push({})
	}

	addSection(
		'TOTAL STUDENT STRENGTH',
		getStudentMetricRows(entries, group, 'total')
	)
	addSection(
		'PRESENT STUDENTS',
		getStudentMetricRows(entries, group, 'present')
	)
	addSection(
		'BENEFICIARIES',
		getStudentMetricRows(entries, group, 'beneficiary')
	)

	return result
}

// =====================================================
// STOCK EXCEL DOWNLOAD
// =====================================================

const downloadStockExcel = (report, month) => {
	if (!report) return

	const data = normalizeStockReport(report)
	const workbook = XLSX.utils.book_new()

	addStockWorksheet(
		workbook,
		createStockSummaryRows({ ...data, month }),
		'Summary'
	)

	addStockWorksheet(
		workbook,
		createStockRows(data.groups.balvatika),
		'Balvatika'
	)

	addStockWorksheet(
		workbook,
		createStockRows(data.groups.class1_5),
		'Class-1-5'
	)

	addStockWorksheet(
		workbook,
		createStockRows(data.groups.class6_8),
		'Class-6-8'
	)

	addStockWorksheet(workbook, createStockRows(data.total), 'Combined-Total')

	XLSX.writeFile(workbook, `MDM_Stock_Report_${month}.xlsx`)
}

// =====================================================
// DAILY RANGE EXCEL DOWNLOAD
// =====================================================

const downloadDailyExcel = report => {
	if (!report) return

	const data = normalizeDailyReport(report)
	const entries = data.daily_entries
	const workbook = XLSX.utils.book_new()

	addWorksheet(workbook, createAttendanceRows(data), 'Attendance Summary')
	addWorksheet(workbook, createConsumptionRows(data), 'Item Consumption')
	addWorksheet(workbook, createDailyEntryRows(data), 'Daily Entries')
	addWorksheet(workbook, createDailyItemRows(data), 'Daily Entry Items')

	addWorksheet(
		workbook,
		createStudentBreakdownRows(entries, 'balvatika'),
		'Balvatika Students'
	)

	addWorksheet(
		workbook,
		createStudentBreakdownRows(entries, 'class1_5'),
		'Class 1-5 Students'
	)

	addWorksheet(
		workbook,
		createStudentBreakdownRows(entries, 'class6_8'),
		'Class 6-8 Students'
	)

	XLSX.writeFile(
		workbook,
		`MDM_Daily_Report_${data.fromDate || 'report'}_${data.toDate || ''}.xlsx`
	)
}

// =====================================================
// COMBINED EXCEL DOWNLOAD
// =====================================================

const downloadCombinedExcel = (
	stockReport,
	dailyReport,
	month,
	fromDate,
	toDate
) => {
	if (!stockReport || !dailyReport) return

	const stockData = normalizeStockReport(stockReport)
	const dailyData = normalizeDailyReport(dailyReport)
	const entries = dailyData.daily_entries
	const workbook = XLSX.utils.book_new()

	addStockWorksheet(
		workbook,
		createStockSummaryRows({ ...stockData, month }),
		'Stock Summary'
	)

	addStockWorksheet(
		workbook,
		createStockRows(stockData.groups.balvatika),
		'Balvatika'
	)

	addStockWorksheet(
		workbook,
		createStockRows(stockData.groups.class1_5),
		'Class-1-5'
	)

	addStockWorksheet(
		workbook,
		createStockRows(stockData.groups.class6_8),
		'Class-6-8'
	)

	addStockWorksheet(
		workbook,
		createStockRows(stockData.total),
		'Combined Stock'
	)

	addWorksheet(workbook, createAttendanceRows(dailyData), 'Attendance Summary')
	addWorksheet(workbook, createConsumptionRows(dailyData), 'Item Consumption')
	addWorksheet(workbook, createDailyEntryRows(dailyData), 'Daily Entries')
	addWorksheet(workbook, createDailyItemRows(dailyData), 'Daily Entry Items')

	addWorksheet(
		workbook,
		createStudentBreakdownRows(entries, 'balvatika'),
		'Balvatika Students'
	)

	addWorksheet(
		workbook,
		createStudentBreakdownRows(entries, 'class1_5'),
		'Class 1-5 Students'
	)

	addWorksheet(
		workbook,
		createStudentBreakdownRows(entries, 'class6_8'),
		'Class 6-8 Students'
	)

	XLSX.writeFile(
		workbook,
		`MDM_Combined_Report_${month}_${fromDate}_to_${toDate}.xlsx`
	)
}

// =====================================================
// MAIN REPORT PAGE
// =====================================================

export default function Reports() {
	const dispatch = useDispatch()

	const { stock, dailyRange, stockLoading, dailyRangeLoading, error } =
		useSelector(state => state.reports)

	const [month, setMonth] = useState(getCurrentMonth)

	const [fromDate, setFromDate] = useState(() =>
		getMonthStart(getCurrentMonth())
	)

	const [toDate, setToDate] = useState(getToday)
	const [activeReport, setActiveReport] = useState('stock')
	const [combinedLoading, setCombinedLoading] = useState(false)
	const [localError, setLocalError] = useState('')

	const dateRangeInvalid =
		!fromDate ||
		!toDate ||
		fromDate > toDate ||
		fromDate > getToday() ||
		toDate > getToday()

	const loadStockReport = async () => {
		if (!month) {
			setLocalError('Please select a month.')
			return
		}

		setLocalError('')
		setActiveReport('stock')

		try {
			await dispatch(fetchStockReport(month)).unwrap()
		} catch (err) {
			setLocalError(
				typeof err === 'string' ? err : 'Unable to load stock report.'
			)
		}
	}

	const loadDailyReport = async () => {
		if (dateRangeInvalid) {
			setLocalError('Please select a valid date range.')
			return
		}

		setLocalError('')
		setActiveReport('daily')

		try {
			await dispatch(fetchDailyRangeReport({ fromDate, toDate })).unwrap()
		} catch (err) {
			setLocalError(
				typeof err === 'string' ? err : 'Unable to load daily report.'
			)
		}
	}

	const loadCombinedReport = async () => {
		if (!month || dateRangeInvalid) {
			setLocalError('Please select a valid month and date range.')
			return
		}

		try {
			setLocalError('')
			setCombinedLoading(true)

			const [stockData, dailyData] = await Promise.all([
				dispatch(fetchStockReport(month)).unwrap(),
				dispatch(fetchDailyRangeReport({ fromDate, toDate })).unwrap()
			])

			downloadCombinedExcel(stockData, dailyData, month, fromDate, toDate)
		} catch (err) {
			setLocalError(
				typeof err === 'string'
					? err
					: 'Unable to generate combined report. Please try again.'
			)
		} finally {
			setCombinedLoading(false)
		}
	}

	const handleMonthChange = value => {
		setMonth(value)

		if (!value) return

		const start = getMonthStart(value)
		const today = getToday()
		const [year, monthNumber] = value.split('-')
		const monthEndDate = new Date(Number(year), Number(monthNumber), 0)

		const lastDay = `${value}-${String(monthEndDate.getDate()).padStart(2, '0')}`

		setFromDate(start)
		setToDate(today < lastDay ? today : lastDay)
	}

	return (
		<section className='min-h-full bg-slate-50 px-4 py-5 sm:px-6 lg:px-8'>
			<div className='mx-auto max-w-7xl space-y-6'>
				{/* PAGE HEADER */}
				<div className='relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-blue-700 p-6 text-white shadow-lg shadow-indigo-100 sm:p-8'>
					<div className='absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10' />
					<div className='absolute -bottom-28 right-32 h-56 w-56 rounded-full bg-white/5' />

					<div className='relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between'>
						<div>
							<div className='mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20'>
								<BarChart3 size={25} />
							</div>

							<h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>
								Reports & Downloads
							</h1>

							<p className='mt-2 max-w-2xl text-sm leading-6 text-indigo-100 sm:text-base'>
								Manage monthly stock, student strength, attendance,
								beneficiaries and food consumption reports.
							</p>
						</div>

						{activeReport === 'stock' && (
							<div className='rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur'>
								<p className='text-xs font-semibold uppercase tracking-wider text-indigo-100'>
									Selected Stock Month
								</p>
								<p className='mt-1 text-lg font-bold'>{formatMonth(month)}</p>
							</div>
						)}
					</div>
				</div>

				{/* FILTERS */}
				{activeReport !== 'webpage' && (
					<div className='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'>
						<div className='mb-5'>
							<h2 className='text-lg font-bold text-slate-900'>
								Report Filters
							</h2>
							<p className='text-sm text-slate-500'>
								Choose the stock month and daily-entry date range.
							</p>
						</div>

						<div className='grid grid-cols-1 gap-5 lg:grid-cols-3'>
							<div>
								<label
									htmlFor='report-month'
									className='mb-2 block text-sm font-semibold text-slate-700'
								>
									Monthly Stock
								</label>

								<div className='relative'>
									<CalendarDays
										size={18}
										className='pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400'
									/>
									<input
										id='report-month'
										type='month'
										value={month}
										max={getCurrentMonth()}
										onChange={e => handleMonthChange(e.target.value)}
										className='h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'
									/>
								</div>

								<p className='mt-2 text-xs text-slate-400'>
									Used for monthly stock reports.
								</p>
							</div>

							<div>
								<label
									htmlFor='report-from-date'
									className='mb-2 block text-sm font-semibold text-slate-700'
								>
									Daily Entry - From Date
								</label>

								<div className='relative'>
									<CalendarDays
										size={18}
										className='pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400'
									/>
									<input
										id='report-from-date'
										type='date'
										value={fromDate}
										max={getToday()}
										onChange={e => setFromDate(e.target.value)}
										className='h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'
									/>
								</div>

								<p className='mt-2 text-xs text-slate-400'>
									First date included in the report.
								</p>
							</div>

							<div>
								<label
									htmlFor='report-to-date'
									className='mb-2 block text-sm font-semibold text-slate-700'
								>
									Daily Entry - To Date
								</label>

								<div className='relative'>
									<CalendarDays
										size={18}
										className='pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400'
									/>
									<input
										id='report-to-date'
										type='date'
										value={toDate}
										min={fromDate || undefined}
										max={getToday()}
										onChange={e => setToDate(e.target.value)}
										className='h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'
									/>
								</div>

								<p className='mt-2 text-xs text-slate-400'>
									Last date included in the report.
								</p>
							</div>
						</div>

						{dateRangeInvalid && (
							<div className='mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700'>
								Please select a valid date range. From Date must not be after To
								Date or in the future.
							</div>
						)}

						<div className='mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:flex-wrap'>
							<button
								type='button'
								onClick={loadStockReport}
								disabled={!month || stockLoading}
								className='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50'
							>
								{stockLoading ? (
									<RefreshCw size={17} className='animate-spin' />
								) : (
									<Package size={17} />
								)}
								{stockLoading ? 'Loading Stock...' : 'Load Stock Report'}
							</button>

							<button
								type='button'
								onClick={loadDailyReport}
								disabled={dateRangeInvalid || dailyRangeLoading}
								className='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50'
							>
								{dailyRangeLoading ? (
									<RefreshCw size={17} className='animate-spin' />
								) : (
									<Users size={17} />
								)}
								{dailyRangeLoading ? 'Loading Daily...' : 'Load Daily Report'}
							</button>

							<button
								type='button'
								onClick={loadCombinedReport}
								disabled={!month || dateRangeInvalid || combinedLoading}
								className='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50'
							>
								{combinedLoading ? (
									<RefreshCw size={17} className='animate-spin' />
								) : (
									<Layers size={17} />
								)}
								{combinedLoading
									? 'Preparing Combined Report...'
									: 'Download Combined Excel'}
							</button>
						</div>

						<p className='mt-3 text-xs leading-5 text-slate-400'>
							Combined Excel downloads the selected month's stock and the
							selected date range's daily-entry data together.
						</p>
					</div>
				)}

				{/* ERRORS */}
				{activeReport !== 'webpage' && (error || localError) && (
					<div className='flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700'>
						<div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100'>
							<FileText size={18} />
						</div>
						<div>
							<p className='font-semibold'>Unable to process report</p>
							<p className='mt-1'>{localError || error}</p>
						</div>
					</div>
				)}

				{/* REPORT TABS */}
				<div className='rounded-2xl border border-slate-200 bg-white p-2 shadow-sm'>
					<div className='grid grid-cols-1 gap-2 sm:grid-cols-3'>
						<TabButton
							active={activeReport === 'stock'}
							onClick={() => {
								setActiveReport('stock')
								setLocalError('')
							}}
							icon={<Package size={19} />}
							title='Monthly Stock'
							description='Monthly inventory position'
						/>

						<TabButton
							active={activeReport === 'daily'}
							onClick={() => {
								setActiveReport('daily')
								setLocalError('')
							}}
							icon={<Users size={19} />}
							title='Daily Entry'
							description='Attendance, beneficiaries and consumption'
						/>

						<TabButton
							active={activeReport === 'webpage'}
							onClick={() => {
								setActiveReport('webpage')
								setLocalError('')
							}}
							icon={<FileText size={19} />}
							title='MDM Official Form'
							description='Manual form, preview and download'
						/>
					</div>
				</div>

				{/* REPORT CONTENT */}
				{activeReport === 'stock' && (
					<StockReport report={stock} month={month} />
				)}

				{activeReport === 'daily' && <DailyReport report={dailyRange} />}

				{activeReport === 'webpage' && <WebPageReport />}
			</div>
		</section>
	)
}

// =====================================================
// TAB BUTTON
// =====================================================

function TabButton({ active, onClick, icon, title, description }) {
	return (
		<button
			type='button'
			onClick={onClick}
			className={`flex min-h-16 items-center justify-center gap-3 rounded-xl px-4 text-sm font-semibold transition ${
				active
					? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
					: 'text-slate-600 hover:bg-slate-50'
			}`}
		>
			{icon}
			<div className='text-left'>
				<p>{title}</p>
				<span
					className={`text-xs font-normal ${
						active ? 'text-indigo-100' : 'text-slate-400'
					}`}
				>
					{description}
				</span>
			</div>
			{active && <CheckCircle2 size={17} />}
		</button>
	)
}

// =====================================================
// REPORT HEADER
// =====================================================

function ReportHeader({ icon, title, description, onDownload }) {
	return (
		<div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
			<div className='flex items-center gap-3'>
				<div className='flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
					{icon}
				</div>
				<div>
					<h2 className='text-xl font-bold text-slate-900'>{title}</h2>
					<p className='mt-0.5 text-sm text-slate-500'>{description}</p>
				</div>
			</div>

			<button
				type='button'
				onClick={onDownload}
				className='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700'
			>
				<FileSpreadsheet size={18} />
				Download Excel
			</button>
		</div>
	)
}

// =====================================================
// STOCK REPORT
// =====================================================

function StockReport({ report, month }) {
	const data = report ? normalizeStockReport(report) : null

	if (!data) {
		return (
			<EmptyReport
				icon={<Package size={32} />}
				title='Monthly Stock Report'
				description='Select a month and load the stock report to view inventory details.'
			/>
		)
	}

	return (
		<div className='space-y-5'>
			<ReportHeader
				icon={<Package size={20} />}
				title='Monthly Stock Report'
				description={formatMonth(month)}
				onDownload={() => downloadStockExcel(data, month)}
			/>

			<div className='rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-800'>
				Stock quantities are displayed in kilograms (kg), with three decimal
				places. Data continues to be stored in grams in the database. Balvatika
				is displayed as zero because the database does not store a separate
				Balvatika stock record. The combined Balvatika/Class 1-5 database stock
				is displayed under Class 1-5.
			</div>

			<StockSummary summary={data.total?.summary} />

			<StockGroup title='Balvatika' data={data.groups.balvatika} />

			<StockGroup title='Class 1-5' data={data.groups.class1_5} />

			<StockGroup title='Class 6-8' data={data.groups.class6_8} />

			<StockGroup title='Combined Total' data={data.total} highlight />
		</div>
	)
}

// =====================================================
// STOCK SUMMARY CARDS
// =====================================================

function StockSummary({ summary }) {
	if (!summary) return null

	const cards = [
		{
			label: 'Opening',
			value: summary.opening,
			icon: <BarChart3 size={19} />,
			bg: 'bg-indigo-50',
			text: 'text-indigo-600'
		},
		{
			label: 'Received',
			value: summary.received,
			icon: <Package size={19} />,
			bg: 'bg-blue-50',
			text: 'text-blue-600'
		},
		{
			label: 'Total',
			value: summary.total,
			icon: <Package size={19} />,
			bg: 'bg-violet-50',
			text: 'text-violet-600'
		},
		{
			label: 'Used',
			value: summary.used,
			icon: <Users size={19} />,
			bg: 'bg-amber-50',
			text: 'text-amber-600'
		},
		{
			label: 'Closing',
			value: summary.closing,
			icon: <Package size={19} />,
			bg: 'bg-emerald-50',
			text: 'text-emerald-600'
		}
	]

	return (
		<div className='grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5'>
			{cards.map(card => (
				<div
					key={card.label}
					className='rounded-2xl border border-slate-200 bg-white p-4 shadow-sm'
				>
					<div className='flex items-start justify-between gap-2'>
						<div
							className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.bg} ${card.text}`}
						>
							{card.icon}
						</div>
						<span className='text-[10px] font-semibold uppercase tracking-wider text-slate-400'>
							kg
						</span>
					</div>

					<p className='mt-4 text-xs font-semibold text-slate-500'>
						{card.label}
					</p>
					<p className='mt-1 text-lg font-bold tabular-nums text-slate-900 sm:text-xl'>
						{formatKg(card.value)}
					</p>
				</div>
			))}
		</div>
	)
}

// =====================================================
// STOCK GROUP TABLE
// =====================================================

function StockGroup({ title, data, highlight = false }) {
	if (!data) return null

	const items = normalizeStockItems(data)

	return (
		<div
			className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${
				highlight
					? 'border-indigo-200 ring-1 ring-indigo-100'
					: 'border-slate-200'
			}`}
		>
			<div
				className={`flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
					highlight ? 'bg-indigo-50/60' : 'bg-white'
				}`}
			>
				<div>
					<h3 className='font-bold text-slate-900'>{title}</h3>
					<p className='mt-0.5 text-xs text-slate-500'>
						Item-wise stock summary (quantities in kg)
					</p>
				</div>

				<div className='rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600'>
					{items.length} items
				</div>
			</div>

			<div className='overflow-x-auto'>
				<table className='w-full min-w-[760px] text-left'>
					<thead className='bg-slate-50'>
						<tr className='border-b border-slate-200'>
							{['Item', 'Opening', 'Received', 'Total', 'Used', 'Closing'].map(
								(heading, index) => (
									<th
										key={heading}
										className={`px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 ${
											index > 0 ? 'text-right' : ''
										}`}
									>
										{heading}
									</th>
								)
							)}
						</tr>
					</thead>

					<tbody className='divide-y divide-slate-100'>
						{items.map(item => (
							<tr key={item.item} className='transition hover:bg-slate-50/70'>
								<td className='px-5 py-4'>
									<div className='flex items-center gap-3'>
										<div className='flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-xs font-bold text-indigo-600'>
											{ITEM_LABELS[item.item].charAt(0)}
										</div>
										<span className='font-semibold text-slate-900'>
											{ITEM_LABELS[item.item]}
										</span>
									</div>
								</td>

								<td className='px-5 py-4 text-right text-sm tabular-nums text-slate-600'>
									{formatKg(item.opening)} kg
								</td>
								<td className='px-5 py-4 text-right text-sm tabular-nums text-slate-600'>
									{formatKg(item.received)} kg
								</td>
								<td className='px-5 py-4 text-right text-sm font-semibold tabular-nums text-slate-700'>
									{formatKg(item.total)} kg
								</td>
								<td className='px-5 py-4 text-right text-sm tabular-nums text-amber-700'>
									{formatKg(item.used)} kg
								</td>
								<td className='px-5 py-4 text-right'>
									<span className='font-bold tabular-nums text-emerald-700'>
										{formatKg(item.closing)} kg
									</span>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	)
}

// =====================================================
// DAILY REPORT
// =====================================================

function DailyReport({ report }) {
	if (!report) {
		return (
			<EmptyReport
				icon={<Users size={32} />}
				title='Daily Entry Report'
				description='Select From Date and To Date, then load the daily report to view student strength, attendance, beneficiaries and food consumption.'
			/>
		)
	}

	const data = normalizeDailyReport(report)
	const entries = data.daily_entries
	const attendance = getAttendanceSummary(entries)

	return (
		<div className='space-y-5'>
			<ReportHeader
				icon={<Users size={20} />}
				title='Daily Entry Date Range Report'
				description={formatDateRange(data.fromDate, data.toDate)}
				onDownload={() => downloadDailyExcel(data)}
			/>

			<AttendanceSummary
				attendance={attendance}
				totalEntries={entries.length}
			/>

			<StudentAttendanceDetails entries={entries} />
			<ItemConsumption data={data.item_consumption} />
			<DailyEntriesTable entries={entries} />
		</div>
	)
}

// =====================================================
// ATTENDANCE SUMMARY
// =====================================================

function AttendanceSummary({ attendance, totalEntries }) {
	const cards = [
		{ label: 'Balvatika', data: attendance.balvatika },
		{ label: 'Class 1-5', data: attendance.class1_5 },
		{ label: 'Class 6-8', data: attendance.class6_8 },
		{ label: 'Overall Total', data: attendance.total }
	]

	return (
		<div className='space-y-4'>
			<div>
				<h3 className='text-lg font-bold text-slate-900'>
					Attendance Overview
				</h3>
				<p className='text-sm text-slate-500'>
					Total student strength, present students and beneficiaries.
				</p>
			</div>

			<div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
				{cards.map((card, index) => (
					<div
						key={card.label}
						className={`rounded-2xl border bg-white p-5 shadow-sm ${
							index === 3
								? 'border-indigo-200 ring-1 ring-indigo-100'
								: 'border-slate-200'
						}`}
					>
						<div className='flex items-center justify-between'>
							<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
								<Users size={19} />
							</div>
							{index === 3 && (
								<span className='rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase text-indigo-700'>
									All Groups
								</span>
							)}
						</div>

						<h4 className='mt-4 font-bold text-slate-900'>{card.label}</h4>

						<div className='mt-4 grid grid-cols-3 gap-2'>
							<Metric label='Total' value={card.data.total} color='blue' />
							<Metric
								label='Present'
								value={card.data.present}
								color='emerald'
							/>
							<Metric
								label='Beneficiary'
								value={card.data.beneficiary}
								color='violet'
							/>
						</div>
					</div>
				))}
			</div>

			<div className='flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm'>
				<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600'>
					<FileText size={19} />
				</div>
				<div>
					<p className='text-xs font-semibold text-slate-500'>
						Total Daily Entries
					</p>
					<p className='text-xl font-bold text-slate-900'>
						{formatNumber(totalEntries)}
					</p>
				</div>
			</div>

			<p className='text-xs leading-5 text-slate-400'>
				Date-range figures are cumulative daily counts (student-days). They do
				not represent unique students across the entire date range.
			</p>
		</div>
	)
}

function Metric({ label, value, color }) {
	const styles = {
		blue: 'bg-blue-50 text-blue-700',
		emerald: 'bg-emerald-50 text-emerald-700',
		violet: 'bg-violet-50 text-violet-700'
	}

	return (
		<div className={`rounded-xl px-2 py-3 text-center ${styles[color]}`}>
			<p className='text-[10px] font-semibold uppercase tracking-wide'>
				{label}
			</p>
			<p className='mt-1 text-lg font-bold'>{formatNumber(value)}</p>
		</div>
	)
}

// =====================================================
// STUDENT ATTENDANCE DETAILS
// =====================================================

function StudentAttendanceDetails({ entries = [] }) {
	const metrics = [
		{ key: 'total', title: 'Total Strength', color: 'blue' },
		{ key: 'present', title: 'Present Students', color: 'emerald' },
		{ key: 'beneficiary', title: 'Beneficiaries', color: 'violet' }
	]

	const columns = [
		['scBoy', 'SC Boys'],
		['scGirl', 'SC Girls'],
		['stBoy', 'ST Boys'],
		['stGirl', 'ST Girls'],
		['obcBoy', 'OBC Boys'],
		['obcGirl', 'OBC Girls'],
		['otherBoy', 'Other Boys'],
		['otherGirl', 'Other Girls'],
		['totalBoys', 'Total Boys'],
		['totalGirls', 'Total Girls'],
		['totalStudents', 'Total Students']
	]

	const colorClass = color => {
		if (color === 'blue') return 'bg-blue-50 text-blue-700'
		if (color === 'emerald') return 'bg-emerald-50 text-emerald-700'
		return 'bg-violet-50 text-violet-700'
	}

	return (
		<div className='space-y-5'>
			<div>
				<h3 className='text-xl font-bold text-slate-900'>Student Details</h3>
				<p className='mt-1 text-sm text-slate-500'>
					Group-wise and category-wise student details for every date.
				</p>
			</div>

			{GROUPS.map(group => {
				const groupTotals = entries.reduce(
					(sum, entry) => {
						const data = getStudentBreakdown(entry, group.key)

						metrics.forEach(metric => {
							sum[metric.key] += data[metric.key].totalStudents
						})

						return sum
					},
					{ total: 0, present: 0, beneficiary: 0 }
				)

				return (
					<div
						key={group.key}
						className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'
					>
						<div className='border-b border-slate-200 bg-slate-50 px-5 py-4'>
							<div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
								<div>
									<h4 className='font-bold text-slate-900'>{group.title}</h4>
									<p className='mt-1 text-xs text-slate-500'>
										Category-wise boys, girls and student totals
									</p>
								</div>

								<div className='grid grid-cols-3 gap-2'>
									{metrics.map(metric => (
										<div
											key={metric.key}
											className={`min-w-0 rounded-xl px-3 py-2 text-center ${colorClass(metric.color)}`}
										>
											<p className='text-[10px] font-semibold uppercase'>
												{metric.title}
											</p>
											<p className='mt-1 text-lg font-bold'>
												{formatNumber(groupTotals[metric.key])}
											</p>
										</div>
									))}
								</div>
							</div>
						</div>

						<div className='space-y-5 p-4 sm:p-5'>
							{metrics.map(metric => (
								<div key={metric.key}>
									<div className='mb-3 flex items-center justify-between gap-3'>
										<h5 className='font-bold text-slate-800'>{metric.title}</h5>
										<span
											className={`rounded-full px-3 py-1 text-xs font-bold ${colorClass(metric.color)}`}
										>
											{formatNumber(groupTotals[metric.key])} Students
										</span>
									</div>

									<div className='overflow-x-auto rounded-xl border border-slate-200'>
										<table className='min-w-[1250px] w-full text-left'>
											<thead className='bg-slate-50'>
												<tr className='border-b border-slate-200'>
													<th className='whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500'>
														Date
													</th>
													{columns.map(([key, label]) => (
														<th
															key={key}
															className={`whitespace-nowrap px-4 py-3 text-right text-xs font-bold uppercase tracking-wide ${
																key === 'totalStudents'
																	? 'text-indigo-700'
																	: 'text-slate-500'
															}`}
														>
															{label}
														</th>
													))}
												</tr>
											</thead>

											<tbody className='divide-y divide-slate-100'>
												{entries.length ? (
													entries.map((entry, index) => {
														const data = getStudentBreakdown(entry, group.key)[
															metric.key
														]

														return (
															<tr
																key={
																	entry._id ||
																	`${group.key}-${metric.key}-${entry.date || index}`
																}
																className='transition hover:bg-slate-50/70'
															>
																<td className='whitespace-nowrap px-4 py-4 text-sm font-semibold text-slate-700'>
																	{formatDate(entry.date)}
																</td>

																{columns.map(([key]) => (
																	<td
																		key={key}
																		className={`whitespace-nowrap px-4 py-4 text-right text-sm ${
																			key === 'totalStudents'
																				? 'font-bold text-indigo-700'
																				: key === 'totalBoys' ||
																					  key === 'totalGirls'
																					? 'font-semibold text-slate-800'
																					: 'text-slate-600'
																		}`}
																	>
																		{formatNumber(data[key])}
																	</td>
																))}
															</tr>
														)
													})
												) : (
													<EmptyTableRow
														colSpan={columns.length + 1}
														message='No student records found.'
													/>
												)}
											</tbody>
										</table>
									</div>
								</div>
							))}
						</div>
					</div>
				)
			})}
		</div>
	)
}

// =====================================================
// ITEM CONSUMPTION
// =====================================================

function ItemConsumption({ data }) {
	return (
		<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
			<div className='border-b border-slate-200 px-5 py-4'>
				<div className='flex items-center gap-3'>
					<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600'>
						<Package size={19} />
					</div>
					<div>
						<h3 className='font-bold text-slate-900'>Item Consumption</h3>
						<p className='text-xs text-slate-500'>
							Food consumption by student group for the selected date range
							(kg).
						</p>
					</div>
				</div>
			</div>

			<div className='overflow-x-auto'>
				<table className='w-full min-w-[700px] text-left'>
					<thead className='bg-slate-50'>
						<tr className='border-b border-slate-200'>
							{['Item', 'Balvatika + 1-5', 'Class 6-8', 'Total'].map(
								(heading, index) => (
									<th
										key={heading}
										className={`px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 ${
											index > 0 ? 'text-right' : ''
										}`}
									>
										{heading}
									</th>
								)
							)}
						</tr>
					</thead>

					<tbody className='divide-y divide-slate-100'>
						{ITEMS.map(item => {
							const row = data?.[item] || {}

							return (
								<tr key={item} className='hover:bg-slate-50/70'>
									<td className='px-5 py-4'>
										<div className='flex items-center gap-3'>
											<div className='flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-xs font-bold text-indigo-600'>
												{ITEM_LABELS[item].charAt(0)}
											</div>
											<span className='font-semibold text-slate-900'>
												{ITEM_LABELS[item]}
											</span>
										</div>
									</td>

									<td className='px-5 py-4 text-right text-sm text-slate-600'>
										{formatKg(row.balvatika_1_5)} kg
									</td>
									<td className='px-5 py-4 text-right text-sm text-slate-600'>
										{formatKg(row['6_8'])} kg
									</td>
									<td className='px-5 py-4 text-right text-sm font-bold text-indigo-700'>
										{formatKg(row.total)} kg
									</td>
								</tr>
							)
						})}
					</tbody>
				</table>
			</div>
		</div>
	)
}

// =====================================================
// DAILY ENTRIES TABLE
// =====================================================

function DailyEntriesTable({ entries = [] }) {
	return (
		<div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
			<div className='border-b border-slate-200 px-5 py-4'>
				<div className='flex items-center gap-3'>
					<div className='flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600'>
						<CalendarDays size={19} />
					</div>
					<div>
						<h3 className='font-bold text-slate-900'>Daily Entries</h3>
						<p className='text-xs text-slate-500'>
							Day-wise total strength, present students and beneficiaries.
						</p>
					</div>
				</div>
			</div>

			<div className='overflow-x-auto'>
				<table className='w-full min-w-[1150px] text-left'>
					<thead className='bg-slate-50'>
						<tr className='border-b border-slate-200'>
							<th
								rowSpan={2}
								className='whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500'
							>
								Date
							</th>

							{GROUPS.map(group => (
								<th
									key={group.key}
									colSpan={3}
									className='border-l border-slate-200 px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-slate-600'
								>
									{group.title}
								</th>
							))}

							<th
								colSpan={3}
								className='border-l border-slate-200 px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-indigo-700'
							>
								Overall
							</th>

							<th
								rowSpan={2}
								className='px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500'
							>
								Items
							</th>
						</tr>

						<tr className='border-b border-slate-200'>
							{Array.from({ length: 4 }, (_, index) => (
								<Fragment key={`attendance-heading-${index}`}>
									<th className='border-l border-slate-200 px-3 py-2 text-right text-[10px] font-bold uppercase text-blue-700'>
										Total
									</th>
									<th className='px-3 py-2 text-right text-[10px] font-bold uppercase text-emerald-700'>
										Present
									</th>
									<th className='px-3 py-2 text-right text-[10px] font-bold uppercase text-violet-700'>
										Beneficiary
									</th>
								</Fragment>
							))}
						</tr>
					</thead>

					<tbody className='divide-y divide-slate-100'>
						{entries.length ? (
							entries.map((entry, index) => {
								const attendance = getEntryAttendance(entry)

								return (
									<tr
										key={entry._id || `${entry.date}-${index}`}
										className='hover:bg-slate-50/70'
									>
										<td className='whitespace-nowrap px-4 py-4'>
											<div className='flex items-center gap-2'>
												<CalendarDays size={16} className='text-slate-400' />
												<span className='text-sm font-semibold text-slate-700'>
													{formatDate(entry.date)}
												</span>
											</div>
										</td>

										{GROUPS.map(group => (
											<AttendanceCells
												key={group.key}
												data={attendance[group.key]}
											/>
										))}

										<AttendanceCells data={attendance.total} highlight />

										<td className='px-4 py-4 text-right text-sm text-slate-600'>
											{entry.items?.length || 0}
										</td>
									</tr>
								)
							})
						) : (
							<EmptyTableRow
								colSpan={14}
								message='No daily entries found for this date range.'
							/>
						)}
					</tbody>
				</table>
			</div>
		</div>
	)
}

function AttendanceCells({ data, highlight = false }) {
	return (
		<>
			<td
				className={`border-l border-slate-100 px-3 py-4 text-right text-sm ${
					highlight ? 'font-bold text-blue-700' : 'text-blue-700'
				}`}
			>
				{formatNumber(data.total)}
			</td>
			<td
				className={`px-3 py-4 text-right text-sm ${
					highlight ? 'font-bold text-emerald-700' : 'text-emerald-700'
				}`}
			>
				{formatNumber(data.present)}
			</td>
			<td
				className={`px-3 py-4 text-right text-sm ${
					highlight ? 'font-bold text-violet-700' : 'text-violet-700'
				}`}
			>
				{formatNumber(data.beneficiary)}
			</td>
		</>
	)
}

// =====================================================
// EMPTY REPORT
// =====================================================

function EmptyReport({ icon, title, description }) {
	return (
		<div className='rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 shadow-sm'>
			<div className='flex flex-col items-center justify-center text-center'>
				<div className='flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600'>
					{icon}
				</div>
				<h3 className='mt-5 text-lg font-bold text-slate-900'>{title}</h3>
				<p className='mt-1 max-w-md text-sm leading-6 text-slate-500'>
					{description}
				</p>
			</div>
		</div>
	)
}

// =====================================================
// EMPTY TABLE ROW
// =====================================================

function EmptyTableRow({ colSpan, message }) {
	return (
		<tr>
			<td colSpan={colSpan} className='px-5 py-12 text-center'>
				<div className='flex flex-col items-center'>
					<div className='flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400'>
						<FileText size={20} />
					</div>
					<p className='mt-3 text-sm font-medium text-slate-500'>{message}</p>
				</div>
			</td>
		</tr>
	)
}
