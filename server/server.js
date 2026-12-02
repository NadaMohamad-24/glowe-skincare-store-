
import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import dotenv from 'dotenv'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import Order from './models/Order.js'
import Product from './models/Product.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

// CORS
const allowedOrigins = (
  process.env.CLIENT_ORIGIN || 'http://localhost:5173'
).split(',').map(origin => origin.trim())

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true)
    }
    callback(new Error('Origin not allowed by CORS'))
  },
}))

app.use(express.json({ limit: '2mb' }))

// Admin authentication
function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || ''
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null

  if (!token) {
    return res.status(401).json({ message: 'Please log in as admin.' })
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    if (decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied.' })
    }

    req.admin = decoded
    next()
  } catch {
    return res.status(401).json({ message: 'Session expired. Please log in again.' })
  }
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, message: 'GLOWÉ API is running' })
})

// Admin login
app.post('/api/admin/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase()
    const password = String(req.body.password || '')

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' })
    }

    const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase()
    const passwordHash = process.env.ADMIN_PASSWORD_HASH

    if (!adminEmail || !passwordHash || !process.env.JWT_SECRET) {
      return res.status(500).json({ message: 'Admin authentication is not configured.' })
    }

    const emailMatches = email === adminEmail
    const passwordMatches = await bcrypt.compare(password, passwordHash)

    if (!emailMatches || !passwordMatches) {
      return res.status(401).json({ message: 'Incorrect email or password.' })
    }

    const token = jwt.sign(
      { role: 'admin', email: adminEmail },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    )

    res.json({
      message: 'Login successful.',
      token,
      admin: { email: adminEmail },
    })
  } catch (error) {
    console.error('Admin login error:', error)
    res.status(500).json({ message: 'Could not log in.' })
  }
})

// Products
app.get('/api/products', async (req, res) => {
  try {
    // The full catalogue is only available to authenticated admins.
    if (req.query.admin === 'true') {
      const authHeader = req.headers.authorization || ''
      const token = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : null

      if (!token) {
        return res.status(401).json({ message: 'Admin login required.' })
      }

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        if (decoded.role !== 'admin') {
          return res.status(403).json({ message: 'Access denied.' })
        }
      } catch {
        return res.status(401).json({ message: 'Session expired. Please log in again.' })
      }
    }

    const filter = req.query.admin === 'true' ? {} : { active: true }
    const products = await Product.find(filter).sort({ createdAt: -1 }).lean()

    res.json(products)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not load products.' })
  }
})

app.post('/api/products', requireAdmin, async (req, res) => {
  try {
    const { name, description, details, price, image, size, category, active } = req.body

    if (!String(name || '').trim() || !Number.isFinite(Number(price)) || Number(price) < 0) {
      return res.status(400).json({ message: 'Product name and a valid price are required.' })
    }

    const product = await Product.create({
      name: String(name).trim(),
      description: String(description || '').trim(),
      details: String(details || '').trim(),
      price: Number(price),
      image: String(image || '').trim(),
      size: String(size || '').trim(),
      category: String(category || 'Skincare').trim(),
      active: active !== false,
    })

    res.status(201).json(product)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not create product.' })
  }
})

app.patch('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product ID.' })
    }

    const allowed = ['name', 'description', 'details', 'price', 'image', 'size', 'category', 'active']
    const update = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowed.includes(key))
    )

    if ('price' in update) {
      update.price = Number(update.price)
      if (!Number.isFinite(update.price) || update.price < 0) {
        return res.status(400).json({ message: 'Invalid price.' })
      }
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true, runValidators: true }
    )

    if (!product) return res.status(404).json({ message: 'Product not found.' })

    res.json(product)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not update product.' })
  }
})

app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product ID.' })
    }

    const product = await Product.findByIdAndDelete(req.params.id)

    if (!product) return res.status(404).json({ message: 'Product not found.' })

    res.json({ message: 'Product deleted.' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not delete product.' })
  }
})

// Create order - public
app.post('/api/orders', async (req, res) => {
  try {
    const { customer, items, paymentMethod } = req.body

    const required = [
      'fullName', 'email', 'phone', 'address',
      'city', 'postalCode', 'country',
    ]

    if (!customer || required.some(field => !String(customer[field] || '').trim())) {
      return res.status(400).json({ message: 'Please complete all customer information.' })
    }

    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ message: 'Your bag is empty.' })
    }

    const cleanItems = items.map(item => ({
      productId: Number(item.productId),
      name: String(item.name || '').trim(),
      price: Number(item.price),
      quantity: Number(item.quantity),
      size: String(item.size || ''),
      image: String(item.image || ''),
    }))

    if (cleanItems.some(item =>
      !item.name ||
      !Number.isFinite(item.price) ||
      item.price < 0 ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1
    )) {
      return res.status(400).json({ message: 'One or more products are invalid.' })
    }

    const total = cleanItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    )

    const order = await Order.create({
      orderNumber: `GLO-${Date.now().toString().slice(-8)}`,
      customer: Object.fromEntries(
        required.map(field => [field, String(customer[field]).trim()])
      ),
      items: cleanItems,
      total: Number(total.toFixed(2)),
      paymentMethod: ['card-demo', 'cash-demo'].includes(paymentMethod)
        ? paymentMethod
        : 'card-demo',
      paymentStatus: 'Demo - unpaid',
      status: 'New',
    })

    res.status(201).json({ message: 'Order saved', order })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Server error while saving your order.' })
  }
})

