const mongoose = require('mongoose')

// ==========================================
// CATEGORY SCHEMA
// Used for total, present and beneficiary
// ==========================================

const CategorySchema = new mongoose.Schema(
	{
		sc_boy: { type: Number, default: 0, min: 0 },
		sc_girl: { type: Number, default: 0, min: 0 },

		st_boy: { type: Number, default: 0, min: 0 },
		st_girl: { type: Number, default: 0, min: 0 },

		obc_boy: { type: Number, default: 0, min: 0 },
		obc_girl: { type: Number, default: 0, min: 0 },

		other_boy: { type: Number, default: 0, min: 0 },
		other_girl: { type: Number, default: 0, min: 0 },

		total_boy: { type: Number, default: 0, min: 0 },
		total_girl: { type: Number, default: 0, min: 0 },
		total: { type: Number, default: 0, min: 0 }
	},
	{ _id: false }
)

// ==========================================
// AUTOMATIC CATEGORY TOTAL CALCULATION
// ==========================================

const calculateCategoryTotals = category => {
	if (!category) return

	const boyFields = ['sc_boy', 'st_boy', 'obc_boy', 'other_boy']

	const girlFields = ['sc_girl', 'st_girl', 'obc_girl', 'other_girl']

	category.total_boy = boyFields.reduce(
		(sum, field) => sum + Number(category[field] || 0),
		0
	)

	category.total_girl = girlFields.reduce(
		(sum, field) => sum + Number(category[field] || 0),
		0
	)

	category.total = category.total_boy + category.total_girl
}

// ==========================================
// FOOD ITEM SCHEMA
// beneficiaries = students who received food
// ==========================================

const ItemSchema = new mongoose.Schema(
	{
		entry_group: {
			type: String,
			enum: ['balvatika', 'class1_5', 'class6_8'],
			required: true
		},

		stock_group: {
			type: String,
			enum: ['balvatika_1_5', '6_8'],
			required: true
		},

		item: {
			type: String,
			enum: ['wheat', 'rice', 'dal', 'oil', 'chana'],
			required: true
		},

		// Number of beneficiary students for this item
		beneficiaries: {
			type: Number,
			required: true,
			min: 0
		},

		// Food quantity required per beneficiary, in grams
		gram_per_student: {
			type: Number,
			required: true,
			min: 0
		},

		// beneficiaries * gram_per_student
		total_gram: {
			type: Number,
			required: true,
			min: 0
		}
	},
	{ _id: true }
)

// ==========================================
// DAILY ENTRY SCHEMA
// ==========================================

const DailyEntrySchema = new mongoose.Schema(
	{
		school: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'School',
			required: true
		},

		date: {
			type: Date,
			required: true
		},

		// BALVATIKA
		balvatika_total: {
			type: CategorySchema,
			default: () => ({})
		},
		balvatika_present: {
			type: CategorySchema,
			default: () => ({})
		},
		balvatika_beneficiary: {
			type: CategorySchema,
			default: () => ({})
		},

		// CLASS 1 TO 5
		class1_5_total: {
			type: CategorySchema,
			default: () => ({})
		},
		class1_5_present: {
			type: CategorySchema,
			default: () => ({})
		},
		class1_5_beneficiary: {
			type: CategorySchema,
			default: () => ({})
		},

		// CLASS 6 TO 8
		class6_8_total: {
			type: CategorySchema,
			default: () => ({})
		},
		class6_8_present: {
			type: CategorySchema,
			default: () => ({})
		},
		class6_8_beneficiary: {
			type: CategorySchema,
			default: () => ({})
		},

		// FOOD ITEMS
		items: {
			type: [ItemSchema],
			default: []
		}
	},
	{ timestamps: true }
)

// ==========================================
// AUTOMATIC TOTALS BEFORE VALIDATION
// ==========================================

DailyEntrySchema.pre('validate', function () {
	const fields = [
		'balvatika_total',
		'balvatika_present',
		'balvatika_beneficiary',

		'class1_5_total',
		'class1_5_present',
		'class1_5_beneficiary',

		'class6_8_total',
		'class6_8_present',
		'class6_8_beneficiary'
	]

	fields.forEach(field => {
		calculateCategoryTotals(this[field])
	})

	// Automatically calculate food quantity from beneficiaries
	this.items.forEach(item => {
		item.beneficiaries = Number(item.beneficiaries || 0)
		item.gram_per_student = Number(item.gram_per_student || 0)

		item.total_gram = item.beneficiaries * item.gram_per_student
	})
})

// ==========================================
// UNIQUE ENTRY PER SCHOOL + DATE
// ==========================================

DailyEntrySchema.index({ school: 1, date: 1 }, { unique: true })

module.exports = mongoose.model('DailyEntry', DailyEntrySchema)
