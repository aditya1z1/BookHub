import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'BookListing', required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  coverImage: { type: String, default: '' },
  sellerName: { type: String, default: '' },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0.01 },
  status: { type: String, enum: ['Processing', 'Shipped', 'Delivered', 'Cancelled'], default: 'Processing' },
}, { timestamps: true })

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending', index: true },
  paymentMethod: { type: String, enum: ['cash_on_delivery', 'card'], default: 'cash_on_delivery' },
  items: { type: [orderItemSchema], required: true, validate: items => items.length > 0 },
  total: { type: Number, required: true, min: 0.01 },
  shippingAddress: { type: String, trim: true, maxlength: 500, default: '' },
}, { timestamps: true })

export const Order = mongoose.model('Order', orderSchema)
