import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route,Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { App as CapApp } from '@capacitor/app'
import CafeFeed from './components/CafeFeed'
import CafeMenu from './components/CafeMenu'
import CheckoutDrawer from './components/CheckoutDrawer'
import OrderTracker from './components/OrderTracker'
import AdminPanel from './components/AdminPanel'
import VendorPanel from './components/VendorPanel'
import OfflineBanner from './components/OfflineBanner'
import { tapHaptic, successHaptic } from './lib/haptics'
import { supabase } from './lib/supabase'
function StudentApp() {
  const [selectedCafe, setSelectedCafe] = useState(null)
  const [cart, setCart] = useState({})
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const [activeOrderId, setActiveOrderId] = useState(
    () => localStorage.getItem('hostel_eats_active_order') || null
  )
  const [trackingOpen, setTrackingOpen] = useState(false)

  // Native Android Hardware Back Button Handler
  useEffect(() => {
    const listenerPromise = CapApp.addListener('backButton', () => {
      if (checkoutOpen) {
        setCheckoutOpen(false)
      } else if (trackingOpen) {
        setTrackingOpen(false)
      } else if (selectedCafe) {
        setSelectedCafe(null)
      } else {
        CapApp.exitApp()
      }
    })

    return () => {
      listenerPromise.then((handle) => handle.remove())
    }
  }, [checkoutOpen, trackingOpen, selectedCafe])

  function handleSelectCafe(cafe) {
    if (selectedCafe && selectedCafe.id !== cafe.id) {
      setCart({})
    }
    setSelectedCafe(cafe)
  }

  function handleUpdateCart(item, delta) {
    tapHaptic()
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

  function handleReorder(pastOrder) {
    tapHaptic()
    const rebuiltCart = {}
    pastOrder.items.forEach(({ item, qty }) => {
      rebuiltCart[item.id] = { item, qty }
    })
    setSelectedCafe(pastOrder.cafe)
    setCart(rebuiltCart)
    setCheckoutOpen(true)
  }

  function handleOrderComplete(orderId) {
    successHaptic()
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
        <CafeFeed onSelectCafe={handleSelectCafe} onReorder={handleReorder} />
      ) : (
        <CafeMenu
          cafe={selectedCafe}
          cart={cart}
          onUpdateCart={handleUpdateCart}
          onBack={() => setSelectedCafe(null)}
          onOpenCheckout={() => setCheckoutOpen(true)}
        />
      )}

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

// Handles back button on /vendor and /admin routes so it returns to /
function RouteBackHandler() {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (location.pathname === '/') return
    const listenerPromise = CapApp.addListener('backButton', () => {
      navigate('/')
    })
    return () => {
      listenerPromise.then((handle) => handle.remove())
    }
  }, [location.pathname, navigate])

  return null
}
function PartnerShortcutBanner() {
  const location = useLocation()
  const [shortcut, setShortcut] = useState(null) // { label, path }

  useEffect(() => {
    async function checkSession(session) {
      if (!session) {
        setShortcut(null)
        return
      }
      // Check if this logged-in user owns a cafe
      const { data } = await supabase
        .from('cafes')
        .select('name')
        .eq('owner_id', session.user.id)
        .maybeSingle()

      if (data) {
        setShortcut({ label: `${data.name} Dashboard`, path: '/vendor' })
      } else {
        setShortcut({ label: 'Admin Console', path: '/admin' })
      }
    }

    supabase.auth.getSession().then(({ data }) => checkSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      checkSession(session)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  // Only show on the Student Home Screen
  if (!shortcut || location.pathname !== '/') return null

  return (
    <Link
      to={shortcut.path}
      className="block bg-gray-900 text-white text-xs font-semibold px-4 py-2.5 flex items-center justify-between hover:bg-gray-800 transition"
    >
      <span>Signed in • {shortcut.label}</span>
      <span className="text-orange-400">Open →</span>
    </Link>
  )
}
export default function App() {
  return (
    <BrowserRouter>
      <RouteBackHandler />
      <div className="min-h-screen bg-gray-50">
        <main className="max-w-md mx-auto min-h-screen bg-white shadow-sm">
          <OfflineBanner />
          <PartnerShortcutBanner />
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