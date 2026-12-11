import { useEffect, useMemo, useState } from 'react'
import { Clock, MapPin, Sparkles, ArrowUpDown } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'

const FILTERS = ['All', 'Pizza', 'Chinese', 'North Indian', 'Thali', 'Burgers', 'Beverages']

export default function CafeFeed({ onSelectCafe }) {
  const [cafes, setCafes] = useState([])
  const [activeFilter, setActiveFilter] = useState('All')
  const [sortBy, setSortBy] = useState('default') // 'default' | 'fastest' | 'open'
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchCafes() {
      const { data, error } = await supabase
        .from('cafes')
        .select('*')
        .order('is_open', { ascending: false })

      if (!error && data) setCafes(data)
      setLoading(false)
    }
    fetchCafes()
  }, [])

  const filteredAndSortedCafes = useMemo(() => {
    const filtered =
      activeFilter === 'All'
        ? cafes
        : cafes.filter((cafe) => cafe.tags?.includes(activeFilter))

    const sorted = [...filtered]
    if (sortBy === 'fastest') {
      sorted.sort((a, b) => (a.delivery_time_mins || 99) - (b.delivery_time_mins || 99))
    } else if (sortBy === 'open') {
      sorted.sort((a, b) => Number(b.is_open) - Number(a.is_open))
    }
    return sorted
  }, [cafes, activeFilter, sortBy])

  return (
    <div className="pb-10">
      {/* Top Header */}
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-gray-100 px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">HostelEats</h1>
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-orange-500" />
              Direct to Hostel Gate • Offline Prices
            </p>
          </div>
          <span className="text-xs font-semibold bg-green-100 text-green-800 px-2.5 py-1 rounded-full">
            ₹0 Delivery
          </span>
        </div>

        {/* Filter Pills + Sort Dropdown */}
        <div className="flex items-center gap-2 pt-3 pb-1">
          <div className="flex gap-2 overflow-x-auto no-scrollbar flex-1">
            {FILTERS.map((tag) => (
              <button
                key={tag}
                onClick={() => setActiveFilter(tag)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  activeFilter === tag
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="relative shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort cafes"
              className="bg-gray-100 rounded-full pl-7 pr-2.5 py-1.5 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-400"
            >
              <option value="default">Sort</option>
              <option value="fastest">Fastest</option>
              <option value="open">Open First</option>
            </select>
          </div>
        </div>
      </header>

      {/* Value Banner */}
      <div className="mx-4 mt-4 p-3 rounded-xl bg-orange-50 border border-orange-100 flex items-center gap-2.5">
        <Sparkles className="w-5 h-5 text-orange-500 shrink-0" />
        <p className="text-xs text-orange-900">
          Same menu prices as walking in. No platform fees—pay the cafe directly on delivery.
        </p>
      </div>

      {/* Cafe List */}
      <div className="px-4 mt-4 space-y-3">
    {loading ? (
  <div className="space-y-3">
    {[1, 2, 3].map((n) => (
      <div
        key={n}
        className="bg-white border border-gray-200 rounded-2xl p-3.5 animate-pulse space-y-3"
      >
        <div className="w-full h-36 bg-gray-200 rounded-xl" />
        <div className="flex justify-between">
          <div className="h-4 w-1/2 bg-gray-200 rounded" />
          <div className="h-4 w-16 bg-gray-200 rounded-full" />
        </div>
        <div className="h-3 w-2/3 bg-gray-100 rounded" />
      </div>
    ))}
  </div>
) : (
          filteredAndSortedCafes.map((cafe) => (
            <button
              key={cafe.id}
              onClick={() => onSelectCafe(cafe)}
              className="w-full text-left bg-white border border-gray-200 rounded-2xl p-3.5 shadow-xs hover:border-orange-300 transition active:scale-[0.99]"
            >
              <img
                src={
                  cafe.image_url ||
                  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80'
                }
                alt={cafe.name}
                loading="lazy"
                className="w-full h-36 object-cover rounded-xl mb-3 bg-gray-100"
              />

              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-bold text-gray-900">{cafe.name}</h2>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                    cafe.is_open
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {cafe.is_open ? 'Open Now' : 'Closed'}
                </span>
              </div>

              <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                <span className="flex items-center gap-1 shrink-0">
                  <Clock className="w-3.5 h-3.5 text-gray-400" />
                  {cafe.delivery_time_mins} mins
                </span>
                <span>•</span>
                <span className="truncate">{cafe.tags?.join(', ')}</span>
              </div>
            </button>
          ))
        )}
      </div>

      <footer className="mt-10 pt-6 pb-8 border-t border-gray-100 text-center space-y-2">
        <p className="text-[11px] text-gray-400">Are you a cafe owner or staff?</p>
        <div className="flex items-center justify-center gap-4 text-xs font-semibold">
          <Link to="/vendor" className="text-orange-600 hover:underline">
            Cafe Partner Login
          </Link>
          <span className="text-gray-300">•</span>
          <Link to="/admin" className="text-gray-500 hover:text-gray-800 hover:underline">
            Admin
          </Link>
        </div>
      </footer>
    </div>
  )
}