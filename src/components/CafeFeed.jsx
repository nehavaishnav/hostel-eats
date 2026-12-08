import { useEffect, useState } from 'react'
import { Clock, MapPin, Sparkles } from 'lucide-react'
import { supabase } from '../lib/supabase'

const FILTERS = ['All', 'Pizza', 'Chinese', 'North Indian', 'Thali', 'Burgers', 'Beverages']
export default function CafeFeed({ onSelectCafe }) {
  const [cafes, setCafes] = useState([])
  const [activeFilter, setActiveFilter] = useState('All')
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

  const filteredCafes =
    activeFilter === 'All'
      ? cafes
      : cafes.filter((cafe) => cafe.tags?.includes(activeFilter))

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

        {/* Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pt-3 pb-1 no-scrollbar">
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
          <p className="text-center text-sm text-gray-400 py-10">Loading nearby cafes...</p>
        ) : filteredCafes.length === 0 ? (
          <p className="text-center text-sm text-gray-500 py-10">No cafes match "{activeFilter}".</p>
        ) : (
          filteredCafes.map((cafe) => (
            <button
              key={cafe.id}
              onClick={() => onSelectCafe(cafe)}
              className="w-full text-left bg-white border border-gray-200 rounded-2xl p-4 shadow-xs hover:border-orange-300 transition active:scale-[0.99]"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-bold text-gray-900">{cafe.name}</h2>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    cafe.is_open
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {cafe.is_open ? 'Open Now' : 'Closed'}
                </span>
              </div>

              <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                <span className="flex items-center gap-1">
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
    </div>
  )
}