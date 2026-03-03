"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/useToast";
import { useNotifications } from "@/lib/notification-alert-context";
import NotificationBadge from "@/components/NotificationBadge";
import NotificationBell from "@/components/NotificationBell";
import OrderNotificationMenu from "@/components/OrderNotificationMenu";

export default function NavBar() {
  const router = useRouter();
  const { cartCount } = useCart();
  const { user, logout } = useAuth();
  const toast = useToast();
  const { unreadMessages, unreadOrderNotifications } = useNotifications();

  const handleLogout = () => {
    logout();
    toast.success("Signed out successfully!");
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/70 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-xl font-semibold tracking-wide">
          EllYs Supply
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          <Link href="/shop">Shop</Link>
          {user && (
            <>
              <Link href="/account/orders" className="relative">
                Orders
                <NotificationBadge count={unreadOrderNotifications} size="sm" />
              </Link>
              <Link href="/account/support" className="relative">
                Support
                <NotificationBadge count={unreadMessages} size="sm" />
              </Link>
            </>
          )}
          {!user && <Link href="/support">Notification</Link>}
          {user?.role === "admin" && <Link href="/admin">Admin</Link>}
        </nav>
        <div className="flex items-center gap-3">
          {user && (
            <>
              <OrderNotificationMenu />
              <NotificationBell />
            </>
          )}
          <Link
            href="/cart"
            className="relative rounded-full border border-black/10 p-2 transition hover:border-black/20"
            title="Cart"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black text-xs font-semibold text-white">
                {cartCount}
              </span>
            )}
          </Link>
          {user ? (
            <>
              <div className="hidden text-sm md:block">
                <span className="text-black/60">Hi, </span>
                <span className="font-medium">{user.name.split(" ")[0]}</span>
              </div>
              <button
                onClick={handleLogout}
                className="rounded-full border border-black/10 px-4 py-2 text-sm font-medium transition hover:border-black/20 hover:bg-black hover:text-white"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full border border-black/10 px-4 py-2 text-sm font-medium transition hover:border-black/20"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-black px-4 py-2 text-sm font-medium text-white transition hover:bg-black/80"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
