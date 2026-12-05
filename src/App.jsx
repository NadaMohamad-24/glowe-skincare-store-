import { useEffect, useMemo, useState } from 'react'
import './App.css'

import founderStoryImage from './assets/founder-story.png'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const emptyCustomer = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  postalCode: '',
  country: '',
}

function App() {
  const [products, setProducts] = useState([])
  const [productsLoading, setProductsLoading] = useState(true)
  const [productsError, setProductsError] = useState('')

  const loadProducts = async () => {
    try {
      setProductsError('')
      const response = await fetch(`${API_URL}/products`)
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not load products.')
      const activeProducts = Array.isArray(data) ? data : []
      setProducts(activeProducts.map((product) => ({
        ...product,
        id: product._id,
        productId: 0,
        image: product.image || '',
        details: product.details || product.description || '',
        ingredients: product.ingredients || '',
        benefits: product.benefits || '',
        howToUse: product.howToUse || '',
        skinType: product.skinType || 'All skin types',
        size: product.size || '',
        category: product.category || 'Skincare',
        price: Number(product.price) || 0,
      })))
    } catch (error) {
      setProductsError(error.message || 'Unable to connect to the store.')
    } finally {
      setProductsLoading(false)
    }
  }

  useEffect(() => {
    loadProducts()
  }, [])
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [customer, setCustomer] = useState(emptyCustomer)
  const [paymentMethod, setPaymentMethod] = useState('card-demo')
  const [orderComplete, setOrderComplete] = useState(false)
  const [orderNumber, setOrderNumber] = useState('')

  const filteredProducts = useMemo(() => {
    const term = search.toLowerCase().trim()
    if (!term) return products
    return products.filter((product) =>
      [product.name, product.description, product.category, product.skinType]
        .join(' ')
        .toLowerCase()
        .includes(term)
    )
  }, [search, products])

  const addToBag = (product) => {
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id)
      if (existing) {
        return current.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      }
      return [...current, { ...product, quantity: 1 }]
    })
    setNotice(`${product.name} added to your bag`)
    window.setTimeout(() => setNotice(''), 2200)
  }

  const updateQuantity = (id, change) => {
    setCart((current) =>
      current
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + change } : item
        )
        .filter((item) => item.quantity > 0)
    )
  }

  const getQuantity = (id) =>
    cart.find((item) => item.id === id)?.quantity || 0

  const removeFromBag = (id) => {
    setCart((current) => current.filter((item) => item.id !== id))
  }

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0)
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const updateCustomer = (event) => {
    const { name, value } = event.target
    setCustomer((current) => ({ ...current, [name]: value }))
  }

  const [placingOrder, setPlacingOrder] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')

  const placeDemoOrder = async (event) => {
    event.preventDefault()
    if (!cart.length || placingOrder) return

    setPlacingOrder(true)
    setCheckoutError('')

    try {
      const response = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer,
          paymentMethod,
          items: cart.map((item) => ({
            productId: Number(item.productId) || 0,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            size: item.size,
            image: item.image,
          })),
        }),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not place your order.')

      setOrderNumber(data.order.orderNumber)
      setOrderComplete(true)
      setCart([])
      setCartOpen(false)
    } catch (error) {
      setCheckoutError(error.message || 'Unable to connect to the server.')
    } finally {
      setPlacingOrder(false)
    }
  }

  const closeCheckout = () => {
    setCheckoutOpen(false)
    setOrderComplete(false)
  }

  return (
    <main className="store">
      <header className="navbar">
        <a className="logo" href="#home">GLOWÉ</a>
        <nav>
          <a href="#home">Home</a>
          <a href="#shop">Shop</a>
          <a href="#about">Our Story</a>
          <a href="#contact">Contact</a>
          <a href="/track-order">Track Order</a>
        </nav>
        <button className="cart-button" onClick={() => setCartOpen(true)}>
          Bag ({totalItems})
        </button>
      </header>

      <section className="hero" id="home">
        <div className="hero-content">
          <p className="eyebrow">THE ART OF SKINCARE</p>
          <h1>Your skin,<br />your natural glow.</h1>
          <p>Discover thoughtful skincare essentials made for your everyday ritual.</p>
          <a href="#shop" className="shop-button">Explore Collection</a>
        </div>
      </section>

      <section className="intro">
        <p>BEAUTY BEGINS WITH CARE</p>
        <h2>A little care.<br />A lot of confidence.</h2>
      </section>

      <section className="founder-story" id="about">
        <div className="story-text">
          <p className="eyebrow">A NOTE FROM THE FOUNDER</p>
          <h2>A little idea, with a lot of heart.</h2>
          <p>Hi, I'm Nada — the person behind GLOWÉ. I started this little project with a simple idea: skincare should feel personal, thoughtful and enjoyable, never complicated.</p>
          <p>I wanted to create a calm corner on the internet where the products, the details and the experience feel as considered as the time we take for ourselves.</p>
          <p>What began as an idea slowly became a creative project: choosing a name, shaping a visual world, imagining the products and building this store one step at a time.</p>
          <p>GLOWÉ is a beginning — a place to learn, create and grow. I hope you'll find something here that makes your everyday routine feel a little more special. Thank you for being part of the story.</p>
          <p className="founder-signature">With love, Nada</p>
        </div>
        <div className="story-image-wrap">
          <img src={founderStoryImage} alt="The creative beginnings of GLOWÉ" className="story-image" />
        </div>
      </section>

      <section className="products" id="shop">
        <p className="eyebrow">THE GLOWÉ COLLECTION</p>
        <h2>Everyday essentials</h2>
        <p className="products-subtitle">Thoughtful skincare for your everyday ritual.</p>

        <div className="product-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            placeholder="Search products, categories..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search products"
          />
          {search && <button onClick={() => setSearch('')}>Clear</button>}
        </div>

        {productsLoading && <p className="no-results">Loading the collection...</p>}
        {productsError && (
          <div className="no-results">
            <p>{productsError}</p>
            <button className="add-button" onClick={loadProducts}>Try again</button>
          </div>
        )}
        {!productsLoading && !productsError && <div className="product-grid">
          {filteredProducts.map((product) => {
            const quantity = getQuantity(product.id)
            return (
              <article className="product-card" key={product.id}>
                <button className="product-image-button" onClick={() => setSelectedProduct(product)} aria-label={`View ${product.name} details`}>
                  {product.image ? <img src={product.image} alt={product.name} /> : <div className="admin-placeholder">G</div>}
                </button>
                <div className="product-info">
                  <button className="product-name" onClick={() => setSelectedProduct(product)}>{product.name}</button>
                  <p>{product.description}</p>
                  <span className="product-size">{product.size}</span>
                  <div className="product-bottom">
                    <strong>${product.price.toFixed(2)}</strong>
                    {quantity === 0 ? (
                      <button className="add-button" onClick={() => addToBag(product)}>Add to Bag</button>
                    ) : (
                      <div className="quantity-control">
                        <button onClick={() => updateQuantity(product.id, -1)} aria-label="Decrease quantity">−</button>
                        <span>{quantity}</span>
                        <button onClick={() => addToBag(product)} aria-label="Increase quantity">+</button>
                      </div>
                    )}
                  </div>
                  <button className="details-link" onClick={() => setSelectedProduct(product)}>View product details →</button>
                </div>
              </article>
            )
          })}
        </div>}
        {!productsLoading && !productsError && filteredProducts.length === 0 && (
          <p className="no-results">No products found. Try another search.</p>
        )}
      </section>

      <footer id="contact">
  <span>GLOWÉ</span>
  <p>Beauty, thoughtfully.</p>

  <div className="footer-links">
    <a href="/privacy-policy">Privacy Policy</a>
    <span>·</span>
    <a href="/track-order">Track Order</a>
  </div>

  <small>Demo store · Product names and prices are fictional.</small>
</footer>

      {notice && (
        <div className="bag-notice">
          <span>✓</span> {notice}
          <button onClick={() => setCartOpen(true)}>View Bag</button>
        </div>
      )}

      {cartOpen && (
        <div className="overlay" onClick={() => setCartOpen(false)}>
          <section className="cart-panel" onClick={(event) => event.stopPropagation()}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">YOUR SELECTION</p>
                <h2>Your Bag ({totalItems})</h2>
              </div>
              <button className="close-button" onClick={() => setCartOpen(false)} aria-label="Close bag">×</button>
            </div>

            {cart.length === 0 ? (
              <div className="empty-bag">
                <p>Your bag is waiting for something lovely.</p>
                <button className="add-button" onClick={() => {
                  setCartOpen(false)
                  document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })
                }}>Explore Collection</button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={item.id}>
                      {item.image ? <img src={item.image} alt={item.name} /> : <div className="cart-image-fallback">G</div>}
                      <div className="cart-item-info">
                        <h3>{item.name}</h3>
                        <p>${item.price.toFixed(2)}</p>
                        <div className="quantity-control">
                          <button onClick={() => updateQuantity(item.id, -1)} aria-label={`Decrease ${item.name}`}>−</button>
                          <span>{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, 1)} aria-label={`Increase ${item.name}`}>+</button>
                        </div>
                      </div>
                      <button className="remove-button" onClick={() => removeFromBag(item.id)}>Remove</button>
                    </div>
                  ))}
                </div>
                <div className="cart-summary">
                  <div><span>Subtotal</span><strong>${total.toFixed(2)}</strong></div>
                  <p>Shipping and taxes calculated at checkout.</p>
                  <button className="checkout-button" onClick={() => {
                    setCartOpen(false)
                    setCheckoutOpen(true)
                  }}>Continue to Checkout</button>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {selectedProduct && (
        <div className="overlay" onClick={() => setSelectedProduct(null)}>
          <section className="product-modal" onClick={(event) => event.stopPropagation()}>
            <button className="close-button modal-close" onClick={() => setSelectedProduct(null)} aria-label="Close product details">×</button>
            <img className="modal-product-image" src={selectedProduct.image} alt={selectedProduct.name} />
            <div className="modal-product-info">
              <p className="eyebrow">{selectedProduct.category}</p>
              <h2>{selectedProduct.name}</h2>
              <strong>${selectedProduct.price.toFixed(2)}</strong>
              <p>{selectedProduct.details}</p>
              <div className="product-extra-details">
                <p><strong>Size:</strong> {selectedProduct.size}</p>
                <p><strong>Skin type:</strong> {selectedProduct.skinType}</p>
                <p><strong>Key ingredients:</strong> {selectedProduct.ingredients}</p>
                <p><strong>Benefits:</strong> {selectedProduct.benefits}</p>
                <p><strong>How to use:</strong> {selectedProduct.howToUse}</p>
              </div>
              <button className="checkout-button" onClick={() => addToBag(selectedProduct)}>Add to Bag</button>
            </div>
          </section>
        </div>
      )}

      {checkoutOpen && (
        <div className="overlay checkout-overlay" onClick={closeCheckout}>
          <section className="checkout-panel" onClick={(event) => event.stopPropagation()}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">GLOWÉ · YOUR ORDER</p>
                <h2>Checkout</h2>
              </div>
              <button className="close-button" onClick={closeCheckout} aria-label="Close checkout">×</button>
            </div>

            {orderComplete ? (
              <div className="order-success">
                <div className="success-mark">✓</div>
                <p className="eyebrow">ORDER CONFIRMED</p>
                <h2>Thank you, {customer.fullName.split(' ')[0] || 'lovely'}.</h2>
                <p>Your order has been saved successfully.</p>
                <div className="order-number">
                  <span>Order number</span>
                  <strong>{orderNumber}</strong>
                </div>
                <p className="demo-disclaimer">Your order details have been saved. Payment is still in demo mode; no payment was collected.</p>
                <a
                  className="checkout-button"
                  href={`/track-order?order=${encodeURIComponent(orderNumber)}`}
                  style={{ display: 'block', textAlign: 'center', textDecoration: 'none', marginBottom: '10px' }}
                >
                  Track your order
                </a>
                <button className="checkout-button" onClick={closeCheckout}>Continue shopping</button>
              </div>
            ) : (
              <form className="checkout-form" onSubmit={placeDemoOrder}>
                <div className="checkout-section">
                  <p className="checkout-step">01 — CUSTOMER INFORMATION</p>
                  <h3>Where should we reach you?</h3>
                  <div className="checkout-fields">
                    <label>Full name<input name="fullName" value={customer.fullName} onChange={updateCustomer} placeholder="Your full name" autoComplete="name" required /></label>
                    <label>Email address<input type="email" name="email" value={customer.email} onChange={updateCustomer} placeholder="you@example.com" autoComplete="email" required /></label>
                    <label>Phone number<input type="tel" name="phone" value={customer.phone} onChange={updateCustomer} placeholder="+1 000 000 0000" autoComplete="tel" required /></label>
                    <label className="field-full">Street address<input name="address" value={customer.address} onChange={updateCustomer} placeholder="House number and street" autoComplete="street-address" required /></label>
                    <label>City<input name="city" value={customer.city} onChange={updateCustomer} placeholder="City" autoComplete="address-level2" required /></label>
                    <label>Postal code<input name="postalCode" value={customer.postalCode} onChange={updateCustomer} placeholder="Postal code" autoComplete="postal-code" required /></label>
                    <label className="field-full">Country<input name="country" value={customer.country} onChange={updateCustomer} placeholder="Country" autoComplete="country-name" required /></label>
                  </div>
                </div>

                <div className="checkout-section">
                  <p className="checkout-step">02 — PAYMENT METHOD</p>
                  <h3>Choose how you'd like to pay</h3>
                  <label className={`payment-option ${paymentMethod === 'card-demo' ? 'selected' : ''}`}>
                    <input type="radio" name="payment" value="card-demo" checked={paymentMethod === 'card-demo'} onChange={(event) => setPaymentMethod(event.target.value)} />
                    <span><strong>Card payment</strong><small>Demo option — no card details required</small></span>
                    <span className="payment-symbol">CARD</span>
                  </label>
                  <label className={`payment-option ${paymentMethod === 'cash-demo' ? 'selected' : ''}`}>
                    <input type="radio" name="payment" value="cash-demo" checked={paymentMethod === 'cash-demo'} onChange={(event) => setPaymentMethod(event.target.value)} />
                    <span><strong>Cash on delivery</strong><small>Demo option</small></span>
                    <span className="payment-symbol">CASH</span>
                  </label>
                </div>

                <div className="checkout-order-summary">
                  <p className="checkout-step">03 — ORDER SUMMARY</p>
                  {cart.map((item) => (
                    <div className="checkout-line" key={item.id}>
                      <span>{item.name} × {item.quantity}</span>
                      <strong>${(item.price * item.quantity).toFixed(2)}</strong>
                    </div>
                  ))}
                  <div className="checkout-total"><span>Total</span><strong>${total.toFixed(2)}</strong></div>
                  <p className="demo-disclaimer">Demo checkout only. Do not enter real payment card details. No real payment will be processed.</p>
                  {checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}
                  <button className="checkout-button" type="submit" disabled={placingOrder}>{placingOrder ? "Saving order..." : `Place Demo Order · $${total.toFixed(2)}`}</button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  )
}

export default App
