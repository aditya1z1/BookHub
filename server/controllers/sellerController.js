import mongoose from 'mongoose'
import { BookListing } from '../models/BookListing.js'
import { Order } from '../models/Order.js'
import { allCategories, schoolClasses } from '../../src/data/categories.js'

const editableFields = ['title', 'author', 'isbn', 'category', 'className', 'subject', 'board', 'description', 'coverImage', 'originalPrice', 'sellingPrice', 'condition', 'language', 'quantity', 'publicationName', 'availability']
const stringFields = new Set(['title', 'author', 'isbn', 'category', 'className', 'subject', 'board', 'description', 'coverImage', 'condition', 'language', 'publicationName', 'availability'])
const limits = { title: 180, author: 120, isbn: 32, category: 100, className: 40, subject: 100, board: 60, description: 5000, coverImage: 1000, language: 50, publicationName: 160 }
const allowedStatuses = ['Processing', 'Shipped', 'Delivered']

function listingInput(body, partial = false) {
  const values = {}
  for (const field of editableFields) {
    if (!Object.hasOwn(body, field)) continue
    const value = body[field]
    if (stringFields.has(field)) {
      if (typeof value !== 'string') throw new Error(`${field} must be text.`)
      values[field] = value.trim()
      if (limits[field] && values[field].length > limits[field]) throw new Error(`${field} is too long.`)
    } else {
      const number = Number(value)
      if (!Number.isFinite(number)) throw new Error(`${field} must be a number.`)
      if (field === 'quantity' && (!Number.isInteger(number) || number < 0 || number > 10000)) throw new Error('Quantity must be a whole number from 0 to 10,000.')
      if (field !== 'quantity' && number <= 0) throw new Error(`${field} must be greater than zero.`)
      values[field] = number
    }
  }
  if (!partial) {
    const required = ['title', 'author', 'category', 'coverImage', 'originalPrice', 'sellingPrice', 'condition', 'language', 'quantity']
    if (required.some(field => values[field] === undefined || values[field] === '')) throw new Error('Complete all required book details.')
  }
  if (values.coverImage && !/^https?:\/\//i.test(values.coverImage)) throw new Error('Cover image must be a valid http or https URL.')
  if (values.category && !allCategories.includes(values.category)) throw new Error('Choose a category from the BookHub category list.')
  if (values.className && !schoolClasses.includes(values.className)) throw new Error('Choose a valid school class.')
  if (values.availability && !['active', 'unavailable'].includes(values.availability)) throw new Error('Availability must be active or unavailable.')
  return values
}

function asSellerListing(doc) {
  const listing = doc.toObject()
  return { ...listing, id: doc._id.toString(), class: listing.className, cover: listing.coverImage, price: listing.sellingPrice, old: listing.originalPrice }
}

export async function overview(req, res) {
  const sellerId = req.user._id
  const [totalBooksListed, activeListings, sales] = await Promise.all([
    BookListing.countDocuments({ seller: sellerId }),
    BookListing.countDocuments({ seller: sellerId, availability: 'active', quantity: { $gt: 0 } }),
    Order.aggregate([
      { $match: { $or: [{ paymentStatus: 'paid' }, { paymentMethod: 'cash_on_delivery' }] } },
      { $unwind: '$items' },
      { $match: { 'items.seller': sellerId } },
      { $group: {
        _id: null,
        booksSold: { $sum: { $cond: [{ $eq: ['$items.status', 'Delivered'] }, '$items.quantity', 0] } },
        totalSales: { $sum: { $cond: [{ $ne: ['$items.status', 'Cancelled'] }, { $multiply: ['$items.unitPrice', '$items.quantity'] }, 0] } },
        deliveredRevenue: { $sum: { $cond: [{ $eq: ['$items.status', 'Delivered'] }, { $multiply: ['$items.unitPrice', '$items.quantity'] }, 0] } },
      } },
    ]),
  ])
  const pendingOrderIds = await Order.distinct('_id', { $or: [{ paymentStatus: 'paid' }, { paymentMethod: 'cash_on_delivery' }], items: { $elemMatch: { seller: sellerId, status: 'Processing' } } })
  const sale = sales[0] || { booksSold: 0, totalSales: 0, deliveredRevenue: 0 }
  const configuredRate = Number(process.env.SELLER_COMMISSION_RATE || 0.1)
  const commissionRate = Number.isFinite(configuredRate) && configuredRate >= 0 && configuredRate <= 1 ? configuredRate : 0.1
  const commission = Number((sale.deliveredRevenue * commissionRate).toFixed(2))
  const earnings = Number((sale.deliveredRevenue - commission).toFixed(2))
  return res.json({
    totalBooksListed,
    totalBooksSold: sale.booksSold,
    totalEarnings: earnings,
    pendingOrders: pendingOrderIds.length,
    activeListings,
    totalSales: Number(sale.totalSales.toFixed(2)),
    revenue: Number(sale.deliveredRevenue.toFixed(2)),
    commission,
    availableBalance: earnings,
    commissionRate,
  })
}

export async function listOwnBooks(req, res) {
  const listings = await BookListing.find({ seller: req.user._id }).sort({ updatedAt: -1 })
  return res.json({ books: listings.map(asSellerListing) })
}

export async function createBook(req, res) {
  let values
  try { values = listingInput(req.body) } catch (error) { return res.status(400).json({ message: error.message }) }
  if (values.sellingPrice > values.originalPrice) return res.status(400).json({ message: 'Selling price cannot be higher than the original price.' })
  try {
    const book = await BookListing.create({ ...values, seller: req.user._id })
    return res.status(201).json({ book: { ...asSellerListing(book), sellerName: req.user.fullName }, message: 'Your book listing is live.' })
  } catch (error) {
    if (error.name === 'ValidationError') return res.status(400).json({ message: 'Check the category, condition, prices, and quantity.' })
    throw error
  }
}

export async function updateBook(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Book listing not found.' })
  let values
  try { values = listingInput(req.body, true) } catch (error) { return res.status(400).json({ message: error.message }) }
  const book = await BookListing.findOne({ _id: req.params.id, seller: req.user._id })
  if (!book) return res.status(404).json({ message: 'Book listing not found.' })
  Object.assign(book, values)
  if (book.sellingPrice > book.originalPrice) return res.status(400).json({ message: 'Selling price cannot be higher than the original price.' })
  try {
    await book.save()
    return res.json({ book: { ...asSellerListing(book), sellerName: req.user.fullName }, message: 'Book listing updated.' })
  } catch (error) {
    if (error.name === 'ValidationError') return res.status(400).json({ message: 'Check the category, condition, prices, and quantity.' })
    throw error
  }
}

export async function deleteBook(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Book listing not found.' })
  const deleted = await BookListing.findOneAndDelete({ _id: req.params.id, seller: req.user._id })
  if (!deleted) return res.status(404).json({ message: 'Book listing not found.' })
  return res.json({ message: 'Book listing deleted.' })
}

export async function sellerOrders(req, res) {
  const sellerId = req.user._id
  const orders = await Order.find({ $or: [{ paymentStatus: 'paid' }, { paymentMethod: 'cash_on_delivery' }], 'items.seller': sellerId }).populate('buyer', 'fullName email phoneNumber').sort({ createdAt: -1 })
  const visibleOrders = orders.map(order => {
    const record = order.toObject()
    record.items = record.items.filter(item => item.seller.toString() === sellerId.toString())
    record.total = Number(record.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2))
    return record
  })
  return res.json({ orders: visibleOrders })
}

