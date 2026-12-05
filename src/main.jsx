import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Admin from './Admin.jsx'
import TrackOrder from './TrackOrder.jsx'
import PrivacyPolicy from './PrivacyPolicy.jsx'

const path = window.location.pathname

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {path === '/admin' ? (
      <Admin />
    ) : path === '/track-order' ? (
      <TrackOrder />
    ) : path === '/privacy-policy' ? (
      <PrivacyPolicy />
    ) : (
      <App />
    )}
  </StrictMode>
)