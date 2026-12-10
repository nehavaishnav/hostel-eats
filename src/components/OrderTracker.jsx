import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  ChefHat,
  Bike,
  PackageCheck,
  XCircle,
  MessageCircle,
  ArrowLeft,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const STEPS = [
  { key: 'PLACED', label: 'Order Placed', icon: Clock },
  { key: 'ACCEPTED', label: 'Accepted by Cafe', icon: CheckCircle2 },
  { key: 'PREPARING', label: 'Preparing Food', icon: ChefHat },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', icon: Bike },
  { key: 'DELIVERED', label: 'Delivered', icon: PackageCheck },
]

export default function OrderTracker({ orderId, onBack, onClearOrder }) {
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!orderId) return

    async function fetchOrder() {
      setLoading(true)
      const { data } = await supabase
        .from('orders')
        .select('*, cafes(name, phone_whatsapp)')
        .eq('id', orderId)
        .single()
      if (data) setOrder(data)
      setLoading(false)
    }

    fetchOrder()

    // Subscribe to live status updates for this exact order
    const channel = supabase
      .channel(`student-order-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          setOrder((prev) => (prev ? { ...prev, ...payload.new } : payload.new))
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [orderId])

  if (loading) {
    return <p className="text-center text-sm text-gray-400 py-16">Loading live status...</p>
  }

  if (!order) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm text-gray-600">Order not found.</p>
        <button
          onClick={onClearOrder}
          className="px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold"
        >
          Back to Home
        </button>
      </div>
    )
  }

  const currentIdx = STEPS.findIndex((s) => s.key === order.status)
  const isRejected = order.status === 'REJECTED'
  const isDone = order.status === 'DELIVERED' || isRejected

  const waUrl = order.cafes?.phone_whatsapp
    ? `https://wa.me/${order.cafes.phone_whatsapp}?text=${encodeURIComponent(
        `Hi ${order.cafes.name}, checking on my HostelEats Order #${order.id} (${order.hostel_block}, Room${order.room_no}).`
      )}`
    : null

  return (
    <div className="min-h-screen bg-gray-50 pb-10">
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 -ml-2 rounded-full hover:bg-gray-100"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5 text-gray-800" />
        </button>
        <div>
          <h1 className="text-base font-bold text-gray-900">Order #{order.id}</h1>
          <p className="text-xs text-gray-500">{order.cafes?.name || 'Cafe'}</p>
        </div>
      </header>

      <div className="p-4 space-y-4">
        {/* Live Status Card */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5">
          {isRejected ? (
            <div className="text-center py-4 space-y-2">
              <XCircle className="w-12 h-12 text-red-500 mx-auto" />
              <h2 className="text-lg font-bold text-gray-900">Order Rejected</h2>
              <p className="text-xs text-gray-500">
                The cafe couldn&apos;t accept this order right now. Please try another item or cafe.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
                  Live Status
                </span>
                {!isDone && (
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-green-600">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    Updating live
                  </span>
                )}
              </div>

              <div className="space-y-4">
                {STEPS.map((step, idx) => {
                  const Icon = step.icon
                  const completed = idx <= currentIdx
                  const isCurrent = idx === currentIdx
                  return (
                    <div key={step.key} className="flex items-center gap-3.5">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition ${
                          completed
                            ? 'bg-green-500 text-white'
                            : 'bg-gray-100 text-gray-400'
                        } ${isCurrent && !isDone ? 'ring-4 ring-green-100' : ''}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <p
                          className={`text-sm font-bold ${
                            completed ? 'text-gray-900' : 'text-gray-400'
                          }`}
                        >
                          {step.label}
                        </p>
                        {isCurrent && !isDone && (
                          <p className="text-[11px] text-green-600 font-medium">In progress...</p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Order Bill Summary */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2 text-xs">
          <p className="font-bold text-gray-900 text-sm">Order Details</p>
          {Array.isArray(order.items_json) &&
            order.items_json.map((i, idx) => (
              <div key={idx} className="flex justify-between text-gray-700">
                <span>
                  {i.qty}x {i.name}
                </span>
                <span className="font-semibold">₹{i.price * i.qty}</span>
              </div>
            ))}
          <div className="border-t border-gray-100 pt-2 flex justify-between font-bold text-sm text-gray-900">
            <span>Total ({order.payment_method === 'COD' ? 'Cash' : 'UPI'})</span>
            <span>₹{order.total_amount}</span>
          </div>
          <p className="text-gray-500 pt-1">
            Deliver to: {order.hostel_block}, Room {order.room_no}
          </p>
        </div>

        {/* Actions */}
        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" /> Message Cafe on WhatsApp
          </a>
        )}

        {isDone && (
          <button
            onClick={onClearOrder}
            className="w-full py-3 rounded-xl bg-gray-900 text-white font-bold text-sm"
          >
            Place Another Order
          </button>
        )}
      </div>
    </div>
  )
}