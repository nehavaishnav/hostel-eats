import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import CafeFeed from './components/CafeFeed'
import CafeMenu from './components/CafeMenu'
import CheckoutDrawer from './components/CheckoutDrawer'
import OrderTracker from './components/OrderTracker'
import AdminPanel from './components/AdminPanel'
import VendorPanel from './components/VendorPanel'

function StudentApp() {
  const [selectedCafe, setSelectedCafe] = useState(null)
  const [cart, setCart] = useState({})
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const [activeOrderId, setActiveOrderId] = useState(
    () => localStorage.getItem('hostel_eats_active_order') || null
  )
  const [trackingOpen, setTrackingOpen] = useState(false)

  function handleSelectCafe(cafe) {
    if (selectedCafe && selectedCafe.id !== cafe.id) {
      setCart({})
    }
    setSelectedCafe(cafe)
  }

  function handleUpdateCart(item, delta) {
    setCart((prev) => {
      const currentQty = prev[item.id]?.qty || 0
      const nextQty = currentQty + delta

      if (nextQty <= 0) {
        const updated = { ...prev }
        delete updated[item.id]
        return updated
      }

      return {
        ...prev,
        [item.id]: { item, qty: nextQty },
      }
    })
  }

  function handleOrderComplete(orderId) {
    setCheckoutOpen(false)
    setCart({})
    setSelectedCafe(null)
    if (orderId) {
      localStorage.setItem('hostel_eats_active_order', String(orderId))
      setActiveOrderId(String(orderId))
      setTrackingOpen(true)
    }
  }

  function handleClearOrder() {
    localStorage.removeItem('hostel_eats_active_order')
    setActiveOrderId(null)
    setTrackingOpen(false)
  }

  if (trackingOpen && activeOrderId) {
    return (
      <OrderTracker
        orderId={activeOrderId}
        onBack={() => setTrackingOpen(false)}
        onClearOrder={handleClearOrder}
      />
    )
  }

  return (
    <>
      {!selectedCafe ? (
        <CafeFeed onSelectCafe={handleSelectCafe} />
      ) : (
        <CafeMenu
          cafe={selectedCafe}
          cart={cart}
          onUpdateCart={handleUpdateCart}
          onBack={() => setSelectedCafe(null)}
          onOpenCheckout={() => setCheckoutOpen(true)}
        />
      )}

      {/* Floating Track Order Pill on Home Screen */}
      {!selectedCafe && activeOrderId && (
        <div className="fixed bottom-4 left-0 right-0 px-4 max-w-md mx-auto">
          <button
            onClick={() => setTrackingOpen(true)}
            className="w-full bg-green-600 text-white rounded-2xl px-4 py-3.5 shadow-lg flex items-center justify-between text-sm font-bold"
          >
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
              Order #{activeOrderId} in progress
            </span>
            <span>Track Live →</span>
          </button>
        </div>
      )}

      {checkoutOpen && selectedCafe && (
        <CheckoutDrawer
          cafe={selectedCafe}
          cart={cart}
          onClose={() => setCheckoutOpen(false)}
          onOrderComplete={handleOrderComplete}
        />
      )}
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <main className="max-w-md mx-auto min-h-screen bg-white shadow-sm">
          <Routes>
            <Route path="/" element={<StudentApp />} />
            <Route path="/vendor" element={<VendorPanel />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}