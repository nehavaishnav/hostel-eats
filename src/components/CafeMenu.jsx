import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Plus, Minus, ShoppingBag, Search, X, ArrowUpDown } from 'lucide-react'
import { supabase } from '../lib/supabase'

// Smart fallback photos by category keyword so every item looks great immediately
function getFallbackImage(category = '') {
  const c = category.toLowerCase()
  if (c.includes('pizza'))
    return 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=300&q=75'
  if (c.includes('momo'))
    return 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=300&q=75'
  if (c.includes('chinese') || c.includes('noodle'))
    return 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=300&q=75'
  if (c.includes('burger') || c.includes('snack') || c.includes('sandwich'))
    return 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=300&q=75'
  if (c.includes('thali') || c.includes('north') || c.includes('roti') || c.includes('rice'))
    return 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=300&q=75'
  if (c.includes('beverage') || c.includes('shake') || c.includes('coffee'))
    return 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=300&q=75'
  return 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&q=75'
}

export default function CafeMenu({ cafe, cart, onUpdateCart, onBack, onOpenCheckout }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [sortBy, setSortBy] = useState('default') // 'default' | 'price_asc' | 'price_desc' | 'name_asc'

  useEffect(() => {
    async function fetchMenu() {
      setLoading(true)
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

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((item) => item.category)))
    return ['All', ...unique]
  }, [items])

  const filteredAndSortedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = items.filter((item) => {
      const matchesCategory = activeCategory === 'All' || item.category === activeCategory
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      return matchesCategory && matchesSearch
    })

    const sorted = [...filtered]
    if (sortBy === 'price_asc') sorted.sort((a, b) => a.price - b.price)
    else if (sortBy === 'price_desc') sorted.sort((a, b) => b.price - a.price)
    else if (sortBy === 'name_asc') sorted.sort((a, b) => a.name.localeCompare(b.name))
    return sorted
  }, [items, activeCategory, searchQuery, sortBy])

  const totalItems = Object.values(cart).reduce((sum, entry) => sum + entry.qty, 0)
  const totalPrice = Object.values(cart).reduce(
    (sum, entry) => sum + entry.item.price * entry.qty,
    0
  )

  return (
    <div className="pb-28">
      {/* Sticky Header */}
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-gray-100 px-4 pt-3 pb-2.5 space-y-3">
        <div className="flex items-center gap-3">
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
        </div>

        {/* Search + Sort Row */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search in ${cafe.name}...`}
              className="w-full bg-gray-100 rounded-xl pl-9 pr-8 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:bg-white transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="relative shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort menu"
              className="bg-gray-100 rounded-xl pl-7 pr-2.5 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-400 h-full"
            >
              <option value="default">Sort</option>
              <option value="price_asc">Price: Low → High</option>
              <option value="price_desc">Price: High → Low</option>
              <option value="name_asc">Name: A → Z</option>
            </select>
          </div>
        </div>

        {/* Category Filter Pills */}
        {categories.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  activeCategory === cat
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Menu Items List with Thumbnails */}
      <div className="px-4 mt-4 space-y-3">
 {loading ? (
  <div className="space-y-3">
    {[1, 2, 3, 4, 5].map((n) => (
      <div
        key={n}
        className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl p-3 animate-pulse"
      >
        <div className="w-16 h-16 rounded-xl bg-gray-200 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-16 bg-gray-100 rounded" />
          <div className="h-4 w-3/4 bg-gray-200 rounded" />
          <div className="h-3.5 w-12 bg-gray-200 rounded" />
        </div>
        <div className="h-8 w-16 bg-gray-200 rounded-lg shrink-0" />
      </div>
    ))}
  </div>
) : (
          filteredAndSortedItems.map((item) => {
            const qty = cart[item.id]?.qty || 0
            const imgSrc = item.image_url || getFallbackImage(item.category)

            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 bg-white border border-gray-100 rounded-xl p-3 shadow-2xs"
              >
                <img
                  src={imgSrc}
                  alt={item.name}
                  loading="lazy"
                  className="w-16 h-16 rounded-xl object-cover bg-gray-100 shrink-0"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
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
                    <span className="text-[11px] text-gray-400 uppercase tracking-wide truncate">
                      {item.category}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-gray-900 mt-0.5 truncate">
                    {item.name}
                  </h3>
                  <p className="text-sm font-bold text-gray-800 mt-0.5">₹{item.price}</p>
                </div>

                {qty === 0 ? (
                  <button
                    onClick={() => onUpdateCart(item, 1)}
                    className="px-3.5 py-1.5 rounded-lg border border-orange-500 text-orange-600 font-bold text-xs hover:bg-orange-50 active:scale-95 transition shrink-0"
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
                    <span className="px-2 text-xs font-bold">{qty}</span>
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