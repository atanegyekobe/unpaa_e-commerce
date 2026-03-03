"use client";

import { useEffect, useState } from "react";
import NavBar from "@/components/NavBar";
import BackButton from "@/components/BackButton";
import { ProtectedRoute } from "@/components/RouteGuards";
import api from "@/lib/api";
import { formatCurrency, formatDateShort } from "@/lib/format";
import { useNotifications } from "@/lib/notification-alert-context";
import type { Order, OrderNotification } from "@/lib/types";

const formatStatus = (value: string) =>
  value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

export default function OrdersPage() {
  const { markAllOrderNotificationsAsRead } = useNotifications();
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderNotifications, setOrderNotifications] = useState<OrderNotification[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );

  useEffect(() => {
    let isActive = true;

    const load = async () => {
      try {
        const [orderResponse, notificationResponse] = await Promise.all([
          api.get("/orders"),
          api.get("/order-notifications"),
        ]);
        if (isActive) {
          const notifications = notificationResponse.data ?? [];
          setOrders(orderResponse.data.orders ?? []);
          setOrderNotifications(notifications);
          setStatus("ready");
          if (notifications.some((note: OrderNotification) => !note.readAt)) {
            await markAllOrderNotificationsAsRead();
          }
        }
      } catch {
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

  return (
    <ProtectedRoute>
      <div className="min-h-screen">
        <NavBar />
        <section className="mx-auto w-full max-w-6xl px-6 py-16">
        <div className="mb-6">
          <BackButton />
        </div>
        <h1 className="text-3xl font-semibold">Your orders</h1>
        <p className="mt-2 text-sm text-black/60">
          Track the latest shipments and manage returns.
        </p>
        {orderNotifications.length > 0 && (
          <div className="mt-6 rounded-2xl border border-black/10 bg-white p-5">
            <h2 className="text-lg font-semibold">Order updates</h2>
            <p className="mt-1 text-sm text-black/60">
              Latest status notifications for your orders.
            </p>
            <div className="mt-4 divide-y divide-black/5">
              {orderNotifications.slice(0, 5).map((notification) => (
                <div key={notification.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">
                        {notification.subject}
                      </p>
                      <p className="mt-1 text-xs text-black/60">
                        {notification.content}
                      </p>
                    </div>
                    <div className="text-right text-xs text-black/50">
                      {formatDateShort(notification.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="mt-8 grid gap-4">
          {orders.length > 0 ? (
            orders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-black/10 bg-white p-5 md:flex-row md:items-center"
              >
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-black/50">
                    {`Order ${order.id.slice(0, 8)}`}
                  </p>
                  <p className="mt-1 text-lg font-semibold">
                    {formatDateShort(order.createdAt)}
                  </p>
                </div>
                <div className="text-sm text-black/60">
                  {formatCurrency(order.total, order.currency)}
                </div>
                <span className="rounded-full border border-black/10 px-3 py-1 text-xs font-semibold">
                  {formatStatus(order.status)}
                </span>
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-black/15 bg-white p-6 text-sm text-black/60">
              {status === "error"
                ? "Sign in to view your orders."
                : "Loading orders..."}
            </div>
          )}
        </div>
      </section>
    </div>
    </ProtectedRoute>
  );
}
