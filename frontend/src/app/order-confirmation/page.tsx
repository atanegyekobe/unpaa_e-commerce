"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import NavBar from "@/components/NavBar";
import BackButton from "@/components/BackButton";
import { ProtectedRoute } from "@/components/RouteGuards";
import api from "@/lib/api";
import { formatCurrency, formatDateShort } from "@/lib/format";
import type { Order } from "@/lib/types";

function OrderConfirmationContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("id");
  const [order, setOrder] = useState<Order | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const loadOrder = async () => {
      if (!orderId) {
        setStatus("error");
        return;
      }

      try {
        const response = await api.get(`/orders/${orderId}`);
        setOrder(response.data.order);
        setStatus("ready");
      } catch (error) {
        console.error(error);
        setStatus("error");
      }
    };

    loadOrder();
  }, [orderId]);

  if (status === "loading") {
    return (
      <div className="min-h-screen">
        <NavBar />
        <section className="mx-auto w-full max-w-2xl px-6 py-16">
          <p className="text-sm text-black/60">Loading order details...</p>
        </section>
      </div>
    );
  }

  if (status === "error" || !order) {
    return (
      <div className="min-h-screen">
        <NavBar />
        <section className="mx-auto w-full max-w-2xl px-6 py-16">
          <p className="text-sm text-red-600">Order not found.</p>
          <Link
            href="/shop"
            className="mt-4 inline-block text-sm font-medium underline"
          >
            Continue shopping
          </Link>
        </section>
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen">
        <NavBar />
        <section className="mx-auto w-full max-w-2xl px-6 py-16">
        <div className="mb-6">
          <BackButton />
        </div>
        <div className="rounded-2xl border border-black/10 bg-white p-8">
          {/* Success Icon */}
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <svg
              className="h-8 w-8 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <h1 className="mt-6 text-3xl font-semibold">Order Confirmed!</h1>
          <p className="mt-3 text-sm text-black/60">
            Thank you for your order. We&apos;ve received your order and will process it shortly.
          </p>

          {/* Order Details */}
          <div className="mt-8 space-y-4 border-t border-black/10 pt-8">
            <div className="flex justify-between text-sm">
              <span className="text-black/60">Order ID</span>
              <span className="font-mono font-medium">{order.id?.toString().slice(0, 8) ?? orderId}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-black/60">Order Date</span>
              <span className="font-medium">{formatDateShort(order.createdAt)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-black/60">Status</span>
              <span className="font-medium capitalize">{order.status}</span>
            </div>
            <div className="flex justify-between border-t border-black/10 pt-4 text-lg font-semibold">
              <span>Total</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex gap-3">
            <Link
              href="/account/orders"
              className="flex-1 rounded-full border border-black/15 px-6 py-3 text-center text-sm font-semibold transition hover:border-black/30"
            >
              View Orders
            </Link>
            <Link
              href="/shop"
              className="flex-1 rounded-full bg-black px-6 py-3 text-center text-sm font-semibold text-white transition hover:bg-black/80"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </section>
    </div>
    </ProtectedRoute>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen">
        <NavBar />
        <section className="mx-auto w-full max-w-2xl px-6 py-16">
          <p className="text-sm text-black/60">Loading...</p>
        </section>
      </div>
    }>
      <OrderConfirmationContent />
    </Suspense>
  );
}
