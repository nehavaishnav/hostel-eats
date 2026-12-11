import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  Store,
  UtensilsCrossed,
  Receipt,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  Camera,
  Loader2,
  ImagePlus,
  Download,
  Search,
  Power,
  ExternalLink,
  IndianRupee,
  ShoppingBag,
  ChevronRight,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const ORDER_STATUSES = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'REJECTED',
]

const STATUS_STYLES = {
  PLACED: 'bg-amber-100 text-amber-800',
  ACCEPTED: 'bg-blue-100 text-blue-800',
  PREPARING: 'bg-orange-100 text-orange-800',
  OUT_FOR_DELIVERY: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-red-100 text-red-700',
}

export default function AdminPanel() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')

  const [tab, setTab] = useState('orders') // 'orders' | 'cafes' | 'menu'
  const [loading, setLoading] = useState(false)
  const [uploadingId, setUploadingId] = useState(null)

  const [cafes, setCafes] = useState([])
  const [orders, setOrders] = useState([])
  const [menuItems, setMenuItems] = useState([])

  // Orders filters
  const [orderSearch, setOrderSearch] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL')

  // Cafe Add & Edit states
  const [showAddCafe, setShowAddCafe] = useState(false)
  const [newCafe, setNewCafe] = useState({
    name: '',
    phone_whatsapp: '91',
    delivery_time_mins: '25',
    tags: 'Pizza, Snacks',
  })
  const [newCafeFile, setNewCafeFile] = useState(null)
  const [editingCafeId, setEditingCafeId] = useState(null)
  const [editCafeForm, setEditCafeForm] = useState({
    name: '',
    phone_whatsapp: '',
    delivery_time_mins: '',
    tags: '',
  })

  // Menu Add & Edit states
  const [selectedCafeId, setSelectedCafeId] = useState('')
  const [menuSearch, setMenuSearch] = useState('')
  const [newItem, setNewItem] = useState({
    name: '',
    category: '',
    price: '',
    is_veg: true,
  })
  const [newItemFile, setNewItemFile] = useState(null)
  const [editingItemId, setEditingItemId] = useState(null)
  const [editItemForm, setEditItemForm] = useState({
    name: '',
    category: '',
    price: '',
    is_veg: true,
  })

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    loadDashboardData()
  }, [session])

  useEffect(() => {
    if (selectedCafeId) fetchMenu(selectedCafeId)
  }, [selectedCafeId])

  async function loadDashboardData() {
    setLoading(true)
    const [cafesRes, ordersRes] = await Promise.all([
      supabase.from('cafes').select('*').order('created_at', { ascending: false }),
      supabase
        .from('orders')
        .select('*, cafes(name)')
        .order('created_at', { ascending: false })
        .limit(150),
    ])

    if (cafesRes.data) {
      setCafes(cafesRes.data)
      if (!selectedCafeId && cafesRes.data.length > 0) {
        setSelectedCafeId(String(cafesRes.data[0].id))
      }
    }
    if (ordersRes.data) setOrders(ordersRes.data)
    setLoading(false)
  }

  async function fetchMenu(cafeId) {
    const { data } = await supabase
      .from('menu_items')
      .select('*')
      .eq('cafe_id', cafeId)
      .order('category')
    if (data) setMenuItems(data)
  }

  // Reusable Supabase Storage uploader
  async function uploadImageToStorage(file, cafeId, folder) {
    const cleanName = file.name.replace(/[^a-zA-Z0-9.]/g, '')
    const filePath = `${cafeId}/${folder}/${Date.now()}-${cleanName}`

    const { error: uploadError } = await supabase.storage
      .from('cafe-images')
      .upload(filePath, file, { upsert: true })

    if (uploadError) throw uploadError

    const { data } = supabase.storage.from('cafe-images').getPublicUrl(filePath)
    return data.publicUrl
  }

  // Auth
  async function handleLogin(e) {
    e.preventDefault()
    setAuthError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setAuthError(error.message)
  }

  // --- CAFE ACTIONS ---
  async function handleAddCafe(e) {
    e.preventDefault()
    setUploadingId('new-cafe')
    try {
      const tagsArray = newCafe.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)

      const { data: created, error } = await supabase
        .from('cafes')
        .insert([
          {
            name: newCafe.name.trim(),
            phone_whatsapp: newCafe.phone_whatsapp.replace(/\D/g, ''),
            delivery_time_mins: Number(newCafe.delivery_time_mins) || 25,
            tags: tagsArray,
            is_open: true,
          },
        ])
        .select()
        .single()

      if (error) throw error

      if (newCafeFile && created) {
        const publicUrl = await uploadImageToStorage(newCafeFile, created.id, 'banner')
        await supabase.from('cafes').update({ image_url: publicUrl }).eq('id', created.id)
      }

      setNewCafe({ name: '', phone_whatsapp: '91', delivery_time_mins: '25', tags: '' })
      setNewCafeFile(null)
      setShowAddCafe(false)
      loadDashboardData()
    } catch (err) {
      alert('Failed to add cafe: ' + err.message)
    } finally {
      setUploadingId(null)
    }
  }

  async function handleBannerUpload(cafeId, e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingId(`banner-${cafeId}`)
    try {
      const publicUrl = await uploadImageToStorage(file, cafeId, 'banner')
      const { error } = await supabase
        .from('cafes')
        .update({ image_url: publicUrl })
        .eq('id', cafeId)
      if (error) throw error
      setCafes((prev) =>
        prev.map((c) => (c.id === cafeId ? { ...c, image_url: publicUrl } : c))
      )
    } catch (err) {
      alert('Banner upload failed: ' + err.message)
    } finally {
      setUploadingId(null)
      e.target.value = ''
    }
  }

  async function handleSaveCafeEdit(cafeId) {
    const tagsArray = editCafeForm.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    const { error } = await supabase
      .from('cafes')
      .update({
        name: editCafeForm.name.trim(),
        phone_whatsapp: editCafeForm.phone_whatsapp.replace(/\D/g, ''),
        delivery_time_mins: Number(editCafeForm.delivery_time_mins) || 25,
        tags: tagsArray,
      })
      .eq('id', cafeId)

    if (!error) {
      setEditingCafeId(null)
      loadDashboardData()
    } else {
      alert(error.message)
    }
  }

  async function handleToggleCafeOpen(cafe) {
    const nextOpen = !cafe.is_open
    const { error } = await supabase
      .from('cafes')
      .update({ is_open: nextOpen })
      .eq('id', cafe.id)
    if (!error) {
      setCafes((prev) => prev.map((c) => (c.id === cafe.id ? { ...c, is_open: nextOpen } : c)))
    }
  }

  async function handleDeleteCafe(cafe) {
    if (!window.confirm(`Delete "${cafe.name}" and all its menu items?`)) return
    const { error } = await supabase.from('cafes').delete().eq('id', cafe.id)
    if (!error) loadDashboardData()
    else alert(error.message)
  }

  // --- MENU ACTIONS ---
  async function handleAddItem(e) {
    e.preventDefault()
    if (!selectedCafeId) return
    setUploadingId('new-item')
    try {
      let imageUrl = null
      if (newItemFile) {
        imageUrl = await uploadImageToStorage(newItemFile, selectedCafeId, 'menu')
      }

      const { error } = await supabase.from('menu_items').insert([
        {
          cafe_id: Number(selectedCafeId),
          name: newItem.name.trim(),
          category: newItem.category.trim(),
          price: Number(newItem.price),
          is_veg: newItem.is_veg,
          is_available: true,
          image_url: imageUrl,
        },
      ])
      if (error) throw error

      setNewItem({ name: '', category: '', price: '', is_veg: true })
      setNewItemFile(null)
      fetchMenu(selectedCafeId)
    } catch (err) {
      alert('Failed to add item: ' + err.message)
    } finally {
      setUploadingId(null)
    }
  }

  async function handleItemImageUpload(item, e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingId(`item-${item.id}`)
    try {
      const publicUrl = await uploadImageToStorage(file, item.cafe_id, 'menu')
      const { error } = await supabase
        .from('menu_items')
        .update({ image_url: publicUrl })
        .eq('id', item.id)
      if (error) throw error
      setMenuItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, image_url: publicUrl } : i))
      )
    } catch (err) {
      alert('Image upload failed: ' + err.message)
    } finally {
      setUploadingId(null)
      e.target.value = ''
    }
  }

  async function handleSaveItemEdit(itemId) {
    const { error } = await supabase
      .from('menu_items')
      .update({
        name: editItemForm.name.trim(),
        category: editItemForm.category.trim(),
        price: Number(editItemForm.price),
        is_veg: editItemForm.is_veg,
      })
      .eq('id', itemId)

    if (!error) {
      setEditingItemId(null)
      fetchMenu(selectedCafeId)
    } else {
      alert(error.message)
    }
  }

  async function handleToggleItemStock(item) {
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
    if (!window.confirm(`Delete "${item.name}"?`)) return
    const { error } = await supabase.from('menu_items').delete().eq('id', item.id)
    if (!error) fetchMenu(selectedCafeId)
  }

  // --- ORDER ACTIONS ---
  async function handleOverrideOrderStatus(orderId, status) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId)
    if (!error) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)))
    }
  }

  function handleExportCSV() {
    const headers = ['Order ID', 'Date', 'Cafe', 'Student', 'Phone', 'Payment', 'Status', 'Total']
    const rows = filteredOrders.map((o) => [
      o.id,
      new Date(o.created_at).toLocaleString().replace(/,/g, ''),
      `"${o.cafes?.name || ''}"`,
      `"${o.student_name || ''}"`,
      o.student_phone || '',
      o.payment_method || '',
      o.status || '',
      o.total_amount || 0,
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hosteleats-orders-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // --- COMPUTED METRICS ---
  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase()
    return orders.filter((o) => {
      const matchesStatus = orderStatusFilter === 'ALL' || o.status === orderStatusFilter
      const matchesSearch =
        !q ||
        String(o.id).includes(q) ||
        o.student_name?.toLowerCase().includes(q) ||
        o.student_phone?.includes(q) ||
        o.cafes?.name?.toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [orders, orderSearch, orderStatusFilter])

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase()
    if (!q) return menuItems
    return menuItems.filter(
      (i) => i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q)
    )
  }, [menuItems, menuSearch])

  const totalRevenue = orders
    .filter((o) => o.status !== 'REJECTED')
    .reduce((sum, o) => sum + (o.total_amount || 0), 0)

  const openCafesCount = cafes.filter((c) => c.is_open).length

  // --- LOGIN VIEW ---
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm bg-white rounded-2xl p-6 space-y-4 shadow-xl"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-orange-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">HostelEats Admin</h1>
              <p className="text-xs text-slate-500">Platform Operations Console</p>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <input
              type="email"
              required
              placeholder="Admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          {authError && <p className="text-xs text-red-600 font-medium">{authError}</p>}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition"
          >
            Sign In to Console
          </button>

          <Link
            to="/"
            className="block text-center text-xs text-slate-500 hover:text-slate-900 pt-1"
          >
            ← Back to Student App
          </Link>
        </form>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-14">
      {/* Top Executive Header */}
      <header className="sticky top-0 z-20 bg-slate-900 text-white px-4 py-3.5 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight">HostelEats Admin</h1>
              <Link
                to="/"
                className="text-[11px] text-slate-300 hover:text-orange-400 flex items-center gap-1"
              >
                Student App <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>

          <button
            onClick={() => supabase.auth.signOut()}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-red-600/90 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </header>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5 p-4 pb-2">
        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <IndianRupee className="w-3 h-3 text-emerald-500" /> Revenue
          </div>
          <p className="text-base font-bold text-slate-900 mt-1">₹{totalRevenue}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <ShoppingBag className="w-3 h-3 text-orange-500" /> Orders
          </div>
          <p className="text-base font-bold text-slate-900 mt-1">{orders.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Store className="w-3 h-3 text-blue-500" /> Cafes
          </div>
          <p className="text-base font-bold text-slate-900 mt-1">
            {openCafesCount}
            <span className="text-xs font-normal text-slate-400">/{cafes.length}</span>
          </p>
        </div>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="px-4 py-2 sticky top-[60px] z-10 bg-slate-50/95 backdrop-blur">
        <div className="grid grid-cols-3 bg-slate-200/70 p-1 rounded-xl text-xs font-semibold">
          {[
            { id: 'orders', label: 'Orders', icon: Receipt },
            { id: 'cafes', label: 'Cafes', icon: Store },
            { id: 'menu', label: 'Menus', icon: UtensilsCrossed },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                tab === id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <p className="text-center text-xs text-slate-400 py-8">Syncing platform data...</p>
      )}

      {/* ================= ORDERS TAB ================= */}
      {tab === 'orders' && (
        <div className="px-4 pt-2 space-y-3">
          {/* Search + Status Filter + Export */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search #ID, student, cafe..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <button
              onClick={handleExportCSV}
              className="px-3 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0"
              title="Export filtered orders to CSV"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {['ALL', ...ORDER_STATUSES].map((st) => (
              <button
                key={st}
                onClick={() => setOrderStatusFilter(st)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition ${
                  orderStatusFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {st.replaceAll('_', ' ')}
              </button>
            ))}
          </div>

          {/* Orders List */}
          {filteredOrders.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-10">No matching orders.</p>
          ) : (
            filteredOrders.map((ord) => (
              <div
                key={ord.id}
                className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Order #{ord.id} • {ord.cafes?.name || 'Cafe'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {new Date(ord.created_at).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      STATUS_STYLES[ord.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {ord.status.replaceAll('_', ' ')}
                  </span>
                </div>

                <div className="bg-slate-50 rounded-xl p-2.5 text-xs space-y-1">
                  {Array.isArray(ord.items_json) &&
                    ord.items_json.map((i, idx) => (
                      <div key={idx} className="flex justify-between text-slate-700">
                        <span>
                          {i.qty}x {i.name}
                        </span>
                        <span className="font-semibold">₹{i.price * i.qty}</span>
                      </div>
                    ))}
                  <div className="border-t border-slate-200 pt-1.5 flex justify-between font-bold text-slate-900">
                    <span>Total ({ord.payment_method === 'COD' ? 'Cash' : 'UPI'})</span>
                    <span>₹{ord.total_amount}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <p className="text-slate-600 truncate">
                    <strong>{ord.student_name}</strong> • {ord.student_phone}
                  </p>

                  {/* Admin Status Override */}
                  <select
                    value={ord.status}
                    onChange={(e) => handleOverrideOrderStatus(ord.id, e.target.value)}
                    aria-label="Override order status"
                    className="bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-700"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replaceAll('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                {ord.cooking_instructions && (
                  <p className="text-[11px] bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-2.5 py-1.5">
                    Note: {ord.cooking_instructions}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ================= CAFES TAB ================= */}
      {tab === 'cafes' && (
        <div className="px-4 pt-2 space-y-3">
          <button
            onClick={() => setShowAddCafe((v) => !v)}
            className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            {showAddCafe ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showAddCafe ? 'Close Form' : 'Onboard New Cafe'}
          </button>

          {showAddCafe && (
            <form
              onSubmit={handleAddCafe}
              className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 shadow-xs"
            >
              <input
                type="text"
                required
                placeholder="Cafe Name (e.g. Fast Pizza)"
                value={newCafe.name}
                onChange={(e) => setNewCafe({ ...newCafe, name: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="tel"
                  required
                  placeholder="WhatsApp (9198...)"
                  value={newCafe.phone_whatsapp}
                  onChange={(e) => setNewCafe({ ...newCafe, phone_whatsapp: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  required
                  placeholder="Delivery mins"
                  value={newCafe.delivery_time_mins}
                  onChange={(e) =>
                    setNewCafe({ ...newCafe, delivery_time_mins: e.target.value })
                  }
                  className="border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <input
                type="text"
                placeholder="Tags (comma separated: Pizza, Chinese)"
                value={newCafe.tags}
                onChange={(e) => setNewCafe({ ...newCafe, tags: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
              <label className="w-full border border-dashed border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-600 flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-50">
                <ImagePlus className="w-4 h-4 text-orange-500" />
                <span className="truncate">
                  {newCafeFile ? newCafeFile.name : 'Upload Banner Photo (optional)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setNewCafeFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
              <button
                type="submit"
                disabled={uploadingId === 'new-cafe'}
                className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                {uploadingId === 'new-cafe' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Creating...
                  </>
                ) : (
                  'Create Cafe'
                )}
              </button>
            </form>
          )}

          {/* Cafe Cards with Banner Uploader */}
          {cafes.map((cafe) => {
            const isEditing = editingCafeId === cafe.id
            const isUploading = uploadingId === `banner-${cafe.id}`
            return (
              <div
                key={cafe.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs"
              >
                {/* Banner with 1-Tap Change */}
                <div className="relative h-32 bg-slate-100">
                  <img
                    src={
                      cafe.image_url ||
                      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80'
                    }
                    alt={cafe.name}
                    className="w-full h-full object-cover"
                  />
                  <label className="absolute bottom-2 right-2 bg-slate-900/80 hover:bg-slate-900 text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer backdrop-blur-xs">
                    {isUploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" />
                    )}
                    {isUploading ? 'Uploading...' : 'Change Banner'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleBannerUpload(cafe.id, e)}
                      disabled={isUploading}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="p-3.5 space-y-3">
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editCafeForm.name}
                        onChange={(e) =>
                          setEditCafeForm({ ...editCafeForm, name: e.target.value })
                        }
                        placeholder="Cafe Name"
                        className="w-full border border-orange-400 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="tel"
                          value={editCafeForm.phone_whatsapp}
                          onChange={(e) =>
                            setEditCafeForm({ ...editCafeForm, phone_whatsapp: e.target.value })
                          }
                          placeholder="WhatsApp (91...)"
                          className="border border-orange-400 rounded-lg px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          value={editCafeForm.delivery_time_mins}
                          onChange={(e) =>
                            setEditCafeForm({
                              ...editCafeForm,
                              delivery_time_mins: e.target.value,
                            })
                          }
                          placeholder="Mins"
                          className="border border-orange-400 rounded-lg px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <input
                        type="text"
                        value={editCafeForm.tags}
                        onChange={(e) =>
                          setEditCafeForm({ ...editCafeForm, tags: e.target.value })
                        }
                        placeholder="Tags (comma separated)"
                        className="w-full border border-orange-400 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleSaveCafeEdit(cafe.id)}
                          className="flex-1 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1"
                        >
                          <Save className="w-3.5 h-3.5" /> Save Changes
                        </button>
                        <button
                          onClick={() => setEditingCafeId(null)}
                          className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">{cafe.name}</h3>
                          <p className="text-[11px] text-slate-500">
                            WA: {cafe.phone_whatsapp || 'Not set'} • {cafe.delivery_time_mins}{' '}
                            mins
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {cafe.tags?.join(', ')}
                          </p>
                        </div>

                        <button
                          onClick={() => handleToggleCafeOpen(cafe)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 ${
                            cafe.is_open
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          <Power className="w-3 h-3" /> {cafe.is_open ? 'OPEN' : 'CLOSED'}
                        </button>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => {
                            setSelectedCafeId(String(cafe.id))
                            setTab('menu')
                          }}
                          className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
                        >
                          Manage Menu <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingCafeId(cafe.id)
                            setEditCafeForm({
                              name: cafe.name || '',
                              phone_whatsapp: cafe.phone_whatsapp || '',
                              delivery_time_mins: String(cafe.delivery_time_mins || 25),
                              tags: (cafe.tags || []).join(', '),
                            })
                          }}
                          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                          title="Edit cafe details"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCafe(cafe)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          title="Delete cafe"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ================= MENUS TAB ================= */}
      {tab === 'menu' && (
        <div className="px-4 pt-2 space-y-3">
          {/* Cafe Selector */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Select Cafe Menu
            </label>
            <select
              value={selectedCafeId}
              onChange={(e) => setSelectedCafeId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-900"
            >
              {cafes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Add New Item Form */}
          <form
            onSubmit={handleAddItem}
            className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5"
          >
            <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-orange-500" /> Add Dish to Menu
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Item Name"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="border border-slate-200 rounded-lg px-2.5 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Category"
                value={newItem.category}
                onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                className="border border-slate-200 rounded-lg px-2.5 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                required
                placeholder="Price (₹)"
                value={newItem.price}
                onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                className="border border-slate-200 rounded-lg px-2.5 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => setNewItem({ ...newItem, is_veg: !newItem.is_veg })}
                className={`rounded-lg border text-xs font-bold ${
                  newItem.is_veg
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-red-500 bg-red-50 text-red-700'
                }`}
              >
                {newItem.is_veg ? '● Veg' : '● Non-Veg'}
              </button>
              <label className="border border-dashed border-slate-300 rounded-lg px-2 py-2 text-[11px] text-slate-600 flex items-center justify-center gap-1 cursor-pointer hover:bg-slate-50 truncate">
                <ImagePlus className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                <span className="truncate">{newItemFile ? 'Selected' : 'Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setNewItemFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={uploadingId === 'new-item'}
              className="w-full py-2 bg-slate-900 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5"
            >
              {uploadingId === 'new-item' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading...
                </>
              ) : (
                '+ Add Menu Item'
              )}
            </button>
          </form>

          {/* Search Menu */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter items in this menu..."
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs"
            />
          </div>

          {/* Menu Items List */}
          <div className="space-y-2">
            {filteredMenu.map((item) => {
              const isEditing = editingItemId === item.id
              const isUploading = uploadingId === `item-${item.id}`
              return (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2.5"
                >
                  {/* 1-Tap Photo Uploader */}
                  <label
                    className="relative w-12 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 cursor-pointer group"
                    title="Tap to change photo"
                  >
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Camera className="w-4 h-4" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/45 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                      <Camera className="w-4 h-4 text-white" />
                    </div>
                    {isUploading && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <Loader2 className="w-4 h-4 text-white animate-spin" />
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleItemImageUpload(item, e)}
                      disabled={isUploading}
                      className="hidden"
                    />
                  </label>

                  {isEditing ? (
                    <div className="flex-1 space-y-1.5">
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={editItemForm.name}
                          onChange={(e) =>
                            setEditItemForm({ ...editItemForm, name: e.target.value })
                          }
                          className="flex-1 min-w-0 border border-orange-400 rounded-lg px-2 py-1 text-xs"
                        />
                        <input
                          type="number"
                          value={editItemForm.price}
                          onChange={(e) =>
                            setEditItemForm({ ...editItemForm, price: e.target.value })
                          }
                          className="w-16 border border-orange-400 rounded-lg px-2 py-1 text-xs"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editItemForm.category}
                          onChange={(e) =>
                            setEditItemForm({ ...editItemForm, category: e.target.value })
                          }
                          className="flex-1 min-w-0 border border-orange-400 rounded-lg px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditItemForm({ ...editItemForm, is_veg: !editItemForm.is_veg })
                          }
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                            editItemForm.is_veg
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {editItemForm.is_veg ? 'Veg' : 'Non-Veg'}
                        </button>
                        <button
                          onClick={() => handleSaveItemEdit(item.id)}
                          className="p-1.5 bg-emerald-600 text-white rounded-lg"
                        >
                          <Save className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditingItemId(null)}
                          className="p-1.5 bg-slate-100 text-slate-600 rounded-lg"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              item.is_veg ? 'bg-emerald-600' : 'bg-red-600'
                            }`}
                          />
                          <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {item.category} • ₹{item.price}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleToggleItemStock(item)}
                          className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                            item.is_available
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {item.is_available ? 'In Stock' : 'Out'}
                        </button>
                        <button
                          onClick={() => {
                            setEditingItemId(item.id)
                            setEditItemForm({
                              name: item.name,
                              category: item.category,
                              price: String(item.price),
                              is_veg: item.is_veg,
                            })
                          }}
                          className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-md"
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