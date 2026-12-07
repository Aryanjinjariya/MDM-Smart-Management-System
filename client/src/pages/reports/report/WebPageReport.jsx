import html2pdf from 'html2pdf.js'
import {
	CalendarDays,
	FileSpreadsheet,
	FileText,
	Loader2,
	Printer,
	RefreshCw,
	School
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import * as XLSX from 'xlsx'

import { fetchFoodRates } from '../../../features/foodRates/foodRatesSlice'
import {
	fetchDailyReport,
	fetchStockReport
} from '../../../features/reports/reportsSlice'
import { fetchSchool } from '../../../features/school/schoolSlice'

// ============================================================
// CONSTANTS
// ============================================================

const ITEMS = ['wheat', 'rice', 'dal', 'oil', 'chana']

const ITEM_LABELS = {
	wheat: 'Wheat',
	rice: 'Rice',
	dal: 'Dal',
	oil: 'Oil',
	chana: 'Chana'
}

const STUDENT_GROUPS = [
	{ key: 'balvatika', label: 'Balvatika' },
	{ key: 'class1_5', label: 'Class 1–5' },
	{ key: 'class6_8', label: 'Class 6–8' }
]

const LANGUAGE = {
	en: {
		title: 'MID-DAY MEAL REPORT',
		subtitle: 'School Meal Management Report',
		schoolDetails: 'School Information',
		month: 'Report Month',
		school: 'School Name',
		udise: 'UDISE Code',
		address: 'Address',
		district: 'District',
		state: 'State',
		phone: 'Contact Number',

		page1: 'STUDENT INFORMATION',
		page2: 'FOOD GRAIN AND STOCK INFORMATION',

		section21: '2.1 Student Enrolment',
		section22: '2.2 Student Attendance',
		section23: '2.3 Student Beneficiaries',

		section61: '6.1 Balvatika Food-Grain Stock',
		section62: '6.2 Class 1–5 Food-Grain Stock',
		section63: '6.3 Class 6–8 Food-Grain Stock',
		section64: '6.4 Total Food-Grain Stock',
		section65: '6.5 Tithi Bhojan Details',

		group: 'Student Group',
		total: 'Total',
		grandTotal: 'Grand Total',
		present: 'Present Students',
		beneficiaries: 'Beneficiaries',
		boys: 'Boys',
		girls: 'Girls',

		item: 'Food Item',
		opening: 'Opening',
		received: 'Received',
		available: 'Total Available',
		used: 'Consumed',
		closing: 'Closing',
		rate: 'Rate (kg/student)',
		kendraNo: 'Kendra No.',
		unit: 'Unit',
		quantity: 'Quantity',
		remarks: 'Remarks',
		date: 'Date',
		details: 'Details',
		organizer: 'Organizer',
		students: 'Students Benefited',
		otherStock: 'Other Stock Item',

		noData: 'No saved records available',
		combinedNote:
			'The backend stores Balvatika and Class 1–5 stock together. This combined quantity is displayed under Class 1–5 to avoid duplicate stock counting.',
		balvatikaNote:
			'Separate Balvatika stock is not stored in the current database. Therefore, all quantities in this section are displayed as 0.000.',
		totalStockNote:
			'Total stock is calculated by adding Balvatika, Class 1–5 and Class 6–8 quantities. Balvatika is currently 0.000 because separate stock is not stored.',
		notConfigured: 'Not configured in the current database',

		page: 'Page',
		of: 'of',
		preparedBy: 'Prepared By',
		verifiedBy: 'Verified By',
		headTeacher: 'Head Teacher',
		signature: 'Signature',

		downloadPdf: 'Download 2-Page PDF',
		downloadExcel: 'Download Excel',
		refresh: 'Refresh Report',
		loading: 'Loading report data...',
		noSchool: 'School information not available',
		fetchError: 'Some report data could not be loaded.',
		print: 'Print',

		additionalDetails: 'Additional Report Details',
		manualDescription: 'These fields are currently entered manually.',
		otherStockName: 'Other Stock Item',
		otherStockQuantity: 'Other Stock Quantity',
		otherStockUnit: 'Other Stock Unit',
		otherStockRemarks: 'Other Stock Remarks',
		tithiDate: 'Tithi Bhojan Date',
		tithiDetails: 'Tithi Bhojan Details',
		organizerName: 'Organizer',
		studentCount: 'Students Benefited',
		tithiRemarks: 'Tithi Bhojan Remarks',
		name: 'Name',
		enterItem: 'Enter item name',
		enterQuantity: 'Enter quantity',
		enterDetails: 'Enter details',
		enterRemarks: 'Remarks',
		enterName: 'Enter name',
		kg: 'kg',
		gram: 'g',
		litre: 'Litre',
		piece: 'Piece'
	},

	gu: {
		title: 'મધ્યાહન ભોજન અહેવાલ',
		subtitle: 'શાળા ભોજન વ્યવસ્થાપન અહેવાલ',
		schoolDetails: 'શાળાની માહિતી',
		month: 'અહેવાલ મહિનો',
		school: 'શાળાનું નામ',
		udise: 'યુડાઇસ કોડ',
		address: 'સરનામું',
		district: 'જિલ્લો',
		state: 'રાજ્ય',
		phone: 'સંપર્ક નંબર',

		page1: 'વિદ્યાર્થીની માહિતી',
		page2: 'અનાજ અને સ્ટોકની માહિતી',

		section21: '2.1 વિદ્યાર્થીઓની નોંધણી',
		section22: '2.2 વિદ્યાર્થીઓની હાજરી',
		section23: '2.3 લાભાર્થી વિદ્યાર્થીઓ',

		section61: '6.1 બાલવાટિકા અનાજનો સ્ટોક',
		section62: '6.2 ધોરણ 1 થી 5 અનાજનો સ્ટોક',
		section63: '6.3 ધોરણ 6 થી 8 અનાજનો સ્ટોક',
		section64: '6.4 કુલ અનાજનો સ્ટોક',
		section65: '6.5 તિથિ ભોજનની વિગતો',

		group: 'વિદ્યાર્થી જૂથ',
		total: 'કુલ',
		grandTotal: 'કુલ સરવાળો',
		present: 'હાજર વિદ્યાર્થીઓ',
		beneficiaries: 'લાભાર્થીઓ',
		boys: 'છોકરાઓ',
		girls: 'છોકરીઓ',

		item: 'ખાદ્ય વસ્તુ',
		opening: 'શરૂઆતનો જથ્થો',
		received: 'મળેલ જથ્થો',
		available: 'કુલ ઉપલબ્ધ',
		used: 'વપરાયેલ',
		closing: 'બાકી જથ્થો',
		rate: 'દર (કિગ્રા/વિદ્યાર્થી)',
		kendraNo: 'કેન્દ્ર નંબર',
		unit: 'એકમ',
		quantity: 'જથ્થો',
		remarks: 'નોંધ',
		date: 'તારીખ',
		details: 'વિગતો',
		organizer: 'આયોજક',
		students: 'લાભાર્થી વિદ્યાર્થીઓ',
		otherStock: 'અન્ય સ્ટોક વસ્તુ',

		noData: 'સેવ કરેલ માહિતી ઉપલબ્ધ નથી',
		combinedNote:
			'હાલની સિસ્ટમમાં બાલવાટિકા અને ધોરણ 1 થી 5 નો સ્ટોક સંયુક્ત રીતે સંગ્રહિત થાય છે. આ જથ્થો બમણો ન થાય તે માટે ધોરણ 1 થી 5 હેઠળ દર્શાવવામાં આવ્યો છે.',
		balvatikaNote:
			'હાલના ડેટાબેઝમાં બાલવાટિકાનો અલગ સ્ટોક સંગ્રહિત નથી. તેથી આ વિભાગમાં તમામ જથ્થો 0.000 દર્શાવવામાં આવ્યો છે.',
		totalStockNote:
			'કુલ સ્ટોકની ગણતરી બાલવાટિકા, ધોરણ 1 થી 5 અને ધોરણ 6 થી 8 ના જથ્થાને ઉમેરીને કરવામાં આવે છે.',
		notConfigured: 'હાલના ડેટાબેઝમાં ગોઠવેલ નથી',

		page: 'પાનું',
		of: 'માંથી',
		preparedBy: 'તૈયાર કરનાર',
		verifiedBy: 'ચકાસણી કરનાર',
		headTeacher: 'મુખ્ય શિક્ષક',
		signature: 'સહી',

		downloadPdf: '2 પાનાનો PDF ડાઉનલોડ',
		downloadExcel: 'Excel ડાઉનલોડ',
		refresh: 'અહેવાલ ફરી લોડ કરો',
		loading: 'અહેવાલની માહિતી લોડ થઈ રહી છે...',
		noSchool: 'શાળાની માહિતી ઉપલબ્ધ નથી',
		fetchError: 'કેટલીક અહેવાલ માહિતી લોડ થઈ શકી નથી.',
		print: 'પ્રિન્ટ',

		additionalDetails: 'વધારાની અહેવાલ માહિતી',
		manualDescription: 'આ માહિતી હાલમાં મેન્યુઅલી દાખલ કરવામાં આવે છે.',
		otherStockName: 'અન્ય સ્ટોક વસ્તુ',
		otherStockQuantity: 'અન્ય સ્ટોકનો જથ્થો',
		otherStockUnit: 'અન્ય સ્ટોકનો એકમ',
		otherStockRemarks: 'અન્ય સ્ટોકની નોંધ',
		tithiDate: 'તિથિ ભોજનની તારીખ',
		tithiDetails: 'તિથિ ભોજનની વિગતો',
		organizerName: 'આયોજક',
		studentCount: 'લાભાર્થી વિદ્યાર્થીઓ',
		tithiRemarks: 'તિથિ ભોજનની નોંધ',
		name: 'નામ',
		enterItem: 'વસ્તુનું નામ દાખલ કરો',
		enterQuantity: 'જથ્થો દાખલ કરો',
		enterDetails: 'વિગતો દાખલ કરો',
		enterRemarks: 'નોંધ',
		enterName: 'નામ દાખલ કરો',
		kg: 'કિગ્રા',
		gram: 'ગ્રામ',
		litre: 'લિટર',
		piece: 'નંગ'
	}
}

// ============================================================
// GENERAL HELPERS
// ============================================================

const number = value => {
	const result = Number(value)
	return Number.isFinite(result) ? result : 0
}

const formatStock = value => {
	const grams = number(value)
	const kilograms = grams / 1000

	return `${kilograms.toFixed(3)}kg`
}

const formatNumber = value => number(value).toLocaleString('en-IN')

const getCurrentMonth = () => {
	const date = new Date()

	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

const formatMonth = value => {
	if (!value) return '—'

	const [year, month] = value.split('-')

	return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString(
		'en-IN',
		{
			month: 'long',
			year: 'numeric'
		}
	)
}

const getMonthEntries = report => {
	if (Array.isArray(report)) return report

	return (
		report?.daily_entries ||
		report?.entries ||
		report?.data?.daily_entries ||
		report?.data?.entries ||
		report?.data?.records ||
		[]
	)
}

const getSchoolObject = data => {
	return data?.school || data?.data?.school || data?.data || data || {}
}

const getSchoolValue = (school, keys) => {
	for (const key of keys) {
		const value = school?.[key]

		if (value !== undefined && value !== null && value !== '') {
			return value
		}
	}

	return '—'
}

// ============================================================
// STUDENT CATEGORY CALCULATIONS
// ============================================================

const EMPTY_CATEGORY_TOTAL = {
	scBoy: 0,
	scGirl: 0,
	scTotal: 0,
	stBoy: 0,
	stGirl: 0,
	stTotal: 0,
	obcBoy: 0,
	obcGirl: 0,
	obcTotal: 0,
	otherBoy: 0,
	otherGirl: 0,
	otherTotal: 0,
	totalBoy: 0,
	totalGirl: 0,
	grandTotal: 0
}

const getCategoryBreakdown = category => {
	const scBoy = number(category?.sc_boy)
	const scGirl = number(category?.sc_girl)

	const stBoy = number(category?.st_boy)
	const stGirl = number(category?.st_girl)

	const obcBoy = number(category?.obc_boy)
	const obcGirl = number(category?.obc_girl)

	const otherBoy = number(category?.other_boy)
	const otherGirl = number(category?.other_girl)

	const totalBoy = scBoy + stBoy + obcBoy + otherBoy
	const totalGirl = scGirl + stGirl + obcGirl + otherGirl

	return {
		scBoy,
		scGirl,
		scTotal: scBoy + scGirl,

		stBoy,
		stGirl,
		stTotal: stBoy + stGirl,

		obcBoy,
		obcGirl,
		obcTotal: obcBoy + obcGirl,

		otherBoy,
		otherGirl,
		otherTotal: otherBoy + otherGirl,

		totalBoy,
		totalGirl,
		grandTotal: totalBoy + totalGirl
	}
}

const addCategoryBreakdown = (target, source) => {
	Object.keys(target).forEach(key => {
		target[key] += number(source[key])
	})

	return target
}

const getStudentSummary = (entries, metric) => {
	const sortedEntries = [...(entries || [])].sort(
		(a, b) => new Date(a.date) - new Date(b.date)
	)

	const latestEntry = sortedEntries.at(-1)

	const rows = STUDENT_GROUPS.map(group => {
		let values = { ...EMPTY_CATEGORY_TOTAL }

		if (metric === 'total') {
			values = getCategoryBreakdown(latestEntry?.[`${group.key}_total`])
		} else {
			sortedEntries.forEach(entry => {
				const category = getCategoryBreakdown(entry?.[`${group.key}_${metric}`])

				addCategoryBreakdown(values, category)
			})
		}

		return {
			group: group.label,
			...values
		}
	})

	const total = { ...EMPTY_CATEGORY_TOTAL }

	rows.forEach(row => {
		addCategoryBreakdown(total, row)
	})

	return { rows, total }
}

// ============================================================
// STOCK HELPERS
// ============================================================

// Supports the response shape returned by your /report/monthly endpoint.
const getStockGroup = (stock, group) => {
	return (
		stock?.groups?.[group] ||
		stock?.stock?.[group] ||
		stock?.data?.groups?.[group] ||
		stock?.data?.stock?.[group] ||
		{}
	)
}

const getStockItems = groupData => {
	const items = groupData?.items || groupData?.stock || []

	return ITEMS.map(item => {
		const found = items.find(row => row.item === item) || {}

		return {
			item,
			opening: number(found.opening),
			received: number(found.received),
			total: number(found.total),
			used: number(found.used),
			closing: number(found.closing)
		}
	})
}

// Section 6.1: Balvatika is zero because the backend does not
// store Balvatika separately.
const getBalvatikaZeroItems = () => {
	return ITEMS.map(item => ({
		item,
		opening: 0,
		received: 0,
		total: 0,
		used: 0,
		closing: 0
	}))
}

// Section 6.2: This is the combined backend group
// balvatika_1_5, displayed under Class 1–5.
const getClass1To5Items = stockReport => {
	return getStockItems(getStockGroup(stockReport, 'balvatika_1_5'))
}

// Section 6.3: Class 6–8 backend group.
const getClass6To8Items = stockReport => {
	return getStockItems(getStockGroup(stockReport, '6_8'))
}

// Section 6.4: Add 6.1 + 6.2 + 6.3 item by item.
// Since 6.1 is zero, this equals the combined group + Class 6–8.
const getTotalStockItems = stockReport => {
	const balvatika = getBalvatikaZeroItems()
	const class1To5 = getClass1To5Items(stockReport)
	const class6To8 = getClass6To8Items(stockReport)

	return ITEMS.map(itemName => {
		const a = balvatika.find(item => item.item === itemName)
		const b = class1To5.find(item => item.item === itemName)
		const c = class6To8.find(item => item.item === itemName)

		return {
			item: itemName,
			opening: a.opening + b.opening + c.opening,
			received: a.received + b.received + c.received,
			total: a.total + b.total + c.total,
			used: a.used + b.used + c.used,
			closing: a.closing + b.closing + c.closing
		}
	})
}

const getRate = (rates, group, item) => {
	const found = (rates || []).find(
		rate => rate.group === group && rate.item === item
	)

	if (!found) return null

	// Convert grams per student into kilograms per student.
	return number(found.gram_per_student) / 1000
}

const formatRate = value => {
	if (value === null || value === undefined) return '—'

	return value.toFixed(3)
}
// ============================================================
// REPORT COMPONENTS
// ============================================================

function ReportSection({ title, children }) {
	return (
		<section className='report-section'>
			<h3 className='report-section-title'>{title}</h3>
			{children}
		</section>
	)
}

function ReportTable({ headers, rows, emptyText }) {
	return (
		<div className='report-table-wrap'>
			<table className='report-table'>
				<thead>
					<tr>
						{headers.map((header, index) => (
							<th key={`${header}-${index}`}>{header}</th>
						))}
					</tr>
				</thead>

				<tbody>
					{rows.length ? (
						rows.map((row, rowIndex) => (
							<tr key={rowIndex}>
								{row.map((cell, cellIndex) => (
									<td key={cellIndex}>{cell ?? '—'}</td>
								))}
							</tr>
						))
					) : (
						<tr>
							<td colSpan={headers.length} className='report-empty'>
								{emptyText}
							</td>
						</tr>
					)}
				</tbody>
			</table>
		</div>
	)
}

// ============================================================
// STUDENT CATEGORY TABLE
// ============================================================

function StudentCategoryTable({ summary, t }) {
	const columns = [
		{ key: 'scBoy', label: t.boys },
		{ key: 'scGirl', label: t.girls },
		{ key: 'scTotal', label: t.total },

		{ key: 'stBoy', label: t.boys },
		{ key: 'stGirl', label: t.girls },
		{ key: 'stTotal', label: t.total },

		{ key: 'obcBoy', label: t.boys },
		{ key: 'obcGirl', label: t.girls },
		{ key: 'obcTotal', label: t.total },

		{ key: 'otherBoy', label: t.boys },
		{ key: 'otherGirl', label: t.girls },
		{ key: 'otherTotal', label: t.total },

		{ key: 'totalBoy', label: t.boys },
		{ key: 'totalGirl', label: t.girls },
		{ key: 'grandTotal', label: t.total }
	]

	const rows = [
		...(summary?.rows || []),
		{
			group: t.grandTotal,
			...(summary?.total || EMPTY_CATEGORY_TOTAL)
		}
	]

	return (
		<div className='report-table-wrap'>
			<table className='report-table student-category-table'>
				<thead>
					<tr>
						<th rowSpan={2}>{t.group}</th>
						<th colSpan={3}>SC</th>
						<th colSpan={3}>ST</th>
						<th colSpan={3}>OBC</th>
						<th colSpan={3}>Other</th>
						<th colSpan={3}>{t.total}</th>
					</tr>

					<tr>
						{columns.map((column, index) => (
							<th key={`${column.key}-${index}`}>{column.label}</th>
						))}
					</tr>
				</thead>

				<tbody>
					{rows.map((row, index) => (
						<tr
							key={row.group}
							className={index === rows.length - 1 ? 'report-total-row' : ''}
						>
							<td>{row.group}</td>

							{columns.map((column, columnIndex) => (
								<td key={`${column.key}-${columnIndex}`}>
									{formatNumber(row[column.key])}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}

// ============================================================
// STOCK TABLE
// ============================================================

function StockTable({ items, rates, rateGroup, t }) {
	const rows = items.map(item => [
		ITEM_LABELS[item.item],
		formatStock(item.opening),
		formatStock(item.received),
		formatStock(item.total),
		formatStock(item.used),
		formatStock(item.closing),
		formatRate(getRate(rates, rateGroup, item.item))
	])

	return (
		<ReportTable
			headers={[
				t.item,
				t.opening,
				t.received,
				t.available,
				t.used,
				t.closing,
				t.rate
			]}
			rows={rows}
			emptyText={t.noData}
		/>
	)
}

// ============================================================
// EXCEL STUDENT EXPORT
// ============================================================

const createStudentExcelRows = (summary, t) => {
	const columns = [
		'scBoy',
		'scGirl',
		'scTotal',
		'stBoy',
		'stGirl',
		'stTotal',
		'obcBoy',
		'obcGirl',
		'obcTotal',
		'otherBoy',
		'otherGirl',
		'otherTotal',
		'totalBoy',
		'totalGirl',
		'grandTotal'
	]

	const header = [
		t.group,
		'SC - ' + t.boys,
		'SC - ' + t.girls,
		'SC - ' + t.total,
		'ST - ' + t.boys,
		'ST - ' + t.girls,
		'ST - ' + t.total,
		'OBC - ' + t.boys,
		'OBC - ' + t.girls,
		'OBC - ' + t.total,
		'Other - ' + t.boys,
		'Other - ' + t.girls,
		'Other - ' + t.total,
		t.boys,
		t.girls,
		t.grandTotal
	]

	const rows = (summary?.rows || []).map(row => [
		row.group,
		...columns.map(key => number(row[key]))
	])

	const totalRow = [
		t.grandTotal,
		...columns.map(key => number(summary?.total?.[key]))
	]

	return [header, ...rows, totalRow]
}

// Stock Excel rows use fixed 3-decimal strings to preserve
// the requested 0.000 display format in Excel.
const createStockExcelRows = (items, rates, rateGroup, t) => {
	return [
		[
			t.item,
			t.opening,
			t.received,
			t.available,
			t.used,
			t.closing,
			t.rate,
			t.unit
		],
		...items.map(item => [
			ITEM_LABELS[item.item],
			formatStock(item.opening),
			formatStock(item.received),
			formatStock(item.total),
			formatStock(item.used),
			formatStock(item.closing),
			formatRate(getRate(rates, rateGroup, item.item)) === '—'
				? t.notConfigured
				: formatRate(getRate(rates, rateGroup, item.item))
		])
	]
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function WebPageReport() {
	const dispatch = useDispatch()
	const reportRef = useRef(null)

	const [month, setMonth] = useState(getCurrentMonth)
	const [language, setLanguage] = useState('en')
	const [loadingLocal, setLoadingLocal] = useState(false)
	const [loadError, setLoadError] = useState('')

	const [manual, setManual] = useState({
		otherStock: '',
		otherQuantity: '',
		otherUnit: 'kg',
		otherRemarks: '',

		tithiDate: '',
		tithiDetails: '',
		tithiOrganizer: '',
		tithiStudents: '',
		tithiRemarks: '',

		preparedBy: '',
		verifiedBy: '',
		headTeacher: ''
	})

	const t = LANGUAGE[language]

	// Redux states
	const schoolState = useSelector(state => state.school)
	const foodRateState = useSelector(state => state.foodRates)
	const reportsState = useSelector(state => state.reports)

	// School data
	const school = useMemo(
		() => getSchoolObject(schoolState?.data || schoolState?.school),
		[schoolState]
	)

	const schoolName = getSchoolValue(school, [
		'name',
		'schoolName',
		'school_name'
	])

	const displayedSchoolName = schoolName === '—' ? t.noSchool : schoolName

	// Report data
	const dailyReport =
		reportsState?.daily ||
		reportsState?.dailyReport ||
		reportsState?.dailyData ||
		null

	const stockReport =
		reportsState?.stock ||
		reportsState?.stockReport ||
		reportsState?.stockData ||
		null

	const foodRates = foodRateState?.items || []

	const entries = useMemo(() => getMonthEntries(dailyReport), [dailyReport])

	// Student summaries
	const enrolment = useMemo(
		() => getStudentSummary(entries, 'total'),
		[entries]
	)

	const attendance = useMemo(
		() => getStudentSummary(entries, 'present'),
		[entries]
	)

	const beneficiaries = useMemo(
		() => getStudentSummary(entries, 'beneficiary'),
		[entries]
	)

	// Official stock report sections
	const stockBalvatika = useMemo(() => getBalvatikaZeroItems(), [])

	const stockClass15 = useMemo(
		() => getClass1To5Items(stockReport),
		[stockReport]
	)

	const stockClass68 = useMemo(
		() => getClass6To8Items(stockReport),
		[stockReport]
	)

	const stockGrandTotal = useMemo(
		() => getTotalStockItems(stockReport),
		[stockReport]
	)

	// ========================================================
	// FETCH DATABASE DATA
	// ========================================================

	const loadReport = useCallback(async () => {
		if (!month) return

		setLoadingLocal(true)
		setLoadError('')

		try {
			const requests = [
				dispatch(fetchSchool()),
				dispatch(fetchFoodRates()),
				dispatch(fetchDailyReport(month)),
				dispatch(fetchStockReport(month))
			]

			const results = await Promise.allSettled(
				requests.map(request => request.unwrap())
			)

			const failed = results.filter(result => result.status === 'rejected')

			if (failed.length) {
				console.error('Report loading errors:', failed)
				setLoadError(t.fetchError)
			}
		} catch (error) {
			console.error('Report loading failed:', error)
			setLoadError(t.fetchError)
		} finally {
			setLoadingLocal(false)
		}
	}, [dispatch, month, t.fetchError])

	useEffect(() => {
		loadReport()
	}, [loadReport])

	// ========================================================
	// MANUAL INPUT
	// ========================================================

	const updateManual = (key, value) => {
		setManual(previous => ({
			...previous,
			[key]: value
		}))
	}

	// ========================================================
	// EXCEL EXPORT
	// ========================================================

	const downloadExcel = () => {
		const workbook = XLSX.utils.book_new()

		const page1 = [
			[t.title],
			[t.month, formatMonth(month)],
			[],
			[t.schoolDetails],
			[t.school, getSchoolValue(school, ['name', 'schoolName', 'school_name'])],
			[
				t.kendraNo,
				getSchoolValue(school, [
					'Kendra No.',
					'kendraNo',
					'kendra_no',
					'kendraNumber',
					'kendra_number'
				])
			],
			[t.udise, getSchoolValue(school, ['udise', 'udiseCode', 'udise_code'])],
			[t.address, getSchoolValue(school, ['address', 'schoolAddress'])],
			[t.district, getSchoolValue(school, ['district'])],
			[t.state, getSchoolValue(school, ['state'])],
			[t.phone, getSchoolValue(school, ['phone', 'mobile', 'contact'])],
			[],
			[t.section21],
			...createStudentExcelRows(enrolment, t),
			[],
			[t.section22],
			...createStudentExcelRows(attendance, t),
			[],
			[t.section23],
			...createStudentExcelRows(beneficiaries, t)
		]

		const page2 = [
			[t.title],
			[t.month, formatMonth(month)],
			[],

			// 6.1 Balvatika: always zero
			[t.section61],
			...createStockExcelRows(stockBalvatika, foodRates, 'balvatika_1_5', t),
			[t.balvatikaNote],
			[],

			// 6.2 Class 1–5: combined backend group
			[t.section62],
			...createStockExcelRows(stockClass15, foodRates, 'balvatika_1_5', t),
			[t.combinedNote],
			[],

			// 6.3 Class 6–8
			[t.section63],
			...createStockExcelRows(stockClass68, foodRates, '6_8', t),
			[],

			// 6.4 Total stock: sum of sections 6.1 + 6.2 + 6.3
			[t.section64],
			...createStockExcelRows(stockGrandTotal, foodRates, null, t),
			[t.totalStockNote],
			[],

			// Additional manually entered stock details
			[t.otherStock],
			[t.otherStock, t.quantity, t.unit, t.remarks],
			[
				manual.otherStock || '—',
				manual.otherQuantity || '—',
				manual.otherUnit,
				manual.otherRemarks || '—'
			],
			[],

			// 6.5 Tithi Bhojan
			[t.section65],
			[t.date, t.details, t.organizer, t.students, t.remarks],
			[
				manual.tithiDate || '—',
				manual.tithiDetails || '—',
				manual.tithiOrganizer || '—',
				manual.tithiStudents || '—',
				manual.tithiRemarks || '—'
			],
			[],
			[t.preparedBy, manual.preparedBy || '—'],
			[t.verifiedBy, manual.verifiedBy || '—'],
			[t.headTeacher, manual.headTeacher || '—']
		]

		const createSheet = rows => {
			const sheet = XLSX.utils.aoa_to_sheet(rows)

			sheet['!cols'] = Array.from({ length: 16 }, (_, index) => ({
				wch: index === 0 ? 30 : 16
			}))

			sheet['!freeze'] = {
				xSplit: 0,
				ySplit: 2
			}

			return sheet
		}

		XLSX.utils.book_append_sheet(workbook, createSheet(page1), 'Page 1')
		XLSX.utils.book_append_sheet(workbook, createSheet(page2), 'Page 2')

		XLSX.writeFile(workbook, `MDM_Report_${month}.xlsx`)
	}

	// ========================================================
	// PDF EXPORT
	// ========================================================

	const downloadPdf = async () => {
		if (!reportRef.current) return

		const options = {
			margin: 0,
			filename: `MDM_Report_${month}.pdf`,

			image: {
				type: 'jpeg',
				quality: 0.98
			},

			html2canvas: {
				scale: 2,
				useCORS: true,
				backgroundColor: '#ffffff',
				scrollY: 0
			},

			jsPDF: {
				unit: 'mm',
				format: 'a4',
				orientation: 'portrait',
				compress: true
			},

			pagebreak: {
				mode: ['css', 'legacy'],
				before: ['#mdm-report-page-2']
			}
		}

		try {
			await html2pdf().set(options).from(reportRef.current).save()
		} catch (error) {
			console.error('PDF export failed:', error)
			window.print()
		}
	}

	const printReport = () => {
		window.print()
	}

	const hasReportData = Boolean(dailyReport || stockReport)

	// ========================================================
	// RENDER
	// ========================================================

	return (
		<section className='min-h-screen bg-slate-50 px-3 py-5 sm:px-6 lg:px-8'>
			<style>{`
				.report-export-root {
					width: 198mm;
					margin: 0 auto;
					background: #ffffff;
					color: #111827;
					font-family: Arial, 'Noto Sans Gujarati', sans-serif;
				}

				.mdm-a4-page {
					width: 198mm;
					height: 285mm;
					box-sizing: border-box;
					padding: 7mm;
					background: #ffffff;
					overflow: hidden;
					position: relative;
					page-break-after: always;
					break-after: page;
				}

				.mdm-a4-page:last-child {
					page-break-after: auto;
					break-after: auto;
				}

				.report-heading {
					text-align: center;
					border-bottom: 2px solid #1e3a8a;
					padding-bottom: 7px;
					margin-bottom: 9px;
				}

				.report-heading h1 {
					font-size: 17px;
					font-weight: 800;
					margin: 0;
					letter-spacing: .3px;
				}

				.report-heading p {
					font-size: 10px;
					margin: 3px 0 0;
					color: #475569;
				}

				.report-school-grid {
					display: grid;
					grid-template-columns: 1fr 1fr;
					gap: 5px 14px;
					border: 1px solid #94a3b8;
					padding: 8px;
					margin-bottom: 9px;
					font-size: 9px;
				}

				.report-school-grid strong {
					color: #334155;
					margin-right: 4px;
				}

				.report-section {
					margin-top: 8px;
					break-inside: avoid;
				}

				.report-section-title {
					background: #e8eefc;
					border-left: 3px solid #1d4ed8;
					padding: 5px 7px;
					font-size: 10px;
					font-weight: 800;
					margin: 0 0 5px;
					color: #172554;
				}

				.report-table-wrap {
					width: 100%;
					overflow: hidden;
				}

				.report-table {
					width: 100%;
					border-collapse: collapse;
					table-layout: fixed;
					font-size: 8px;
				}

				.report-table th,
				.report-table td {
					border: 1px solid #94a3b8;
					padding: 4px 3px;
					text-align: center;
					overflow-wrap: anywhere;
				}

				.report-table th {
					background: #f1f5f9;
					font-weight: 700;
					color: #1e293b;
				}

				.report-table td:first-child,
				.report-table th:first-child {
					text-align: left;
				}

				.report-empty {
					text-align: center !important;
					color: #64748b;
					padding: 7px !important;
				}

				.student-category-table {
					width: 100%;
					table-layout: fixed;
					font-size: 6.5px;
					border-collapse: collapse;
				}

				.student-category-table th,
				.student-category-table td {
					padding: 3px 1px;
					border: 1px solid #94a3b8;
					text-align: center;
					vertical-align: middle;
					overflow-wrap: anywhere;
				}

				.student-category-table th:first-child,
				.student-category-table td:first-child {
					width: 15%;
					text-align: left;
					font-weight: 700;
				}

				.student-category-table thead tr:first-child th {
					background: #dbeafe;
					color: #1e3a8a;
					font-weight: 800;
				}

				.student-category-table thead tr:nth-child(2) th {
					background: #eff6ff;
					color: #1e293b;
					font-weight: 700;
				}

				.student-category-table .report-total-row td {
					background: #e2e8f0;
					color: #0f172a;
					font-weight: 800;
					border-top: 2px solid #475569;
				}

				.report-note {
					font-size: 7px;
					line-height: 1.35;
					color: #475569;
					border: 1px solid #cbd5e1;
					background: #f8fafc;
					padding: 5px 6px;
					margin-top: 5px;
				}

				.report-signatures {
					display: grid;
					grid-template-columns: repeat(3, 1fr);
					gap: 14px;
					margin-top: 18px;
					font-size: 8px;
					text-align: center;
				}

				.report-signatures div {
					border-top: 1px solid #475569;
					padding-top: 5px;
				}

				.report-page-footer {
					position: absolute;
					bottom: 5mm;
					left: 7mm;
					right: 7mm;
					display: flex;
					justify-content: space-between;
					border-top: 1px solid #cbd5e1;
					padding-top: 4px;
					font-size: 7px;
					color: #64748b;
				}

				.report-input {
					width: 100%;
					border: 1px solid #cbd5e1;
					border-radius: 8px;
					padding: 9px 11px;
					font-size: 13px;
					background: #fff;
					color: #0f172a;
					outline: none;
				}

				.report-input:focus {
					border-color: #6366f1;
					box-shadow: 0 0 0 3px rgba(99, 102, 241, .12);
				}

				@media print {
					@page {
						size: A4 portrait;
						margin: 0;
					}

					html,
					body {
						margin: 0 !important;
						padding: 0 !important;
						background: #fff !important;
					}

					body * {
						visibility: hidden;
					}

					.report-export-root,
					.report-export-root * {
						visibility: visible;
					}

					.report-export-root {
						position: absolute;
						left: 0;
						top: 0;
						width: 198mm;
					}

					.mdm-a4-page {
						margin: 0;
						box-shadow: none;
					}

					.no-print {
						display: none !important;
					}
				}
			`}</style>

			{/* PAGE CONTROLS */}

			<div className='no-print mx-auto mb-6 max-w-7xl space-y-5'>
				<div className='overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-blue-700 to-blue-800 p-5 text-white shadow-lg sm:p-7'>
					<div className='flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between'>
						<div>
							<div className='mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15'>
								<FileText size={24} />
							</div>

							<h1 className='text-2xl font-bold sm:text-3xl'>
								MDM Report Generator
							</h1>

							<p className='mt-2 max-w-xl text-sm leading-6 text-indigo-100'>
								Generate a two-page school report with student information,
								attendance and food grain stock details.
							</p>
						</div>

						<div className='flex flex-wrap gap-2'>
							<button
								type='button'
								onClick={() =>
									setLanguage(previous => (previous === 'en' ? 'gu' : 'en'))
								}
								className='rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/20'
							>
								{language === 'en' ? 'ગુજરાતી' : 'English'}
							</button>

							<button
								type='button'
								onClick={loadReport}
								disabled={loadingLocal}
								className='inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50'
							>
								<RefreshCw
									size={16}
									className={loadingLocal ? 'animate-spin' : ''}
								/>
								{t.refresh}
							</button>
						</div>
					</div>
				</div>

				<div className='flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between'>
					<div className='w-full sm:max-w-xs'>
						<label className='mb-2 block text-sm font-semibold text-slate-700'>
							<CalendarDays size={15} className='mr-2 inline' />
							{t.month}
						</label>

						<input
							type='month'
							value={month}
							onChange={event => setMonth(event.target.value)}
							className='report-input'
						/>
					</div>

					<div className='flex flex-wrap gap-2'>
						<button
							type='button'
							onClick={downloadPdf}
							disabled={loadingLocal || !hasReportData}
							className='inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50'
						>
							<FileText size={17} />
							{t.downloadPdf}
						</button>

						<button
							type='button'
							onClick={downloadExcel}
							disabled={loadingLocal}
							className='inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50'
						>
							<FileSpreadsheet size={17} />
							{t.downloadExcel}
						</button>

						<button
							type='button'
							onClick={printReport}
							className='inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-900'
						>
							<Printer size={17} />
							{t.print}
						</button>
					</div>
				</div>

				{loadingLocal && (
					<div className='flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-700'>
						<Loader2 size={18} className='animate-spin' />
						{t.loading}
					</div>
				)}

				{loadError && (
					<div className='rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800'>
						<div className='font-semibold'>{t.fetchError}</div>
						<p className='mt-1 text-xs'>
							Check the browser console and Redux/network errors for the failed
							request.
						</p>
					</div>
				)}
			</div>

			{/* TWO-PAGE REPORT */}

			<div ref={reportRef} className='report-export-root'>
				{/* PAGE 1 */}

				<div id='mdm-report-page-1' className='mdm-a4-page'>
					<header className='report-heading'>
						<h1>{t.title}</h1>
						<p>{t.subtitle}</p>
						<p>
							<strong>{t.month}: </strong>
							{formatMonth(month)}
						</p>
					</header>

					<ReportSection title={t.schoolDetails}>
						<div className='report-school-grid'>
							<div>
								<strong>{t.school}:</strong>
								{displayedSchoolName}
							</div>
							<div>
								<strong>{t.kendraNo}:</strong>
								{getSchoolValue(school, [
									'Kendra No.',
									'kendraNo',
									'kendra_no'
								])}
							</div>

							<div>
								<strong>{t.udise}:</strong>
								{getSchoolValue(school, ['udise', 'udiseCode', 'udise_code'])}
							</div>

							<div>
								<strong>{t.address}:</strong>
								{getSchoolValue(school, ['address', 'schoolAddress'])}
							</div>

							<div>
								<strong>{t.district}:</strong>
								{getSchoolValue(school, ['district'])}
							</div>

							<div>
								<strong>{t.state}:</strong>
								{getSchoolValue(school, ['state'])}
							</div>

							<div>
								<strong>{t.phone}:</strong>
								{getSchoolValue(school, ['phone', 'mobile', 'contact'])}
							</div>
						</div>
					</ReportSection>

					{/* 2.1 ENROLMENT */}

					<ReportSection title={t.section21}>
						<StudentCategoryTable summary={enrolment} t={t} />
						<div className='report-note'>
							{t.grandTotal}: {formatNumber(enrolment.total.grandTotal)}
						</div>
					</ReportSection>

					{/* 2.2 ATTENDANCE */}

					<ReportSection title={t.section22}>
						<StudentCategoryTable summary={attendance} t={t} />
						<div className='report-note'>
							{t.grandTotal}: {formatNumber(attendance.total.grandTotal)}
						</div>
					</ReportSection>

					{/* 2.3 BENEFICIARIES */}

					<ReportSection title={t.section23}>
						<StudentCategoryTable summary={beneficiaries} t={t} />
						<div className='report-note'>
							{t.grandTotal}: {formatNumber(beneficiaries.total.grandTotal)}
						</div>
					</ReportSection>

					<div className='report-page-footer'>
						<span>{displayedSchoolName}</span>
						<span>
							{t.page} 1 {t.of} 2
						</span>
					</div>
				</div>

				{/* PAGE 2 */}

				<div id='mdm-report-page-2' className='mdm-a4-page'>
					<header className='report-heading'>
						<h1>{t.page2}</h1>
						<p>{displayedSchoolName}</p>
						<p>{formatMonth(month)}</p>
					</header>

					{/* 6.1 BALVATIKA: ZERO STOCK */}

					<ReportSection title={t.section61}>
						<StockTable
							items={stockBalvatika}
							rates={foodRates}
							rateGroup='balvatika_1_5'
							t={t}
						/>

						<div className='report-note'>{t.balvatikaNote}</div>
					</ReportSection>

					{/* 6.2 CLASS 1–5: COMBINED BALVATIKA + CLASS 1–5 BACKEND STOCK */}

					<ReportSection title={t.section62}>
						<StockTable
							items={stockClass15}
							rates={foodRates}
							rateGroup='balvatika_1_5'
							t={t}
						/>

						<div className='report-note'>{t.combinedNote}</div>
					</ReportSection>

					{/* 6.3 CLASS 6–8 */}

					<ReportSection title={t.section63}>
						<StockTable
							items={stockClass68}
							rates={foodRates}
							rateGroup='6_8'
							t={t}
						/>
					</ReportSection>

					{/* 6.4 TOTAL OF BALVATIKA + CLASS 1–5 + CLASS 6–8 */}

					<ReportSection title={t.section64}>
						<StockTable
							items={stockGrandTotal}
							rates={foodRates}
							rateGroup={null}
							t={t}
						/>

						<div className='report-note'>{t.totalStockNote}</div>

						{/* Additional manually entered material stock */}
						<div className='mt-2'>
							<p className='mb-1 text-[8px] font-bold'>{t.otherStock}</p>

							<ReportTable
								headers={[t.otherStock, t.quantity, t.unit, t.remarks]}
								rows={[
									[
										manual.otherStock || '—',
										manual.otherQuantity || '—',
										manual.otherUnit,
										manual.otherRemarks || '—'
									]
								]}
								emptyText={t.noData}
							/>
						</div>
					</ReportSection>

					{/* 6.5 TITHI BHOJAN */}

					<ReportSection title={t.section65}>
						<ReportTable
							headers={[t.date, t.details, t.organizer, t.students, t.remarks]}
							rows={[
								[
									manual.tithiDate || '—',
									manual.tithiDetails || '—',
									manual.tithiOrganizer || '—',
									manual.tithiStudents || '—',
									manual.tithiRemarks || '—'
								]
							]}
							emptyText={t.noData}
						/>
					</ReportSection>

					<div className='report-signatures'>
						<div>
							{manual.preparedBy || t.preparedBy}
							<br />
							{t.signature}
						</div>

						<div>
							{manual.verifiedBy || t.verifiedBy}
							<br />
							{t.signature}
						</div>

						<div>
							{manual.headTeacher || t.headTeacher}
							<br />
							{t.signature}
						</div>
					</div>

					<div className='report-page-footer'>
						<span>{displayedSchoolName}</span>
						<span>
							{t.page} 2 {t.of} 2
						</span>
					</div>
				</div>
			</div>

			{/* MANUAL REPORT DETAILS */}

			<div className='no-print mx-auto mt-6 max-w-7xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6'>
				<div className='mb-5 flex items-center gap-3'>
					<div className='flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600'>
						<School size={21} />
					</div>

					<div>
						<h2 className='font-bold text-slate-900'>{t.additionalDetails}</h2>
						<p className='mt-1 text-xs text-slate-500'>{t.manualDescription}</p>
					</div>
				</div>

				<div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
					{/* OTHER STOCK */}

					<div>
						<label className='mb-1.5 block text-sm font-semibold text-slate-700'>
							{t.otherStockName}
						</label>

						<input
							className='report-input'
							value={manual.otherStock}
							onChange={event => updateManual('otherStock', event.target.value)}
							placeholder={t.enterItem}
						/>
					</div>

					<div>
						<label className='mb-1.5 block text-sm font-semibold text-slate-700'>
							{t.otherStockQuantity}
						</label>

						<input
							type='number'
							min='0'
							className='report-input'
							value={manual.otherQuantity}
							onChange={event =>
								updateManual('otherQuantity', event.target.value)
							}
							placeholder={t.enterQuantity}
						/>
					</div>

					<div>
						<label className='mb-1.5 block text-sm font-semibold text-slate-700'>
							{t.otherStockUnit}
						</label>

						<select
							className='report-input'
							value={manual.otherUnit}
							onChange={event => updateManual('otherUnit', event.target.value)}
						>
							<option value='kg'>{t.kg}</option>
							<option value='g'>{t.gram}</option>
							<option value='litre'>{t.litre}</option>
							<option value='piece'>{t.piece}</option>
						</select>
					</div>

					<div className='sm:col-span-2 lg:col-span-3'>
						<label className='mb-1.5 block text-sm font-semibold text-slate-700'>
							{t.otherStockRemarks}
						</label>

						<input
							className='report-input'
							value={manual.otherRemarks}
							onChange={event =>
								updateManual('otherRemarks', event.target.value)
							}
							placeholder={t.enterRemarks}
						/>
					</div>

					{/* TITHI BHOJAN */}

					<div>
						<label className='mb-1.5 block text-sm font-semibold text-slate-700'>
							{t.tithiDate}
						</label>

						<input
							type='date'
							className='report-input'
							value={manual.tithiDate}
							onChange={event => updateManual('tithiDate', event.target.value)}
						/>
					</div>

					<div>
						<label className='mb-1.5 block text-sm font-semibold text-slate-700'>
							{t.tithiDetails}
						</label>

						<input
							className='report-input'
							value={manual.tithiDetails}
							onChange={event =>
								updateManual('tithiDetails', event.target.value)
							}
							placeholder={t.enterDetails}
						/>
					</div>

					<div>
						<label className='mb-1.5 block text-sm font-semibold text-slate-700'>
							{t.organizerName}
						</label>

						<input
							className='report-input'
							value={manual.tithiOrganizer}
							onChange={event =>
								updateManual('tithiOrganizer', event.target.value)
							}
							placeholder={t.enterName}
						/>
					</div>

					<div>
						<label className='mb-1.5 block text-sm font-semibold text-slate-700'>
							{t.studentCount}
						</label>

						<input
							type='number'
							min='0'
							className='report-input'
							value={manual.tithiStudents}
							onChange={event =>
								updateManual('tithiStudents', event.target.value)
							}
							placeholder={t.enterQuantity}
						/>
					</div>

					<div className='sm:col-span-2'>
						<label className='mb-1.5 block text-sm font-semibold text-slate-700'>
							{t.tithiRemarks}
						</label>

						<input
							className='report-input'
							value={manual.tithiRemarks}
							onChange={event =>
								updateManual('tithiRemarks', event.target.value)
							}
							placeholder={t.enterRemarks}
						/>
					</div>

					{/* SIGNATURES */}

					<div>
						<label className='mb-1.5 block text-sm font-semibold text-slate-700'>
							{t.preparedBy}
						</label>

						<input
							className='report-input'
							value={manual.preparedBy}
							onChange={event => updateManual('preparedBy', event.target.value)}
							placeholder={t.enterName}
						/>
					</div>

					<div>
						<label className='mb-1.5 block text-sm font-semibold text-slate-700'>
							{t.verifiedBy}
						</label>

						<input
							className='report-input'
							value={manual.verifiedBy}
							onChange={event => updateManual('verifiedBy', event.target.value)}
							placeholder={t.enterName}
						/>
					</div>

					<div>
						<label className='mb-1.5 block text-sm font-semibold text-slate-700'>
							{t.headTeacher}
						</label>

						<input
							className='report-input'
							value={manual.headTeacher}
							onChange={event =>
								updateManual('headTeacher', event.target.value)
							}
							placeholder={t.enterName}
						/>
					</div>
				</div>
			</div>
		</section>
	)
}
