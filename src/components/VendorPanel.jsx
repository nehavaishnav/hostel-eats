import { useEffect, useState } from 'react'
import {
  Bell,
  Check,
  ChefHat,
  Bike,
  XCircle,
  Power,
  LogOut,
  Lock,
  UtensilsCrossed,
  Receipt,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const STATUS_FLOW = {
  PLACED: { next: 'ACCEPTED', label: 'Accept Order', color: 'bg-green-600' },
  ACCEPTED: { next: 'PREPARING', label: 'Start Preparing', color: 'bg-orange-500' },
  PREPARING: { next: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', color: 'bg-blue-600' },
  OUT_FOR_DELIVERY: { next: 'DELIVERED', label: 'Mark Delivered', color: 'bg-gray-900' },
}

function playOrderChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.15)
    gain.gain.setValueAtTime(0.25, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.5)
  } catch {
    // Ignore if browser blocks audio before user interaction
  }
}

export default function VendorPanel() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')

  const [cafe, setCafe] = useState(null)
  const [orders, setOrders] = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [tab, setTab] = useState('orders')
  const [loading, setLoading] = useState(false)

  // Add & Edit Menu states
  const [newItem, setNewItem] = useState({ name: '', category: '', price: '', is_veg: true })
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', price: '' })

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    async function loadVendorCafe() {
      setLoading(true)
      const { data } = await supabase
        .from('cafes')
        .select('*')
        .eq('owner_id', session.user.id)
        .single()

      if (data) {
        setCafe(data)
        fetchOrders(data.id)
        fetchMenu(data.id)
      }
      setLoading(false)
    }
    loadVendorCafe()
  }, [session])

  useEffect(() => {
    if (!cafe) return
    const channel = supabase
      .channel(`vendor-orders-${cafe.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `cafe_id=eq.${cafe.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            playOrderChime()
            setOrders((prev) => [payload.new, ...prev])
          } else if (payload.eventType === 'UPDATE') {
            setOrders((prev) =>
              prev.map((o) => (o.id === payload.new.id ? payload.new : o))
            )
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [cafe])

  async function fetchOrders(cafeId) {
    const { data } = await supabase
      .from('orders')
      .select('*')
      .eq('cafe_id', cafeId)
      .order('created_at', { ascending: false })
      .limit(50)
    if (data) setOrders(data)
  }

  async function fetchMenu(cafeId) {
    const { data } = await supabase
      .from('menu_items')
      .select('*')
      .eq('cafe_id', cafeId)
      .order('category')
    if (data) setMenuItems(data)
  }

  async function handleLogin(e) {
    e.preventDefault()
    setAuthError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setAuthError(error.message)
  }

  async function handleToggleShop() {
    if (!cafe) return
    const nextOpen = !cafe.is_open
    const { error } = await supabase
      .from('cafes')
      .update({ is_open: nextOpen })
      .eq('id', cafe.id)
    if (!error) setCafe({ ...cafe, is_open: nextOpen })
  }

  async function handleUpdateStatus(orderId, newStatus) {
    await supabase.from('orders').update({ status: newStatus }).eq('id', orderId)
  }

  // Menu CRUD
  async function handleAddItem(e) {
    e.preventDefault()
    if (!cafe) return
    const { error } = await supabase.from('menu_items').insert([
      {
        cafe_id: cafe.id,
        name: newItem.name.trim(),
        category: newItem.category.trim(),
        price: Number(newItem.price),
        is_veg: newItem.is_veg,
        is_available: true,
      },
    ])
    if (!error) {
      setNewItem({ name: '', category: '', price: '', is_veg: true })
      fetchMenu(cafe.id)
    } else {
      alert(error.message)
    }
  }

  async function handleSaveEdit(itemId) {
    const { error } = await supabase
      .from('menu_items')
      .update({ name: editForm.name.trim(), price: Number(editForm.price) })
      .eq('id', itemId)
    if (!error) {
      setEditingId(null)
      fetchMenu(cafe.id)
    }
  }

  async function handleToggleItem(item) {
    const nextAvail = !item.is_available
    const { error } = await supabase
      .from('menu_items')
      .update({ is_available: nextAvail })
      .eq('id', item.id)
    if (!error) {
      setMenuItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, is_available: nextAvail } : i))
      )
    }
  }

  async function handleDeleteItem(item) {
    if (!window.confirm(`Delete "${item.name}" from your menu?`)) return
    const { error } = await supabase.from('menu_items').delete().eq('id', item.id)
    if (!error) fetchMenu(cafe.id)
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm bg-white border border-gray-200 rounded-2xl p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-orange-500" />
            <h1 className="text-lg font-bold text-gray-900">Cafe Partner Login</h1>
          </div>
          <input
            type="email"
            required
            placeholder="Cafe email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm"
          />
          {authError && <p className="text-xs text-red-600">{authError}</p>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-gray-900 text-white font-semibold text-sm"
          >
            Sign In to Dashboard
          </button>
        </form>
      </div>
    )
  }

  if (loading) {
    return <p className="text-center text-sm text-gray-400 py-16">Loading cafe...</p>
  }

  if (!cafe) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm text-gray-600">
          No cafe is linked to <strong>{session.user.email}</strong> yet.
        </p>
        <button
          onClick={() => supabase.auth.signOut()}
          className="px-4 py-2 rounded-lg bg-gray-900 text-white text-xs font-semibold"
        >
          Logout
        </button>
      </div>
    )
  }

  const todayOrders = orders.filter(
    (o) => new Date(o.created_at).toDateString() === new Date().toDateString()
  )
  const todayRevenue = todayOrders
    .filter((o) => o.status !== 'REJECTED')
    .reduce((sum, o) => sum + (o.total_amount || 0), 0)

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-gray-900 truncate">{cafe.name}</h1>
          <p className="text-[11px] text-green-600 font-semibold flex items-center gap-1">
            <Bell className="w-3 h-3" /> Live Orders Active
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleToggleShop}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
              cafe.is_open ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {cafe.is_open ? 'OPEN' : 'CLOSED'}
          </button>
          <button
            onClick={() => supabase.auth.signOut()}
            className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:text-red-600"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 p-4 pb-2">
        <div className="bg-white border border-gray-200 rounded-xl p-3">
          <p className="text-[11px] text-gray-500">Today&apos;s Orders</p>
          <p className="text-xl font-bold text-gray-900">{todayOrders.length}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3">
          <p className="text-[11px] text-gray-500">Today&apos;s Sales</p>
          <p className="text-xl font-bold text-green-600">₹{todayRevenue}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 bg-white border-y border-gray-200 mt-2 text-xs font-semibold">
        <button
          onClick={() => setTab('orders')}
          className={`py-3 flex items-center justify-center gap-1.5 border-b-2 ${
            tab === 'orders'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-gray-500'
          }`}
        >
          <Receipt className="w-4 h-4" /> Live Orders ({orders.length})
        </button>
        <button
          onClick={() => setTab('menu')}
          className={`py-3 flex items-center justify-center gap-1.5 border-b-2 ${
            tab === 'menu'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-gray-500'
          }`}
        >
          <UtensilsCrossed className="w-4 h-4" /> Manage Menu ({menuItems.length})
        </button>
      </div>

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="p-4 space-y-3">
          {orders.length === 0 ? (
            <p className="text-center text-sm text-gray-400 py-10">Waiting for new orders...</p>
          ) : (
            orders.map((ord) => {
              const flow = STATUS_FLOW[ord.status]
              return (
                <div
                  key={ord.id}
                  className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-gray-900">Order #{ord.id}</span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800">
                      {ord.status.replaceAll('_', ' ')}
                    </span>
                  </div>

                  <div className="text-xs text-gray-700 space-y-1 bg-gray-50 rounded-xl p-2.5">
                    {Array.isArray(ord.items_json) &&
                      ord.items_json.map((i, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>
                            {i.qty}x {i.name}
                          </span>
                          <span className="font-semibold">₹{i.price * i.qty}</span>
                        </div>
                      ))}
                    <div className="border-t border-gray-200 pt-1.5 flex justify-between font-bold text-gray-900">
                      <span>Total ({ord.payment_method === 'COD' ? 'Cash' : 'UPI'})</span>
                      <span>₹{ord.total_amount}</span>
                    </div>
                  </div>

                  <p className="text-xs text-gray-600">
                    <strong>{ord.student_name}</strong> ({ord.student_phone}) •{' '}
                    {ord.hostel_block}, Room {ord.room_no}
                  </p>

                  {flow && (
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => handleUpdateStatus(ord.id, flow.next)}
                        className={`flex-1 py-2.5 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1.5 ${flow.color}`}
                      >
                        {ord.status === 'PLACED' && <Check className="w-4 h-4" />}
                        {ord.status === 'ACCEPTED' && <ChefHat className="w-4 h-4" />}
                        {ord.status === 'PREPARING' && <Bike className="w-4 h-4" />}
                        {flow.label}
                      </button>
                      {ord.status === 'PLACED' && (
                        <button
                          onClick={() => handleUpdateStatus(ord.id, 'REJECTED')}
                          className="px-3 py-2.5 rounded-xl border border-red-200 text-red-600 text-xs font-bold flex items-center gap-1"
                        >
                          <XCircle className="w-4 h-4" /> Reject
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      )}

      {/* FULL MENU MANAGEMENT TAB */}
      {tab === 'menu' && (
        <div className="p-4 space-y-4">
          {/* Add New Dish Form */}
          <form
            onSubmit={handleAddItem}
            className="bg-white border border-gray-200 rounded-xl p-3.5 space-y-2.5"
          >
            <h2 className="text-xs font-bold text-gray-900 flex items-center gap-1">
              <Plus className="w-4 h-4 text-orange-500" /> Add New Menu Item
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Item Name"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Category (e.g. Pizzas)"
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

          {/* Existing Items List */}
          <div className="space-y-2">
            {menuItems.map((item) => {
              const isEditing = editingId === item.id
              return (
                <div
                  key={item.id}
                  className="bg-white border border-gray-200 rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  {isEditing ? (
                    <div className="flex-1 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="flex-1 min-w-0 border border-orange-400 rounded-lg px-2 py-1 text-xs"
                      />
                      <input
                        type="number"
                        value={editForm.price}
                        onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                        className="w-16 border border-orange-400 rounded-lg px-2 py-1 text-xs"
                      />
                      <button
                        onClick={() => handleSaveEdit(item.id)}
                        className="p-1.5 bg-green-600 text-white rounded-lg"
                        title="Save"
                      >
                        <Save className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-1.5 bg-gray-100 text-gray-600 rounded-lg"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 truncate">{item.name}</p>
                        <p className="text-[11px] text-gray-500">
                          {item.category} • ₹{item.price}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleToggleItem(item)}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold ${
                            item.is_available
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-200 text-gray-600'
                          }`}
                        >
                          {item.is_available ? 'In Stock' : 'Out'}
                        </button>
                        <button
                          onClick={() => {
                            setEditingId(item.id)
                            setEditForm({ name: item.name, price: item.price })
                          }}
                          className="p-1.5 text-gray-500 hover:bg-gray-100 rounded-md"
                          title="Edit item"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteItem(item)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                          title="Delete item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}