// Admin: get all orders
app.get('/api/orders', requireAdmin, async (_req, res) => {
  try {
    res.json(await Order.find().sort({ createdAt: -1 }).lean())
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not load orders.' })
  }
})

// Customer order tracking - public
app.post('/api/orders/track', async (req, res) => {
  try {
    const orderNumber = String(req.body.orderNumber || '').trim()
    const email = String(req.body.email || '').trim()

    if (!orderNumber || !email) {
      return res.status(400).json({ message: 'Please enter your order number and email.' })
    }

    const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

    const order = await Order.findOne({
      orderNumber,
      'customer.email': { $regex: `^${escapedEmail}$`, $options: 'i' },
    }).lean()

    if (!order) {
      return res.status(404).json({
        message: 'We could not find an order matching those details.',
      })
    }

    res.json({
      orderNumber: order.orderNumber,
      status: order.status,
      createdAt: order.createdAt,
      total: order.total,
      items: order.items.map(item => ({
        name: item.name,
        quantity: item.quantity,
        size: item.size,
      })),
      shippingCarrier: order.shippingCarrier || '',
      trackingNumber: order.trackingNumber || '',
      shippingNote: order.shippingNote || '',
      trackingHistory: order.trackingHistory || [],
    })
  } catch (error) {
    console.error('Track order error:', error)
    res.status(500).json({ message: 'Could not track your order.' })
  }
})

// Admin: update order status
app.patch('/api/orders/:id/status', requireAdmin, async (req, res) => {
  try {
    const allowed = ['New', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled']

    if (!allowed.includes(req.body.status)) {
      return res.status(400).json({ message: 'Invalid order status.' })
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID.' })
    }

    const order = await Order.findById(req.params.id)
    if (!order) return res.status(404).json({ message: 'Order not found.' })

    const previousStatus = order.status
    order.status = req.body.status

    if (previousStatus !== req.body.status) {
      order.trackingHistory.push({
        status: req.body.status,
        note: String(req.body.note || '').trim() || `Order status changed to ${req.body.status}`,
        at: new Date(),
      })
    }

    await order.save()
    res.json(order)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not update order status.' })
  }
})

// Admin: update shipping details
app.patch('/api/orders/:id/shipping', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID.' })
    }

    const { shippingCarrier, trackingNumber, shippingNote } = req.body

    const order = await Order.findById(req.params.id)
    if (!order) return res.status(404).json({ message: 'Order not found.' })

    order.shippingCarrier = String(shippingCarrier || '').trim()
    order.trackingNumber = String(trackingNumber || '').trim()
    order.shippingNote = String(shippingNote || '').trim()

    order.trackingHistory.push({
      status: order.status,
      note: order.shippingNote || (
        order.trackingNumber
          ? `Shipping details added${order.shippingCarrier ? ` · ${order.shippingCarrier}` : ''}`
          : 'Shipping information updated'
      ),
      at: new Date(),
    })

    await order.save()
    res.json(order)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not save shipping details.' })
  }
})

// Admin: update demo payment status
app.patch('/api/orders/:id/payment', requireAdmin, async (req, res) => {
  try {
    const allowed = ['Demo - unpaid', 'Pending', 'Paid', 'Failed', 'Refunded']

    if (!allowed.includes(req.body.paymentStatus)) {
      return res.status(400).json({ message: 'Invalid payment status.' })
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID.' })
    }

    const order = await Order.findById(req.params.id)
    if (!order) return res.status(404).json({ message: 'Order not found.' })

    order.paymentStatus = req.body.paymentStatus
    await order.save()

    res.json(order)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not update payment status.' })
  }
})

// Admin: delete order
app.delete('/api/orders/:id', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID.' })
    }

    const order = await Order.findByIdAndDelete(req.params.id)

    if (!order) return res.status(404).json({ message: 'Order not found.' })

    res.json({ message: 'Order deleted.' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not delete order.' })
  }
})

// Start server
async function start() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is missing. Add it to server/.env')
    process.exit(1)
  }

  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD_HASH || !process.env.JWT_SECRET) {
    console.error('Admin authentication variables are missing from server/.env')
    process.exit(1)
  }

  try {
    await mongoose.connect(process.env.MONGO_URI)
    console.log('Connected to MongoDB Atlas')

    app.listen(PORT, () => {
      console.log(`GLOWÉ API running on port ${PORT}`)
    })
  } catch (error) {
    console.error('MongoDB connection failed:', error.message)
    process.exit(1)
  }
}

start()
