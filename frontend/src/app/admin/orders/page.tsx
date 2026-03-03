"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import api from "@/lib/api";
import { formatCurrency, formatDateShort } from "@/lib/format";
import type { Order } from "@/lib/types";
import { useToast } from "@/hooks/useToast";

const formatStatus = (value: string) =>
  value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const statusOptions = [
  "pending",
  "paid",
  "processing",
  "delivery_pickup",
  "fulfilled",
  "cancelled",
] as const;

type OrderStatus = (typeof statusOptions)[number];

export default function AdminOrdersPage() {
  const toast = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );

  useEffect(() => {
    let isActive = true;

    const load = async () => {
      try {
        const response = await api.get("/orders");
        console.log("Orders response:", response.data);
        if (isActive) {
          setOrders(response.data.orders ?? []);
          setStatus("ready");
        }
      } catch (error) {
        console.error("Failed to load orders:", error);
        if (isActive) {
          setStatus("error");
        }
      }
    };

    load();

    return () => {
      isActive = false;
    };
  }, []);

  const updateOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      const response = await api.patch(`/orders/${orderId}/status`, {
        status: nextStatus,
      });

      const updated = response.data?.order;
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? { ...order, status: updated?.status ?? nextStatus }
            : order
        )
      );

      toast.success(`Order updated to ${formatStatus(nextStatus)}.`);
    } catch {
      toast.error("Failed to update order status.");
    }
  };

  return (
    <AdminShell title="Orders">
      <p className="text-sm text-black/60">
        Track fulfillment status and customer shipping activity.
      </p>
      <div className="mt-6 grid gap-4">
        {orders.length > 0 ? (
          orders.map((order) => (
            <div
              key={order.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-white p-5 md:flex-row md:items-center"
            >
              <div className="flex-1">
                <p className="text-xs uppercase tracking-[0.2em] text-black/50">
                  {`Order ${order.id.slice(0, 8)}`}
                </p>
                <p className="mt-1 text-lg font-semibold">
                  {formatDateShort(order.createdAt)}
                </p>
                <p className="text-xs text-black/50 mt-1">
                  {new Date(order.createdAt).toLocaleString()}
                </p>
                
                {/* Customer Information */}
                {order.User && (
                  <div className="mt-3 rounded-lg bg-black/5 p-3">
                    <p className="text-xs font-semibold text-black/70">Customer</p>
                    <p className="mt-1 text-sm font-medium">{order.User.name}</p>
                    <p className="text-xs text-black/60">{order.User.email}</p>
                    {order.User.phone && (
                      <p className="text-xs text-black/60">{order.User.phone}</p>
                    )}
                    <Link
                      href={`/admin/customers/${order.UserId}`}
                      className="mt-2 inline-block text-xs font-semibold text-blue-600 hover:text-blue-700 underline"
                    >
                      View Profile →
                    </Link>
                  </div>
                )}
              </div>
              
              <div className="text-sm text-black/60">
                {formatCurrency(order.total, order.currency)}
              </div>
              
              <div className="flex flex-col items-start gap-2 md:items-end">
                <span className="rounded-full border border-black/10 px-3 py-1 text-xs font-semibold">
                  {formatStatus(order.status)}
                </span>
                <select
                  value={order.status}
                  onChange={(event) =>
                    updateOrderStatus(order.id, event.target.value as OrderStatus)
                  }
                  className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold"
                >
                  {statusOptions.map((option) => (
                    <option key={option} value={option}>
                      {formatStatus(option)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white p-6 text-sm text-black/60">
            {status === "error"
              ? "Login as admin to load orders."
              : "Loading orders..."}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
