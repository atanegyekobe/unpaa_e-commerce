"use client";

import { useEffect, useState } from "react";
import NavBar from "@/components/NavBar";
import ProductCard from "@/components/ProductCard";
import api from "@/lib/api";
import { accentForCategory, formatCurrency } from "@/lib/format";
import type { Product, Category } from "@/lib/types";
import { useCart } from "@/lib/cart-context";
import { useToast } from "@/hooks/useToast";

export default function ShopPage() {
  const { refreshCart } = useCart();
  const toast = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );

  const handleAddToCart = async (productId: string) => {
    try {
      await api.post("/cart/items", { productId, quantity: 1 });
      await refreshCart();
      toast.success("Added to cart!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to add to cart. Please sign in.");
    }
  };

  useEffect(() => {
    let isActive = true;

    const load = async () => {
      try {
        const [productsRes, categoriesRes] = await Promise.all([
          api.get("/products"),
          api.get("/categories"),
        ]);
        if (isActive) {
          setProducts(productsRes.data.products ?? []);
          setCategories(categoriesRes.data.categories ?? []);
          setStatus("ready");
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

  const filteredProducts = selectedCategory
    ? products.filter((p) => p.CategoryId === selectedCategory)
    : products;

  return (
    <div className="min-h-screen">
      <NavBar />
      <section className="mx-auto w-full max-w-7xl px-6 py-16">
        <div className="mb-8">
          <h1 className="text-4xl font-semibold">Shop the latest drops.</h1>
          <p className="mt-3 max-w-2xl text-sm text-black/60">
            Explore curated collections, limited runs, and ready-to-ship bundles.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-5">
          {/* Category Sidebar */}
          <aside className="lg:col-span-1">
            <div className="sticky top-20 rounded-2xl border border-black/10 bg-white p-6">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-black/60 mb-4">
                Categories
              </h2>
              <nav className="space-y-2 flex flex-col">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className={`text-left rounded-lg px-3 py-2 text-sm transition ${
                    selectedCategory === null
                      ? "bg-black text-white font-semibold"
                      : "text-black/60 hover:bg-black/5"
                  }`}
                >
                  All Products
                </button>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`text-left rounded-lg px-3 py-2 text-sm transition ${
                      selectedCategory === category.id
                        ? "bg-black text-white font-semibold"
                        : "text-black/60 hover:bg-black/5"
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </nav>
              <div className="mt-6 border-t border-black/10 pt-4">
                <p className="text-xs text-black/50">
                  {filteredProducts.length} product{filteredProducts.length !== 1 ? "s" : ""} found
                </p>
              </div>
            </div>
          </aside>

          {/* Products Grid */}
          <div className="lg:col-span-4">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.length > 0
                ? filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      id={product.id}
                      slug={product.slug}
                      name={product.name}
                      price={formatCurrency(product.price)}
                      compareAtPrice={
                        product.compareAtPrice
                          ? formatCurrency(product.compareAtPrice)
                          : undefined
                      }
                      tag={product.Category?.name ?? "Collection"}
                      accent={accentForCategory(product.Category?.slug)}
                      imageUrl={product.imageUrl}
                      stock={product.stock}
                      onAddToCart={handleAddToCart}
                    />
                  ))
                : (
                    <div className="col-span-full text-sm text-black/60 py-12 text-center">
                      {status === "error"
                        ? "Unable to load products."
                        : status === "loading"
                        ? "Loading products..."
                        : "No products found in this category."}
                    </div>
                  )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