export async function updateOrderItemStatus(req, res) {
  const { orderId, itemId } = req.params
  if (!mongoose.isValidObjectId(orderId) || !mongoose.isValidObjectId(itemId)) return res.status(404).json({ message: 'Order item not found.' })
  if (!allowedStatuses.includes(req.body.status)) return res.status(400).json({ message: 'Choose Processing, Shipped, or Delivered.' })
  const order = await Order.findOne({ _id: orderId, $or: [{ paymentStatus: 'paid' }, { paymentMethod: 'cash_on_delivery' }], items: { $elemMatch: { _id: itemId, seller: req.user._id } } })
  if (!order) return res.status(404).json({ message: 'Order item not found.' })
  const item = order.items.id(itemId)
  const allowedNext = { Processing: 'Shipped', Shipped: 'Delivered', Delivered: 'Delivered' }
  if (req.body.status !== item.status && req.body.status !== allowedNext[item.status]) return res.status(400).json({ message: 'Order items can move from Processing to Shipped, then Delivered.' })
  item.status = req.body.status
  await order.save()
  return res.json({ message: 'Order status updated.', status: item.status })
}

export async function getSellerProfile(req, res) {
  return res.json({ profile: { ...req.user.toPublicJSON(), address: req.user.address || '' } })
}

export async function updateSellerProfile(req, res) {
  const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : req.user.fullName
  const phoneNumber = typeof req.body.phoneNumber === 'string' ? req.body.phoneNumber.trim().replace(/[\s()-]/g, '') : req.user.phoneNumber
  const address = typeof req.body.address === 'string' ? req.body.address.trim() : req.user.address || ''
  if (fullName.length < 2 || fullName.length > 80) return res.status(400).json({ message: 'Enter a name between 2 and 80 characters.' })
  if (!/^\+?[1-9]\d{7,14}$/.test(phoneNumber)) return res.status(400).json({ message: 'Enter a valid phone number.' })
  if (address.length > 300) return res.status(400).json({ message: 'Address must be 300 characters or fewer.' })
  req.user.fullName = fullName
  req.user.phoneNumber = phoneNumber
  req.user.address = address
  await req.user.save()
  return res.json({ profile: { ...req.user.toPublicJSON(), address }, message: 'Seller profile updated.' })
}

export async function publicBooks(_req, res) {
  const listings = await BookListing.find({ availability: 'active', quantity: { $gt: 0 } }).populate('seller', 'fullName').sort({ createdAt: -1 })
  return res.json({ books: listings.map(book => ({
    id: book._id.toString(), title: book.title, author: book.author, isbn: book.isbn, category: book.category,
    class: book.className, subject: book.subject, board: book.board, description: book.description,
    cover: book.coverImage, originalPrice: book.originalPrice, old: book.originalPrice,
    sellingPrice: book.sellingPrice, price: book.sellingPrice,
    discountPercentage: book.originalPrice > book.sellingPrice ? Math.round((1 - book.sellingPrice / book.originalPrice) * 100) : 0,
    condition: book.condition, language: book.language, quantity: book.quantity,
    publicationName: book.publicationName, availability: book.availability,
    sellerName: book.seller?.fullName || 'BookHub seller', rating: book.ratingAverage, reviewCount: book.reviewCount, color: '#e8e2f3',
  })) })
}

