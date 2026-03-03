"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import NavBar from "@/components/NavBar";
import BackButton from "@/components/BackButton";
import { ProtectedRoute } from "@/components/RouteGuards";
import api from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { useToast } from "@/hooks/useToast";
import type { CartSummary } from "@/lib/types";
import { useCart } from "@/lib/cart-context";

export default function CartPage() {
  const router = useRouter();
  const { refreshCart: refreshCartCount } = useCart();
  const toast = useToast();
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const loadCart = async () => {
      try {
        const response = await api.get("/cart");
        setCart(response.data);
        setStatus("ready");
      } catch (error) {
        console.error(error);
        setStatus("error");
      }
    };

    loadCart();
  }, []);

  const loadCart = async () => {
    try {
      const response = await api.get("/cart");
      setCart(response.data);
      await refreshCartCount();
      setStatus("ready");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  };

  const handleUpdateQuantity = async (itemId: string, quantity: number) => {
    if (quantity < 1) return;
    try {
      await api.patch(`/cart/items/${itemId}`, { quantity });
      await loadCart();
      toast.success("Quantity updated!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to update quantity.");
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    try {
      await api.delete(`/cart/items/${itemId}`);
      await loadCart();
      toast.success("Item removed from cart");
    } catch (error) {
      console.error(error);
      toast.error("Failed to remove item.");
    }
  };

  const handleCheckout = () => {
    router.push("/checkout");
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen">
        <NavBar />
        <section className="mx-auto w-full max-w-6xl px-6 py-16">
          <p className="text-sm text-black/60">Loading cart...</p>
        </section>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen">
        <NavBar />
        <section className="mx-auto w-full max-w-6xl px-6 py-16">
          <p className="text-sm text-red-600">Failed to load cart. Please sign in.</p>
          <Link href="/login" className="mt-4 inline-block text-sm font-medium underline">
            Sign in
          </Link>
        </section>
      </div>
    );
  }

  const isEmpty = !cart?.items || cart.items.length === 0;

  return (
    <ProtectedRoute>
      <div className="min-h-screen">
        <NavBar />
        <section className="mx-auto w-full max-w-6xl px-6 py-16">
        <div className="mb-6">
          <BackButton />
        </div>
        <h1 className="text-4xl font-semibold">Your Cart</h1>
        
        {isEmpty ? (
          <div className="mt-10">
            <p className="text-sm text-black/60">Your cart is empty.</p>
            <Link
              href="/shop"
              className="mt-4 inline-block rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-black/80"
            >
              Start shopping
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-3">
            {/* Cart Items */}
            <div className="lg:col-span-2">
              <div className="space-y-4">
                {cart.items.map((item) => (
                  <article
                    key={item.id}
                    className="flex gap-4 rounded-2xl border border-black/10 bg-white p-6"
                  >
                    {item.Product.imageUrl ? (
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                        <Image
                          src={`http://localhost:4000${item.Product.imageUrl}`}
                          alt={item.Product.name}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-24 w-24 shrink-0 rounded-lg bg-linear-to-br from-blue-50 to-purple-50" />
                    )}
                    <div className="flex flex-1 flex-col gap-2">
                      <h3 className="font-semibold">{item.Product.name}</h3>
                      <p className="text-sm text-black/60">
                        {item.Product.Category?.name ?? "Product"}
                      </p>
                      <p className="text-sm font-semibold">
                        {formatCurrency(item.unitPrice)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-3">
                      <button
                        onClick={() => handleRemoveItem(item.id)}
                        className="text-sm font-medium text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                      <div className="flex items-center gap-2 rounded-full border border-black/10 px-3 py-1">
                        <button
                          onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          className="text-lg font-semibold disabled:opacity-30"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-sm font-medium">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                          className="text-lg font-semibold"
                        >
                          +
                        </button>
                      </div>
                      <p className="text-sm font-semibold">
                        {formatCurrency(Number(item.unitPrice) * item.quantity)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Cart Summary */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 rounded-2xl border border-black/10 bg-white p-6">
                <h2 className="text-xl font-semibold">Summary</h2>
                <div className="mt-6 space-y-3 border-t border-black/10 pt-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-black/60">Items</span>
                    <span className="font-medium">{cart.totals.items}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-black/60">Subtotal</span>
                    <span className="font-medium">
                      {formatCurrency(cart.totals.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-black/10 pt-3 text-lg font-semibold">
                    <span>Total</span>
                    <span>{formatCurrency(cart.totals.subtotal)}</span>
                  </div>
                </div>
                <button
                  onClick={handleCheckout}
                  className="mt-6 w-full rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-black/80"
                >
                  Proceed to checkout
                </button>
                <Link
                  href="/shop"
                  className="mt-3 block text-center text-sm font-medium text-black/60 hover:underline"
                >
                  Continue shopping
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
    </ProtectedRoute>
  );
}
