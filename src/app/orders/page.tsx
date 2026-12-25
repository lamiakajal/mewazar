"use client";

import ProductImage from "@/components/ui/ProductImage";
import OrderProgress from "@/components/orders/OrderProgress";
import CancelOrder from "@/components/orders/CancelOrder";
import { trackingLink } from "@/lib/tracking";
import type { CourierOption } from "@/lib/settings-types";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Calendar,
  ChevronRight,
  ShoppingBag,
  ArrowLeft,
} from "lucide-react";
import Tr from "@/components/ui/Tr";

interface OrderItem {
  productId: string;
  name: string;
  image: string;
  weight: string;
  price: number;
  quantity: number;
}

interface OrderRecord {
  _id: string;
  orderNumber: string;
  createdAt: string;
  orderStatus: string;
  courier?: string;
  trackingId?: string;
  paymentMethod: string;
  paymentStatus: string;
  cancelRequestedAt?: string;
  refund?: { status: "none" | "requested" | "processed" };
  totalAmount: number;
  items: OrderItem[];
}

export default function OrdersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [couriers, setCouriers] = useState<CourierOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    if (status === "authenticated") {
      fetch("/api/orders")
        .then((res) => res.json())
        .then((data) => {
          if (data.orders) {
            setOrders(data.orders);
          }
          if (data.couriers) setCouriers(data.couriers);
        })
        .catch((err) => console.error("Error fetching orders:", err))
        .finally(() => setLoading(false));
    }
  }, [status, router]);

  if (status === "loading" || loading) {
    return (
      <div className="bg-canvas min-h-[70vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="bg-canvas min-h-[85vh] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header Breadcrumb */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-gold-700 transition mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span><Tr>Back to Store</Tr></span>
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-stone-200 pb-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-heading">
                <Tr>My Order History</Tr>
              </h1>
              <p className="text-xs text-stone-500 mt-1">
                <Tr>Track your organic harvests, invoice receipts, and dispatch progress.</Tr>
              </p>
            </div>
            <div className="text-xs text-stone-500 bg-surface border border-stone-200 px-3.5 py-1.5 rounded-xl self-start sm:self-auto font-medium shadow-xs">
              Account:{" "}
              <strong className="text-stone-800">{session?.user?.email}</strong>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {orders.length === 0 ? (
          <div className="bg-surface rounded-3xl border border-stone-200/80 p-12 text-center shadow-xs space-y-4">
            <div className="w-16 h-16 bg-gold-50 text-gold-700 rounded-full flex items-center justify-center mx-auto">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-stone-800">
                <Tr>No Orders Placed Yet</Tr>
              </h2>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
                <Tr>Explore our pure Sidr honey, Gilgit walnuts, and premium dry fruit collections.</Tr>
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-hover transition shadow-xs"
            >
              <Tr>Start Shopping</Tr> <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          /* Orders List */
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order._id}
                className="bg-surface rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4 hover:border-gold-300 transition"
              >
                {/* Order Top Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-stone-400 font-bold block">
                      <Tr>Order ID</Tr>
                    </span>
                    <span className="text-sm font-extrabold text-heading">
                      {order.orderNumber}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-stone-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" />
                      {new Date(order.createdAt).toLocaleDateString("en-PK", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <span className="capitalize px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gold-50 text-gold-800 border border-gold-200">
                      {order.orderStatus}
                    </span>
                  </div>
                </div>

                <OrderProgress
                  status={order.orderStatus}
                  courier={order.courier}
                  trackingId={order.trackingId}
                  trackingUrl={trackingLink(couriers, order.courier, order.trackingId)}
                />

                <CancelOrder
                  orderNumber={order.orderNumber}
                  orderStatus={order.orderStatus}
                  paymentMethod={order.paymentMethod}
                  paymentStatus={order.paymentStatus}
                  cancelRequested={!!order.cancelRequestedAt}
                  refundStatus={order.refund?.status}
                  onDone={(result) =>
                    setOrders((prev) =>
                      prev.map((o) =>
                        o._id === order._id
                          ? result.status === "cancelled"
                            ? { ...o, orderStatus: "cancelled", refund: o.paymentMethod !== "cod" && o.paymentStatus !== "failed" ? { status: "requested" } : o.refund }
                            : { ...o, cancelRequestedAt: new Date().toISOString() }
                          : o,
                      ),
                    )
                  }
                />

                {/* Items in this Order */}
                <div className="divide-y divide-stone-100">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative w-11 h-11 bg-stone-100 rounded-xl overflow-hidden shrink-0">
                          <ProductImage src={item.image} alt={item.name} sizes="44px" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-stone-800 line-clamp-1">
                            {item.name}
                          </h4>
                          <p className="text-[11px] text-stone-500">
                            Weight: {item.weight} &times; {item.quantity}
                          </p>
                        </div>
                      </div>
                      <div className="text-xs font-extrabold text-stone-800 shrink-0">
                        Rs. {(item.price * item.quantity).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Order Footer Breakdown */}
                <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-stone-500">
                    Payment Method:{" "}
                    <span className="uppercase font-bold text-stone-700">
                      {order.paymentMethod}
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-heading">
                    Total: Rs. {order.totalAmount.toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
