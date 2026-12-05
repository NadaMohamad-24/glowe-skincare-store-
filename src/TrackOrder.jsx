import { useState } from 'react'
import './TrackOrder.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const steps = ['New', 'Processing', 'Packed', 'Shipped', 'Delivered']

export default function TrackOrder() {
  const params = new URLSearchParams(window.location.search)
  const [orderNumber, setOrderNumber] = useState(params.get('order') || '')
  const [email, setEmail] = useState('')
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function trackOrder(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setOrder(null)

    try {
      const response = await fetch(`${API_URL}/orders/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber: orderNumber.trim(), email: email.trim() }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not find your order.')
      setOrder(data)
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  const currentStep = steps.indexOf(order?.status)

  return (
    <main className="track-page">
      <header className="track-nav">
        <a href="/" className="track-logo">GLOWÉ</a>
        <a href="/">Back to store</a>
      </header>

      <section className="track-hero">
        <p className="track-eyebrow">GLOWÉ · ORDER SERVICES</p>
        <h1>Track your order.</h1>
        <p>Enter your order number and checkout email to see its latest progress.</p>

        <form className="track-form" onSubmit={trackOrder}>
          <label>
            Order number
            <input value={orderNumber} onChange={e => setOrderNumber(e.target.value)}
              placeholder="e.g. GLO-12345678" required />
          </label>
          <label>
            Email address
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="Email used at checkout" required />
          </label>
          {error && <p className="track-error" role="alert">{error}</p>}
          <button type="submit" disabled={loading}>
            {loading ? 'Searching...' : 'Track my order'}
          </button>
        </form>
      </section>

      {order && (
        <section className="track-result">
          <div className="track-result-heading">
            <div>
              <p className="track-eyebrow">YOUR ORDER</p>
              <h2>{order.orderNumber}</h2>
            </div>
            <span className="track-status">{order.status}</span>
          </div>

          {order.status === 'Cancelled' ? (
            <p className="track-cancelled">This order has been cancelled.</p>
          ) : (
            <div className="track-steps">
              {steps.map((step, index) => (
                <div className="track-step" key={step}>
                  <div className={`track-circle ${currentStep >= index ? 'completed' : ''}`}>
                    {currentStep > index ? '✓' : index + 1}
                  </div>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          )}

          <div className="track-details">
            <h3>Order details</h3>
            {order.items.map((item, index) => (
              <div className="track-item" key={`${item.name}-${index}`}>
                <span>{item.name} × {item.quantity}{item.size ? ` · ${item.size}` : ''}</span>
              </div>
            ))}
            <div className="track-total">
              <span>Total</span>
              <strong>${Number(order.total).toFixed(2)}</strong>
            </div>
          </div>

          {(order.shippingCarrier || order.trackingNumber || order.shippingNote) && (
            <div className="track-shipping">
              <h3>Shipping information</h3>
              {order.shippingCarrier && <p>Carrier: {order.shippingCarrier}</p>}
              {order.trackingNumber && <p>Tracking number: <strong>{order.trackingNumber}</strong></p>}
              {order.shippingNote && <p>{order.shippingNote}</p>}
            </div>
          )}

          <div className="track-history">
            <h3>Tracking history</h3>
            {(order.trackingHistory || []).map((event, index) => (
              <div className="track-history-row" key={`${event.status}-${index}`}>
                <span className="track-history-dot" />
                <div>
                  <strong>{event.status}</strong>
                  {event.note && <p>{event.note}</p>}
                  <small>{new Date(event.at).toLocaleString()}</small>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="track-footer">
        <strong>GLOWÉ</strong>
        <p>Beauty, thoughtfully.</p>
      </footer>
    </main>
  )
}
