
import { useEffect, useMemo, useState } from 'react'
import './Admin.css'

const API = import.meta.env.VITE_API_URL || 'https://glowe-backend.onrender.com/api'
const emptyProduct = {
  name: '', description: '', details: '', price: '',
  image: '', size: '', category: 'Serum', active: true,
}

const money = (n) => `$${Number(n || 0).toFixed(2)}`
const dateText = (d) => d ? new Date(d).toLocaleString() : '—'

const statuses = ['New', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled']
const paymentStatuses = ['Demo - unpaid', 'Pending', 'Paid', 'Failed', 'Refunded']

export default function Admin() {
  const [authenticated, setAuthenticated] = useState(
    () => Boolean(sessionStorage.getItem('glowe_admin_token'))
  )
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  const [tab, setTab] = useState('overview')
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyProduct)
  const [saving, setSaving] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [statusNote, setStatusNote] = useState('')
  const [shipping, setShipping] = useState({
    shippingCarrier: '',
    trackingNumber: '',
    shippingNote: '',
  })

  // API helper: automatically attaches the admin JWT.
  async function api(path, options = {}) {
    const token = sessionStorage.getItem('glowe_admin_token')

    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })

    const data = await response.json().catch(() => ({}))

    if (response.status === 401 || response.status === 403) {
      sessionStorage.removeItem('glowe_admin_token')
      setAuthenticated(false)
      throw new Error('Your session expired. Please log in again.')
    }

    if (!response.ok) {
      throw new Error(data.message || 'Request failed.')
    }

    return data
  }

  // Admin login
  async function handleLogin(e) {
    e.preventDefault()
    setLoginLoading(true)
    setError('')

    try {
      const response = await fetch(`${API}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.message || 'Login failed.')
      }

      sessionStorage.setItem('glowe_admin_token', data.token)
      setLoginPassword('')
      setAuthenticated(true)
      setNotice('Welcome to GLOWÉ Admin Studio.')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoginLoading(false)
    }
  }

  function logout() {
    sessionStorage.removeItem('glowe_admin_token')
    setAuthenticated(false)
    setOrders([])
    setProducts([])
    setSelectedOrder(null)
    setError('')
    setNotice('')
    setLoginEmail('')
    setLoginPassword('')
  }

  async function load() {
    setLoading(true)
    setError('')

    try {
      const [o, p] = await Promise.all([
        api('/orders'),
        api('/products?admin=true'),
      ])

      setOrders(o)
      setProducts(p)

      if (selectedOrder) {
        setSelectedOrder(o.find(x => x._id === selectedOrder._id) || null)
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (authenticated) load()
  }, [authenticated])

  const revenue = useMemo(
    () => orders
      .filter(o => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + Number(o.total || 0), 0),
    [orders]
  )

  const pending = orders.filter(
    o => ['New', 'Processing', 'Packed'].includes(o.status)
  ).length

  const orderList = orders.filter(o =>
    `${o.orderNumber} ${o.customer?.fullName} ${o.customer?.email} ${o.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const productList = products.filter(p =>
    `${p.name} ${p.category} ${p.description}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  function openOrder(o) {
    setSelectedOrder(o)
    setStatusNote('')
    setShipping({
      shippingCarrier: o.shippingCarrier || '',
      trackingNumber: o.trackingNumber || '',
      shippingNote: o.shippingNote || '',
    })
  }

  function newProduct() {
    setEditing(null)
    setForm(emptyProduct)
    setModal(true)
  }

  function editProduct(p) {
    setEditing(p._id)
    setForm({
      name: p.name || '',
      description: p.description || '',
      details: p.details || '',
      price: String(p.price ?? ''),
      image: p.image || '',
      size: p.size || '',
      category: p.category || 'Serum',
      active: p.active !== false,
    })
    setModal(true)
  }

  async function saveProduct(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    try {
      const options = {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
        }),
      }

      await api(
        editing ? `/products/${editing}` : '/products',
        options
      )

      setModal(false)
      setNotice(editing ? 'Product updated.' : 'Product added.')
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function removeProduct(p) {
    if (!confirm(`Delete ${p.name}?`)) return

    try {
      await api(`/products/${p._id}`, { method: 'DELETE' })
      setNotice('Product deleted.')
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  async function toggleProduct(p) {
    try {
      await api(`/products/${p._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !p.active }),
      })
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  async function setOrderStatus(id, status, note = '') {
    try {
      await api(`/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note }),
      })

      setNotice('Order progress updated and saved.')
      await load()

      const refreshed = await api('/orders')
      setOrders(refreshed)
      setSelectedOrder(refreshed.find(o => o._id === id) || null)
      setStatusNote('')
    } catch (e) {
      setError(e.message)
    }
  }

  async function saveShipping(e) {
    e.preventDefault()
    if (!selectedOrder) return

    try {
      const updated = await api(
        `/orders/${selectedOrder._id}/shipping`,
        {
          method: 'PATCH',
          body: JSON.stringify(shipping),
        }
      )

      setSelectedOrder(updated)
      setNotice('Shipping details saved.')
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  async function setPayment(id, paymentStatus) {
    try {
      const updated = await api(`/orders/${id}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({ paymentStatus }),
      })

      setSelectedOrder(updated)
      setNotice('Payment status updated.')
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  async function removeOrder(o) {
    if (!confirm(`Delete order ${o.orderNumber}?`)) return

    try {
      await api(`/orders/${o._id}`, { method: 'DELETE' })

      if (selectedOrder?._id === o._id) {
        setSelectedOrder(null)
      }

      setNotice('Order deleted.')
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  // Login screen
  if (!authenticated) {
    return (
      <div className="admin-login-page">
        <form className="admin-login-card" onSubmit={handleLogin}>
          <a className="admin-login-brand" href="/">
            GLOWÉ
          </a>

          <span className="admin-overline">PRIVATE WORKSPACE</span>
          <h1>Welcome back.</h1>
          <p className="admin-login-description">
            Sign in to manage your store.
          </p>

          {error && (
            <div className="admin-alert error">{error}</div>
          )}

          <label>
            Email address
            <input
              type="email"
              value={loginEmail}
              onChange={e => setLoginEmail(e.target.value)}
              placeholder="admin@glowe.com"
              autoComplete="username"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={loginPassword}
              onChange={e => setLoginPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </label>

          <button
            className="admin-primary admin-login-button"
            disabled={loginLoading}
          >
            {loginLoading ? 'Signing in…' : 'Sign in'}
          </button>

          <a className="admin-login-back" href="/">
            ← Back to storefront
          </a>

          <span className="admin-login-footer">
            GLOWÉ · ADMIN STUDIO
          </span>
        </form>
      </div>
    )
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/">
          GLOWÉ <span>ADMIN STUDIO</span>
        </a>

        <p className="admin-nav-label">WORKSPACE</p>

        {[
          ['overview', 'Overview', '◫'],
          ['orders', 'Orders', '▤'],
          ['products', 'Products', '◇'],
        ].map(([key, label, icon]) => (
          <button
            key={key}
            className={`admin-nav-item ${tab === key ? 'active' : ''}`}
            onClick={() => {
              setTab(key)
              setSearch('')
            }}
          >
            <span>{icon}</span>
            {label}
            {key === 'orders' && <small>{orders.length}</small>}
          </button>
        ))}

        <div className="admin-sidebar-bottom">
          <i /> Store API · protected
          <a href="/">← View storefront</a>
          <button className="admin-logout" onClick={logout}>
            Log out ↗
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-overline">GLOWÉ / MANAGEMENT</span>
            <h1>
              {tab === 'overview'
                ? 'Overview'
                : tab === 'orders'
                  ? 'Orders'
                  : 'Products'}
            </h1>
          </div>

          <div className="admin-top-actions">
            <button className="admin-refresh" onClick={load}>
              ↻ Refresh
            </button>

            {tab === 'products' && (
              <button className="admin-primary" onClick={newProduct}>
                ＋ Add product
              </button>
            )}
          </div>
        </header>

        {error && (
          <div className="admin-alert error">
            {error}
            <button onClick={() => setError('')}>×</button>
          </div>
        )}

        {notice && (
          <div className="admin-alert success">
            {notice}
            <button onClick={() => setNotice('')}>×</button>
          </div>
        )}

        {loading ? (
          <div className="admin-loading">Loading store data…</div>
        ) : (
          <>
            {tab === 'overview' && (
              <>
                <section className="admin-stat-grid">
                  <Stat
                    label="Total orders"
                    value={orders.length}
                    note="All recorded orders"
                  />
                  <Stat
                    label="Pending orders"
                    value={pending}
                    note="New, processing or packed"
                  />
                  <Stat
                    label="Products"
                    value={products.length}
                    note={`${products.filter(p => p.active).length} visible in store`}
                  />
                  <Stat
                    label="Order value"
                    value={money(revenue)}
                    note="Excludes cancelled orders"
                  />
                </section>

                <section className="admin-panel">
                  <PanelHeading
                    eyebrow="LATEST ACTIVITY"
                    title="Recent orders"
                    action="View all →"
                    onAction={() => setTab('orders')}
                  />
                  <OrderTable
                    orders={orders.slice(0, 5)}
                    onOpen={openOrder}
                    onDelete={removeOrder}
                  />
                </section>

                <section className="admin-panel">
                  <PanelHeading
                    eyebrow="YOUR CATALOGUE"
                    title="Recent products"
                    action="Manage products →"
                    onAction={() => setTab('products')}
                  />
                  <div className="admin-mini-products">
                    {products.slice(0, 4).map(p => (
                      <div className="admin-mini-product" key={p._id}>
                        {p.image
                          ? <img src={p.image} alt="" />
                          : <b className="admin-placeholder">G</b>}
                        <div>
                          <strong>{p.name}</strong>
                          <span>{p.category} · {money(p.price)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {tab === 'orders' && (
              <section className="admin-panel">
                <PanelHeading
                  eyebrow="CUSTOMER PURCHASES"
                  title={`All orders (${orderList.length})`}
                />
                <input
                  className="admin-search"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search order, customer, email…"
                />
                <OrderTable
                  orders={orderList}
                  onOpen={openOrder}
                  onDelete={removeOrder}
                />
              </section>
            )}

            {tab === 'products' && (
              <section className="admin-panel">
                <PanelHeading
                  eyebrow="STORE CATALOGUE"
                  title={`Products (${productList.length})`}
                />

                <input
                  className="admin-search"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search products…"
                />

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>PRODUCT</th>
                        <th>CATEGORY</th>
                        <th>PRICE</th>
                        <th>VISIBILITY</th>
                        <th>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productList.map(p => (
                        <tr key={p._id}>
                          <td>
                            <div className="admin-product-cell">
                              {p.image
                                ? <img src={p.image} alt="" />
                                : <b className="admin-placeholder">G</b>}
                              <div>
                                <strong>{p.name}</strong>
                                <span>{p.size || p.description}</span>
                              </div>
                            </div>
                          </td>
                          <td>{p.category}</td>
                          <td><b>{money(p.price)}</b></td>
                          <td>
                            <button
                              className={`admin-visibility ${p.active ? 'on' : ''}`}
                              onClick={() => toggleProduct(p)}
                            >
                              {p.active ? 'Visible' : 'Hidden'}
                            </button>
                          </td>
                          <td>
                            <button
                              className="admin-action"
                              onClick={() => editProduct(p)}
                            >
                              Edit
                            </button>{' '}
                            <button
                              className="admin-action danger"
                              onClick={() => removeProduct(p)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}

                      {!productList.length && (
                        <tr>
                          <td colSpan="5" className="admin-empty">
                            No products yet. Add your first product.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {selectedOrder && (
        <div
          className="admin-modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setSelectedOrder(null)
          }}
        >
          <section className="admin-order-modal">
            <div className="admin-modal-head">
              <div>
                <span className="admin-overline">ORDER MANAGEMENT</span>
                <h2>{selectedOrder.orderNumber}</h2>
                <p className="admin-muted">
                  Placed {dateText(selectedOrder.createdAt)}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)}>
                ×
              </button>
            </div>

            <div className="admin-order-grid">
              <div className="admin-order-card">
                <span className="admin-overline">CUSTOMER</span>
                <h3>{selectedOrder.customer?.fullName}</h3>
                <p>{selectedOrder.customer?.email}</p>
                <p>{selectedOrder.customer?.phone}</p>
                <p>
                  {selectedOrder.customer?.address},{' '}
                  {selectedOrder.customer?.city},{' '}
                  {selectedOrder.customer?.postalCode},{' '}
                  {selectedOrder.customer?.country}
                </p>
              </div>

              <div className="admin-order-card">
                <span className="admin-overline">PAYMENT</span>
                <h3>{money(selectedOrder.total)}</h3>
                <p>Method: {selectedOrder.paymentMethod || '—'}</p>
                <label className="admin-inline-label">
                  Payment status
                  <select
                    value={selectedOrder.paymentStatus || 'Demo - unpaid'}
                    onChange={e => setPayment(selectedOrder._id, e.target.value)}
                  >
                    {paymentStatuses.map(s => <option key={s}>{s}</option>)}
                  </select>
                </label>
              </div>
            </div>

            <div className="admin-order-card admin-items-card">
              <span className="admin-overline">ITEMS ORDERED</span>
              {selectedOrder.items?.map((item, i) => (
                <div
                  className="admin-order-item"
                  key={`${item.productId}-${i}`}
                >
                  {item.image
                    ? <img src={item.image} alt="" />
                    : <b className="admin-placeholder">G</b>}
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.size || 'Standard'} · Qty {item.quantity}</span>
                  </div>
                  <b>{money(item.price * item.quantity)}</b>
                </div>
              ))}
              <div className="admin-order-total">
                <span>Total</span>
                <strong>{money(selectedOrder.total)}</strong>
              </div>
            </div>

            <div className="admin-order-card">
              <span className="admin-overline">ORDER PROGRESS</span>

              <div className="admin-progress">
                {statuses.filter(s => s !== 'Cancelled').map((s, i) => (
                  <div
                    key={s}
                    className={`admin-progress-step ${
                      statuses.indexOf(selectedOrder.status) >= i &&
                      selectedOrder.status !== 'Cancelled'
                        ? 'done'
                        : ''
                    }`}
                  >
                    <i>
                      {statuses.indexOf(selectedOrder.status) >= i &&
                      selectedOrder.status !== 'Cancelled'
                        ? '✓'
                        : i + 1}
                    </i>
                    <span>{s}</span>
                  </div>
                ))}
              </div>

              <div className="admin-status-editor">
                <label>
                  Update order status
                  <select
                    value={selectedOrder.status}
                    onChange={e =>
                      setSelectedOrder({
                        ...selectedOrder,
                        status: e.target.value,
                      })
                    }
                  >
                    {statuses.map(s => <option key={s}>{s}</option>)}
                  </select>
                </label>

                <label>
                  Update note
                  <input
                    value={statusNote}
                    onChange={e => setStatusNote(e.target.value)}
                    placeholder="e.g. Packed and ready for dispatch"
                  />
                </label>

                <button
                  className="admin-primary"
                  onClick={() =>
                    setOrderStatus(
                      selectedOrder._id,
                      selectedOrder.status,
                      statusNote
                    )
                  }
                >
                  Save status update
                </button>
              </div>

              <div className="admin-history">
                <h3>Tracking history</h3>
                {(selectedOrder.trackingHistory || [
                  {
                    status: selectedOrder.status,
                    note: 'Current status',
                    at: selectedOrder.updatedAt,
                  },
                ]).slice().reverse().map((event, i) => (
                  <div
                    className="admin-history-row"
                    key={`${event.status}-${event.at}-${i}`}
                  >
                    <i />
                    <div>
                      <strong>{event.status}</strong>
                      <span>
                        {event.note || 'Status updated'} · {dateText(event.at)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form
              className="admin-order-card admin-shipping-form"
              onSubmit={saveShipping}
            >
              <span className="admin-overline">SHIPPING & TRACKING</span>

              <div className="admin-form-row">
                <label>
                  Carrier
                  <input
                    value={shipping.shippingCarrier}
                    onChange={e =>
                      setShipping({
                        ...shipping,
                        shippingCarrier: e.target.value,
                      })
                    }
                    placeholder="e.g. Blue Dart"
                  />
                </label>

                <label>
                  Tracking number
                  <input
                    value={shipping.trackingNumber}
                    onChange={e =>
                      setShipping({
                        ...shipping,
                        trackingNumber: e.target.value,
                      })
                    }
                    placeholder="Enter tracking ID"
                  />
                </label>
              </div>

              <label>
                Shipping note
                <input
                  value={shipping.shippingNote}
                  onChange={e =>
                    setShipping({
                      ...shipping,
                      shippingNote: e.target.value,
                    })
                  }
                  placeholder="Optional delivery information"
                />
              </label>

              <button className="admin-primary">
                Save shipping details
              </button>

              {selectedOrder.trackingNumber && (
                <p className="admin-muted">
                  Tracking ID: <strong>{selectedOrder.trackingNumber}</strong>
                </p>
              )}
            </form>

            <div className="admin-modal-actions">
              <button
                className="admin-refresh"
                onClick={() => removeOrder(selectedOrder)}
              >
                Delete order
              </button>
              <button
                className="admin-primary"
                onClick={() => setSelectedOrder(null)}
              >
                Done
              </button>
            </div>
          </section>
        </div>
      )}

      {modal && (
        <div
          className="admin-modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setModal(false)
          }}
        >
          <form className="admin-modal" onSubmit={saveProduct}>
            <div className="admin-modal-head">
              <div>
                <span className="admin-overline">PRODUCT CATALOGUE</span>
                <h2>{editing ? 'Edit product' : 'Add a product'}</h2>
              </div>
              <button type="button" onClick={() => setModal(false)}>
                ×
              </button>
            </div>

            <label>
              Product name
              <input
                required
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
              />
            </label>

            <div className="admin-form-row">
              <label>
                Price (USD)
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={e => setForm({ ...form, price: e.target.value })}
                />
              </label>
              <label>
                Category
                <input
                  value={form.category}
                  onChange={e => setForm({ ...form, category: e.target.value })}
                />
              </label>
            </div>

            <div className="admin-form-row">
              <label>
                Size
                <input
                  value={form.size}
                  onChange={e => setForm({ ...form, size: e.target.value })}
                  placeholder="30 ml"
                />
              </label>
              <label>
                Image URL
                <input
                  value={form.image}
                  onChange={e => setForm({ ...form, image: e.target.value })}
                  placeholder="https://…"
                />
              </label>
            </div>

            <label>
              Short description
              <input
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
              />
            </label>

            <label>
              Full product details
              <textarea
                rows="4"
                value={form.details}
                onChange={e => setForm({ ...form, details: e.target.value })}
              />
            </label>

            <label className="admin-check">
              <input
                type="checkbox"
                checked={form.active}
                onChange={e => setForm({ ...form, active: e.target.checked })}
              />
              Display this product in the shop
            </label>

            <div className="admin-modal-actions">
              <button
                type="button"
                className="admin-refresh"
                onClick={() => setModal(false)}
              >
                Cancel
              </button>
              <button className="admin-primary" disabled={saving}>
                {saving
                  ? 'Saving…'
                  : editing
                    ? 'Save changes'
                    : 'Add product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, note }) {
  return (
    <article className="admin-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  )
}

function PanelHeading({ eyebrow, title, action, onAction }) {
  return (
    <div className="admin-panel-heading">
      <div>
        <span className="admin-overline">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {action && (
        <button className="admin-text-button" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  )
}

function OrderTable({ orders, onOpen, onDelete }) {
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>ORDER</th>
            <th>CUSTOMER</th>
            <th>DATE</th>
            <th>TOTAL</th>
            <th>STATUS</th>
            <th>ACTION</th>
          </tr>
        </thead>
        <tbody>
          {orders.map(o => (
            <tr key={o._id}>
              <td>
                <button
                  className="admin-order-link"
                  onClick={() => onOpen(o)}
                >
                  <b>{o.orderNumber}</b>
                </button>
                <span className="admin-cell-sub">
                  {o.items?.length || 0} item types
                </span>
              </td>
              <td>
                <b>{o.customer?.fullName}</b>
                <span className="admin-cell-sub">
                  {o.customer?.email}
                </span>
              </td>
              <td>{dateText(o.createdAt)}</td>
              <td><b>{money(o.total)}</b></td>
              <td>
                <span
                  className={`admin-status-pill ${String(o.status).toLowerCase()}`}
                >
                  {o.status}
                </span>
              </td>
              <td>
                <button
                  className="admin-delete"
                  onClick={() => onDelete(o)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
          {!orders.length && (
            <tr>
              <td colSpan="6" className="admin-empty">
                No orders found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
