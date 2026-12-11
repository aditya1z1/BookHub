import mongoose from 'mongoose'

const cartItemSchema = new mongoose.Schema({
  bookId: { type: String, required: true },
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'BookListing', default: null },
  title: { type: String, required: true, maxlength: 180 },
  author: { type: String, default: '', maxlength: 120 },
  coverImage: { type: String, default: '' },
  category: { type: String, default: '', maxlength: 100 },
  condition: { type: String, default: '', maxlength: 40 },
  sellerName: { type: String, default: '', maxlength: 80 },
  originalPrice: { type: Number, required: true, min: 0 },
  sellingPrice: { type: Number, required: true, min: 0 },
  quantity: { type: Number, default: 1, min: 1, max: 99, validate: Number.isInteger },
}, { timestamps: true })

const cartSchema = new mongoose.Schema({
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  items: { type: [cartItemSchema], default: [] },
}, { timestamps: true })

export const BuyerCart = mongoose.model('BuyerCart', cartSchema)
