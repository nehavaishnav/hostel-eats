import { useState } from 'react'
import { X, CheckCircle2, MessageCircle, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'

// Customize these to match your actual college hostel blocks
const HOSTEL_BLOCKS = [
  'Boys Hostel 1',
  'Boys Hostel 2',
  'Girls Hostel 1',
  'Girls Hostel 2',
  'Main Gate',
]

export default function CheckoutDrawer({ cafe, cart, onClose, onOrderComplete }) {
  const savedProfile = JSON.parse(localStorage.getItem('hostel_eats_profile') || '{}')

  const [studentName, setStudentName] = useState(savedProfile.studentName || '')
  const [studentPhone, setStudentPhone] = useState(savedProfile.studentPhone || '')
  const [hostelBlock, setHostelBlock] = useState(savedProfile.hostelBlock || HOSTEL_BLOCKS[0])
  const [roomNo, setRoomNo] = useState(savedProfile.roomNo || '')
  const [paymentMethod, setPaymentMethod] = useState('UPI_ON_DELIVERY')

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [placedOrder, setPlacedOrder] = useState(null)

  const cartEntries = Object.values(cart)
  const totalAmount = cartEntries.reduce(
    (sum, entry) => sum + entry.item.price * entry.qty,
    0
  )

  function buildWhatsAppUrl(orderId) {
    const itemsList = cartEntries
      .map((e) => `• ${e.qty}x ${e.item.name} (₹${e.item.price * e.qty})`)
      .join('\n')

    const paymentLabel =
      paymentMethod === 'UPI_ON_DELIVERY' ? 'UPI on Delivery' : 'Cash on Delivery'

    const message = [
      `*New Order #${orderId}* — ${cafe.name}`,
      '',
      itemsList,
      '',
      `*Total:* ₹${totalAmount} (${paymentLabel})`,
      `*Deliver to:* ${hostelBlock}, Room ${roomNo}`,
      `*Student:* ${studentName} (${studentPhone})`,
    ].join('\n')

    return `https://wa.me/${cafe.phone_whatsapp}?text=${encodeURIComponent(message)}`
  }

  async function handlePlaceOrder(e) {
    e.preventDefault()
    setErrorMsg('')
    setSubmitting(true)

    // Save student info for next order
    localStorage.setItem(
      'hostel_eats_profile',
      JSON.stringify({ studentName, studentPhone, hostelBlock, roomNo })
    )

    const itemsPayload = cartEntries.map((entry) => ({
      id: entry.item.id,
      name: entry.item.name,
      price: entry.item.price,
      qty: entry.qty,
    }))

    const { data, error } = await supabase
      .from('orders')
      .insert([
        {
          cafe_id: cafe.id,
          student_name: studentName.trim(),
          student_phone: studentPhone.trim(),
          hostel_block: hostelBlock,
          room_no: roomNo.trim(),
          items_json: itemsPayload,
          total_amount: totalAmount,
          payment_method: paymentMethod,
          status: 'PLACED',
        },
      ])
      .select()
      .single()

    setSubmitting(false)

    if (error) {
      setErrorMsg('Could not place order. Please check your connection and try again.')
      console.error(error)
      return
    }

    const waUrl = buildWhatsAppUrl(data.id)
    setPlacedOrder({ id: data.id, waUrl })
    window.open(waUrl, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center">
      <div className="w-full max-w-md bg-white rounded-t-3xl max-h-[90vh] overflow-y-auto p-5 animate-in slide-in-from-bottom">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">
            {placedOrder ? 'Order Confirmed!' : 'Checkout'}
          </h2>
          <button
            onClick={placedOrder ? onOrderComplete : onClose}
            className="p-1.5 rounded-full hover:bg-gray-100"
            aria-label="Close checkout"
          >
            <X onClick={() => (placedOrder ? onOrderComplete(placedOrder.id) : onClose())}
            className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Receipt View (After Order Saved) */}
        {placedOrder ? (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="w-14 h-14 text-green-500 mx-auto" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Order ID #{placedOrder.id}
              </p>
              <h3 className="text-xl font-bold text-gray-900 mt-1">{cafe.name}</h3>
              <p className="text-sm text-gray-500 mt-1">
                Tap below to send your order details on WhatsApp so the cafe starts preparing it.
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-3.5 text-left text-sm space-y-1">
              {cartEntries.map((e) => (
                <div key={e.item.id} className="flex justify-between text-gray-700">
                  <span>
                    {e.qty}x {e.item.name}
                  </span>
                  <span className="font-medium">₹{e.item.price * e.qty}</span>
                </div>
              ))}
              <div className="border-t border-gray-200 pt-2 mt-2 flex justify-between font-bold text-gray-900">
                <span>Total (₹0 Delivery)</span>
                <span>₹{totalAmount}</span>
              </div>
            </div>

            <a
              href={placedOrder.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              <MessageCircle className="w-5 h-5" />
              Send Order on WhatsApp
            </a>

            <button
            onClick={() => onOrderComplete(placedOrder.id)}
              className="w-full py-2.5 text-sm font-semibold text-gray-500 hover:text-gray-800"
            >
              Back to Home
            </button>
          </div>
        ) : (
          /* Checkout Form */
          <form onSubmit={handlePlaceOrder} className="mt-4 space-y-4">
            {/* Mini Order Summary */}
            <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 text-xs">
              {cartEntries.map((e) => (
                <div key={e.item.id} className="flex justify-between text-gray-700">
                  <span>
                    {e.qty}x {e.item.name}
                  </span>
                  <span className="font-semibold">₹{e.item.price * e.qty}</span>
                </div>
              ))}
              <div className="border-t border-gray-200 pt-1.5 flex justify-between text-sm font-bold text-gray-900">
                <span>To Pay</span>
                <span>₹{totalAmount}</span>
              </div>
            </div>

            {/* Hostel & Room */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Hostel / Block
                </label>
                <select
                  value={hostelBlock}
                  onChange={(e) => setHostelBlock(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-orange-500"
                >
                  {HOSTEL_BLOCKS.map((block) => (
                    <option key={block} value={block}>
                      {block}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Room No.
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 204"
                  value={roomNo}
                  onChange={(e) => setRoomNo(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            {/* Student Name & Phone */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Neha"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  pattern="[0-9]{10}"
                  placeholder="10-digit mobile"
                  value={studentPhone}
                  onChange={(e) => setStudentPhone(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Pay Directly to Cafe
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'UPI_ON_DELIVERY', label: 'UPI on Delivery' },
                  { id: 'COD', label: 'Cash on Delivery' },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.id}
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition ${
                      paymentMethod === opt.id
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-gray-200 text-gray-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && <p className="text-xs text-red-600 font-medium">{errorMsg}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-gray-900 hover:bg-gray-800 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Placing Order...
                </>
              ) : (
                `Place Order • ₹${totalAmount}`
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}