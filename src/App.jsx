import { useEffect, useState } from 'react'
import CafeFeed from './components/CafeFeed'
import CafeMenu from './components/CafeMenu'
import CheckoutDrawer from './components/CheckoutDrawer'
import AdminPanel from './components/AdminPanel'

export default function App() {
  const [isAdmin, setIsAdmin] = useState(window.location.hash === '#admin')
  const [selectedCafe, setSelectedCafe] = useState(null)
  const [cart, setCart] = useState({})
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  useEffect(() => {
    const onHashChange = () => setIsAdmin(window.location.hash === '#admin')
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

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

  function handleOrderComplete() {
    setCheckoutOpen(false)
    setCart({})
    setSelectedCafe(null)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="max-w-md mx-auto min-h-screen bg-white shadow-sm">
        {isAdmin ? (
          <AdminPanel />
        ) : !selectedCafe ? (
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

        {!isAdmin && checkoutOpen && selectedCafe && (
          <CheckoutDrawer
            cafe={selectedCafe}
            cart={cart}
            onClose={() => setCheckoutOpen(false)}
            onOrderComplete={handleOrderComplete}
          />
        )}
      </main>
    </div>
  )
}