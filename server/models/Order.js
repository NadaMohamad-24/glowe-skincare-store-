import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema({
  productId: { type: Number, required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1 },
  size: { type: String, default: '' },
  image: { type: String, default: '' },
}, { _id: false })

const trackingEventSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['New', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'],
    required: true,
  },
  note: { type: String, default: '' },
  at: { type: Date, default: Date.now },
}, { _id: false })

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  customer: {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
  },
  items: { type: [orderItemSchema], required: true },
  total: { type: Number, required: true, min: 0 },
  paymentMethod: { type: String, enum: ['card-demo', 'cash-demo'], default: 'card-demo' },
  paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Failed', 'Refunded', 'Demo - unpaid'], default: 'Demo - unpaid' },
  status: {
    type: String,
    enum: ['New', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'],
    default: 'New',
  },
  trackingNumber: { type: String, default: '' },
  shippingCarrier: { type: String, default: '' },
  shippingNote: { type: String, default: '' },
  trackingHistory: {
    type: [trackingEventSchema],
    default: function () {
      return [{ status: this.status || 'New', note: 'Order created', at: this.createdAt || new Date() }]
    },
  },
}, { timestamps: true })

export default mongoose.model('Order', orderSchema)
