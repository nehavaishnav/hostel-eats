import { useEffect, useState } from 'react'
import { ArrowLeft, Plus, Minus, ShoppingBag } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function CafeMenu({ cafe, cart, onUpdateCart, onBack, onOpenCheckout }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchMenu() {
      const { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .eq('cafe_id', cafe.id)
        .eq('is_available', true)
        .order('category', { ascending: true })

      if (!error && data) setItems(data)
      setLoading(false)
    }
    fetchMenu()
  }, [cafe.id])

  const totalItems = Object.values(cart).reduce((sum, entry) => sum + entry.qty, 0)
  const totalPrice = Object.values(cart).reduce(
    (sum, entry) => sum + entry.item.price * entry.qty,
    0
  )

  return (
    <div className="pb-28">
      {/* Sticky Cafe Header */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 -ml-2 rounded-full hover:bg-gray-100 active:bg-gray-200"
          aria-label="Back to cafes"
        >
          <ArrowLeft className="w-5 h-5 text-gray-800" />
        </button>
        <div>
          <h1 className="text-base font-bold text-gray-900 leading-tight">{cafe.name}</h1>
          <p className="text-xs text-gray-500">
            {cafe.delivery_time_mins} mins • ₹0 Delivery Fee
          </p>
        </div>
      </header>

      {/* Menu Items List */}
      <div className="px-4 mt-4 space-y-3">
        {loading ? (
          <p className="text-center text-sm text-gray-400 py-10">Loading menu...</p>
        ) : items.length === 0 ? (
          <p className="text-center text-sm text-gray-500 py-10">No items available right now.</p>
        ) : (
          items.map((item) => {
            const qty = cart[item.id]?.qty || 0

            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 bg-white border border-gray-100 rounded-xl p-3.5 shadow-2xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {/* Veg / Non-Veg Dot */}
                    <span
                      className={`w-3.5 h-3.5 border rounded-xs flex items-center justify-center shrink-0 ${
                        item.is_veg ? 'border-green-600' : 'border-red-600'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          item.is_veg ? 'bg-green-600' : 'bg-red-600'
                        }`}
                      />
                    </span>
                    <span className="text-[11px] text-gray-400 uppercase tracking-wide">
                      {item.category}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-gray-900 mt-0.5 truncate">
                    {item.name}
                  </h3>
                  <p className="text-sm font-bold text-gray-800 mt-0.5">₹{item.price}</p>
                </div>

                {/* + / - Cart Controls */}
                {qty === 0 ? (
                  <button
                    onClick={() => onUpdateCart(item, 1)}
                    className="px-4 py-1.5 rounded-lg border border-orange-500 text-orange-600 font-bold text-xs hover:bg-orange-50 active:scale-95 transition shrink-0"
                  >
                    + ADD
                  </button>
                ) : (
                  <div className="flex items-center bg-orange-500 text-white rounded-lg overflow-hidden shrink-0">
                    <button
                      onClick={() => onUpdateCart(item, -1)}
                      className="p-2 hover:bg-orange-600 active:bg-orange-700"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2.5 text-xs font-bold">{qty}</span>
                    <button
                      onClick={() => onUpdateCart(item, 1)}
                      className="p-2 hover:bg-orange-600 active:bg-orange-700"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Sticky Bottom Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed bottom-4 left-0 right-0 px-4 max-w-md mx-auto">
          <button
            onClick={onOpenCheckout}
            className="w-full bg-gray-900 text-white rounded-2xl px-4 py-3.5 shadow-lg flex items-center justify-between active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-orange-400" />
              <div className="text-left">
                <p className="text-xs text-gray-300">
                  {totalItems} {totalItems === 1 ? 'item' : 'items'}
                </p>
                <p className="text-sm font-bold">₹{totalPrice}</p>
              </div>
            </div>
            <span className="text-sm font-semibold text-orange-400">View Cart →</span>
          </button>
        </div>
      )}
    </div>
  )
}