"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import NavBar from "@/components/NavBar";
import BackButton from "@/components/BackButton";
import api from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/lib/cart-context";
import { useToast } from "@/hooks/useToast";
import type { Product } from "@/lib/types";

export default function ProductDetailPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;
  const { refreshCart } = useCart();
  const toast = useToast();
  
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    const loadProduct = async () => {
      try {
        setLoading(true);
        const response = await api.get("/products");
        const products = response.data.products ?? [];
        const found = products.find((p: Product) => p.slug === slug);
        
        if (found) {
          setProduct(found);
        } else {
          setError("Product not found");
        }
      } catch {
        setError("Failed to load product");
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [slug]);

  const handleAddToCart = async () => {
    if (!product) return;

    setAddingToCart(true);
    try {
      await api.post("/cart/items", { 
        productId: product.id, 
        quantity 
      });
      await refreshCart();
      toast.success(`Added ${quantity} ${product.name} to cart!`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to add to cart";
      toast.error(message);
    } finally {
      setAddingToCart(false);
    }
  };

  const isOutOfStock = product ? product.stock <= 0 : false;
  const maxQuantity = product ? Math.min(product.stock, 10) : 1;
  const currentPrice = Number(product?.price ?? 0);
  const originalPrice = product?.compareAtPrice
    ? Number(product.compareAtPrice)
    : null;
  const hasPriceChange =
    originalPrice !== null &&
    Number.isFinite(originalPrice) &&
    originalPrice > 0 &&
    Number.isFinite(currentPrice) &&
    Math.abs(originalPrice - currentPrice) > 0.001;
  const isDiscount = hasPriceChange && originalPrice! > currentPrice;
  const percentChange = hasPriceChange
    ? Math.round((Math.abs(currentPrice - originalPrice!) / originalPrice!) * 100)
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen">
        <NavBar />
        <div className="flex items-center justify-center py-20">
          <p className="text-gray-600">Loading product...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen">
        <NavBar />
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <p className="text-red-600 text-lg font-semibold">{error || "Product not found"}</p>
          <button
            onClick={() => router.push("/shop")}
            className="rounded-full border border-black/15 px-6 py-2 text-sm font-semibold hover:bg-black hover:text-white transition"
          >
            Back to Shop
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <NavBar />
      
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Back Button */}
        <div className="mb-6">
          <BackButton />
        </div>
        
        {/* Breadcrumb */}
        <div className="mb-8 flex items-center gap-2 text-sm text-gray-600">
          <button onClick={() => router.push("/shop")} className="hover:text-black">
            Shop
          </button>
          <span>/</span>
          <span className="text-black font-medium">{product.name}</span>
        </div>

        <div className="grid md:grid-cols-2 gap-12">
          {/* Product Image */}
          <div className="bg-white rounded-3xl overflow-hidden border border-black/10 shadow-lg">
            {product.imageUrl ? (
              <div className="relative w-full h-125">
                <Image
                  src={`http://localhost:4000${product.imageUrl}`}
                  alt={product.name}
                  fill
                  unoptimized
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  priority
                />
              </div>
            ) : (
              <div className="w-full h-125 bg-linear-to-br from-gray-100 via-gray-200 to-gray-300 flex items-center justify-center">
                <p className="text-gray-400 text-lg">No image available</p>
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="flex flex-col">
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-black/50">
              {product.Category?.name ?? "Product"}
            </span>
            
            <h1 className="mt-3 text-4xl font-bold">{product.name}</h1>
            
            <div className="mt-4">
              {hasPriceChange ? (
                <>
                  <p className="text-lg text-black/40 line-through">
                    {formatCurrency(originalPrice!)}
                  </p>
                  <p className="text-3xl font-bold text-black/80">
                    {formatCurrency(product.price)}
                  </p>
                  <p className={`mt-1 text-sm font-semibold ${isDiscount ? "text-green-600" : "text-amber-600"}`}>
                    {isDiscount
                      ? `${percentChange}% decrease`
                      : `${percentChange}% increase`}
                  </p>
                </>
              ) : (
                <p className="text-3xl font-bold text-black/80">
                  {formatCurrency(product.price)}
                </p>
              )}
            </div>

            {/* Stock Status */}
            <div className="mt-6">
              {isOutOfStock ? (
                <div className="inline-block bg-red-50 text-red-700 px-4 py-2 rounded-lg font-semibold">
                  Out of Stock
                </div>
              ) : product.stock <= 5 ? (
                <div className="inline-block bg-orange-50 text-orange-700 px-4 py-2 rounded-lg font-semibold">
                  Only {product.stock} left in stock!
                </div>
              ) : (
                <div className="inline-block bg-green-50 text-green-700 px-4 py-2 rounded-lg font-semibold">
                  In Stock
                </div>
              )}
            </div>

            {/* Description */}
            {product.description && (
              <div className="mt-8">
                <h2 className="text-lg font-semibold mb-3">About this product</h2>
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {product.description}
                </p>
              </div>
            )}

            {/* Product Details */}
            <div className="mt-8 border-t border-gray-200 pt-6">
              <h2 className="text-lg font-semibold mb-4">Product Details</h2>
              <dl className="space-y-3 text-sm">
                {product.sku && (
                  <>
                    <dt className="inline font-medium text-gray-900">SKU:</dt>
                    <dd className="inline ml-2 text-gray-600">{product.sku}</dd>
                    <br />
                  </>
                )}
                <dt className="inline font-medium text-gray-900">Availability:</dt>
                <dd className="inline ml-2 text-gray-600">
                  {product.stock > 0 ? `${product.stock} units` : "Out of stock"}
                </dd>
                <br />
                <dt className="inline font-medium text-gray-900">Category:</dt>
                <dd className="inline ml-2 text-gray-600">
                  {product.Category?.name ?? "Uncategorized"}
                </dd>
              </dl>
            </div>

            {/* Add to Cart Section */}
            <div className="mt-auto pt-8 border-t border-gray-200">
              {!isOutOfStock && (
                <div className="flex items-center gap-4 mb-4">
                  <label className="text-sm font-semibold">Quantity:</label>
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  >
                    {Array.from({ length: maxQuantity }, (_, i) => i + 1).map((num) => (
                      <option key={num} value={num}>
                        {num}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleAddToCart}
                  disabled={isOutOfStock || addingToCart}
                  className={`flex-1 rounded-full px-8 py-4 text-base font-semibold transition ${
                    isOutOfStock
                      ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                      : "bg-black text-white hover:bg-black/80"
                  }`}
                >
                  {addingToCart ? "Adding..." : isOutOfStock ? "Out of Stock" : "Add to Cart"}
                </button>
                
                <button
                  onClick={() => router.push("/shop")}
                  className="rounded-full border border-black/15 px-6 py-4 text-base font-semibold hover:border-black/30 hover:bg-gray-50 transition"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products Section (Optional placeholder) */}
        <div className="mt-20">
          <h2 className="text-2xl font-bold mb-6">You may also like</h2>
          <p className="text-gray-500 text-sm">
            Browse more products in the <button onClick={() => router.push("/shop")} className="text-blue-600 hover:underline">shop</button>
          </p>
        </div>
      </div>
    </div>
  );
}
