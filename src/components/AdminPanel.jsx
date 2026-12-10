import { useEffect, useState } from 'react'
import {
  Trash2,
  Plus,
  LogOut,
  Store,
  UtensilsCrossed,
  Receipt,
  Lock,
  Power,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function AdminPanel() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')

  const [tab, setTab] = useState('cafes') // 'cafes' | 'menu' | 'orders'
  const [cafes, setCafes] = useState([])
  const [orders, setOrders] = useState([])
  const [selectedCafeId, setSelectedCafeId] = useState('')
  const [menuItems, setMenuItems] = useState([])

  // Add Cafe form state
  const [newCafe, setNewCafe] = useState({
    name: '',
    phone_whatsapp: '',
    upi_id: '',
    delivery_time_mins: 15,
    tags: '',
  })

  // Add Menu Item form state
  const [newItem, setNewItem] = useState({
    name: '',
    category: '',
    price: '',
    is_veg: true,
  })

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) {
      fetchCafes()
      fetchOrders()
    }
  }, [session])

  useEffect(() => {
    if (session && selectedCafeId) {
      fetchMenu(selectedCafeId)
    }
  }, [session, selectedCafeId])

  async function handleLogin(e) {
    e.preventDefault()
    setAuthError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setAuthError(error.message)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  async function fetchCafes() {
    const { data } = await supabase.from('cafes').select('*').order('id')
    if (data) {
      setCafes(data)
      if (!selectedCafeId && data.length > 0) setSelectedCafeId(String(data[0].id))
    }
  }

  async function fetchMenu(cafeId) {
    const { data } = await supabase
      .from('menu_items')
      .select('*')
      .eq('cafe_id', cafeId)
      .order('category')
    if (data) setMenuItems(data)
  }

  async function fetchOrders() {
    const { data } = await supabase
      .from('orders')
      .select('*, cafes(name)')
      .order('created_at', { ascending: false })
      .limit(50)
    if (data) setOrders(data)
  }

  async function handleAddCafe(e) {
    e.preventDefault()
    const tagsArray = newCafe.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    const { error } = await supabase.from('cafes').insert([
      {
        name: newCafe.name.trim(),
        phone_whatsapp: newCafe.phone_whatsapp.trim(),
        upi_id: newCafe.upi_id.trim(),
        delivery_time_mins: Number(newCafe.delivery_time_mins) || 15,
        tags: tagsArray,
        is_open: true,
      },
    ])

    if (!error) {
      setNewCafe({ name: '', phone_whatsapp: '', upi_id: '', delivery_time_mins: 15, tags: '' })
      fetchCafes()
    } else {
      alert(error.message)
    }
  }

  async function handleToggleCafe(cafe) {
    await supabase.from('cafes').update({ is_open: !cafe.is_open }).eq('id', cafe.id)
    fetchCafes()
  }

  async function handleDeleteCafe(cafe) {
    const confirmed = window.confirm(
      `Delete "${cafe.name}" and its entire menu? Past orders will be kept.`
    )
    if (!confirmed) return

    const { error } = await supabase.from('cafes').delete().eq('id', cafe.id)
    if (error) {
      alert('Delete failed: ' + error.message)
      return
    }
    if (String(cafe.id) === selectedCafeId) setSelectedCafeId('')
    fetchCafes()
  }

  async function handleAddMenuItem(e) {
    e.preventDefault()
    if (!selectedCafeId) return
    const { error } = await supabase.from('menu_items').insert([
      {
        cafe_id: Number(selectedCafeId),
        name: newItem.name.trim(),
        category: newItem.category.trim(),
        price: Number(newItem.price),
        is_veg: newItem.is_veg,
        is_available: true,
      },
    ])
    if (!error) {
      setNewItem({ name: '', category: '', price: '', is_veg: true })
      fetchMenu(selectedCafeId)
    } else {
      alert(error.message)
    }
  }

  async function handleToggleItem(item) {
    await supabase
      .from('menu_items')
      .update({ is_available: !item.is_available })
      .eq('id', item.id)
    fetchMenu(selectedCafeId)
  }

  async function handleDeleteItem(itemId) {
    await supabase.from('menu_items').delete().eq('id', itemId)
    fetchMenu(selectedCafeId)
  }

  // Login Screen
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm bg-white border border-gray-200 rounded-2xl p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-orange-500" />
            <h1 className="text-lg font-bold text-gray-900">HostelEats Admin</h1>
          </div>

          <input
            type="email"
            required
            placeholder="Admin email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-orange-500"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-orange-500"
          />

          {authError && <p className="text-xs text-red-600">{authError}</p>}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-gray-900 text-white font-semibold text-sm hover:bg-gray-800"
          >
            Sign In
          </button>

          <a
            href="#/"
            className="block text-center text-xs text-gray-500 hover:text-gray-800 pt-1"
          >
            ← Back to Student App
          </a>
        </form>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold text-gray-900">Admin Panel</h1>
          <a href="#/" className="text-xs text-orange-600 hover:underline">
            View Student App →
          </a>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-red-600 px-2.5 py-1.5 rounded-lg border border-gray-200"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout
        </button>
      </header>

      {/* Tabs */}
      <div className="grid grid-cols-3 bg-white border-b border-gray-200 text-xs font-semibold">
        {[
          { id: 'cafes', label: `Cafes (${cafes.length})`, icon: Store },
          { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
          { id: 'orders', label: `Orders (${orders.length})`, icon: Receipt },
        ].map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
                tab === t.id
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          )
        })}
      </div>

      <div className="p-4 space-y-4">
        {/* TAB 1: CAFES */}
        {tab === 'cafes' && (
          <>
            <div className="space-y-2.5">
              {cafes.map((cafe) => (
                <div
                  key={cafe.id}
                  className="bg-white border border-gray-200 rounded-xl p-3.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">{cafe.name}</p>
                    <p className="text-xs text-gray-500">
                      WA: {cafe.phone_whatsapp} • {cafe.delivery_time_mins}m
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleToggleCafe(cafe)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                        cafe.is_open
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {cafe.is_open ? 'Open' : 'Closed'}
                    </button>
                    <button
                      onClick={() => handleDeleteCafe(cafe)}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50 border border-red-100"
                      title="Delete cafe"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add New Cafe Form */}
            <form
              onSubmit={handleAddCafe}
              className="bg-white border border-gray-200 rounded-xl p-4 space-y-3"
            >
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-orange-500" /> Add New Cafe
              </h2>
              <input
                type="text"
                required
                placeholder="Cafe Name"
                value={newCafe.name}
                onChange={(e) => setNewCafe({ ...newCafe, name: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="WhatsApp (91XXXXXXXXXX)"
                  value={newCafe.phone_whatsapp}
                  onChange={(e) => setNewCafe({ ...newCafe, phone_whatsapp: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Delivery mins (15)"
                  value={newCafe.delivery_time_mins}
                  onChange={(e) =>
                    setNewCafe({ ...newCafe, delivery_time_mins: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Tags (comma separated: Pizza, Burgers, Beverages)"
                value={newCafe.tags}
                onChange={(e) => setNewCafe({ ...newCafe, tags: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-gray-900 text-white text-xs font-bold"
              >
                Add Cafe
              </button>
            </form>
          </>
        )}

        {/* TAB 2: MENU */}
        {tab === 'menu' && (
          <>
            <select
              value={selectedCafeId}
              onChange={(e) => setSelectedCafeId(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2.5 text-sm font-semibold"
            >
              {cafes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <form
              onSubmit={handleAddMenuItem}
              className="bg-white border border-gray-200 rounded-xl p-3.5 space-y-2.5"
            >
              <h2 className="text-xs font-bold text-gray-700">Add Menu Item</h2>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Item name"
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  className="border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Category (e.g. Burgers)"
                  value={newItem.category}
                  onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                  className="border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  required
                  placeholder="Price (₹)"
                  value={newItem.price}
                  onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                  className="w-1/2 border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-1/2 bg-gray-900 text-white rounded-lg text-xs font-bold"
                >
                  + Add Item
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {menuItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-gray-200 rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-900 truncate">{item.name}</p>
                    <p className="text-[11px] text-gray-500">
                      {item.category} • ₹{item.price}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleToggleItem(item)}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold ${
                        item.is_available
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {item.is_available ? 'In Stock' : 'Out'}
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item.id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* TAB 3: ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-2.5">
            {orders.length === 0 ? (
              <p className="text-center text-sm text-gray-400 py-8">No orders yet.</p>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="bg-white border border-gray-200 rounded-xl p-3.5 space-y-1.5 text-xs"
                >
                  <div className="flex justify-between font-bold text-gray-900">
                    <span>
                      #{ord.id} • {ord.cafes?.name || 'Deleted Cafe'}
                    </span>
                    <span className="text-orange-600">₹{ord.total_amount}</span>
                  </div>
                  <p className="text-gray-600">
                    {ord.student_name} ({ord.student_phone}) — {ord.hostel_block}, Room{' '}
                    {ord.room_no}
                  </p>
                  <p className="text-gray-500">
                    {Array.isArray(ord.items_json)
                      ? ord.items_json.map((i) => `${i.qty}x ${i.name}`).join(', ')
                      : ''}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}