"use client";

import Link from "next/link";
import Image from "next/image";

type ProductCardProps = {
  id: string;
  slug: string;
  name: string;
  price: string;
  compareAtPrice?: string;
  tag: string;
  accent: string;
  imageUrl?: string | null;
  stock?: number;
  onAddToCart?: (productId: string) => void;
};

const toNumericPrice = (value: string) => Number(value.replace(/[^\d.-]/g, ""));

export default function ProductCard({ id, slug, name, price, compareAtPrice, tag, accent, imageUrl, stock = 0, onAddToCart }: ProductCardProps) {
  const isOutOfStock = stock <= 0;
  const currentPrice = toNumericPrice(price);
  const originalPrice = compareAtPrice ? toNumericPrice(compareAtPrice) : null;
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

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isOutOfStock && onAddToCart) {
      onAddToCart(id);
    }
  };

  return (
    <Link href={`/shop/${slug}`}>
      <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-black/10 bg-white hover:shadow-xl transition-shadow duration-300 cursor-pointer">
        {imageUrl ? (
          <div className="relative h-44 overflow-hidden bg-gray-100">
            <Image
              src={`http://localhost:4000${imageUrl}`}
              alt={name}
              fill
              unoptimized
              className="object-cover transition duration-500 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
            />
          </div>
        ) : (
          <div className={`h-44 ${accent} transition duration-500 group-hover:scale-[1.02]`} />
        )}
        <div className="flex flex-1 flex-col gap-3 p-6">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-black/60">
            {tag}
          </span>
          <h3 className="text-xl font-semibold">{name}</h3>
          {hasPriceChange ? (
            <div>
              <p className="text-sm text-black/40 line-through">{compareAtPrice}</p>
              <p className="text-lg font-semibold text-black/80">{price}</p>
              <p className={`text-xs font-semibold ${isDiscount ? "text-green-600" : "text-amber-600"}`}>
                {isDiscount ? `${percentChange}% OFF` : `${percentChange}% INCREASE`}
              </p>
            </div>
          ) : (
            <p className="text-lg font-semibold text-black/80">{price}</p>
          )}
          {isOutOfStock && (
            <div className="text-sm font-semibold text-red-600 bg-red-50 rounded-lg px-3 py-2 text-center">
              Out of Stock
            </div>
          )}
          {!isOutOfStock && stock > 0 && stock <= 5 && (
            <div className="text-xs font-semibold text-orange-600 bg-orange-50 rounded-lg px-3 py-1 text-center">
              Only {stock} left
            </div>
          )}
          <div className="mt-auto flex flex-col gap-2">
            <button 
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                isOutOfStock
                  ? "border-gray-300 bg-gray-100 text-gray-500 cursor-not-allowed"
                  : "border-black/15 hover:border-black/30 hover:bg-black hover:text-white"
              }`}
            >
              {isOutOfStock ? "Out of Stock" : "Add to cart"}
            </button>
            <span className="text-center text-xs text-gray-500">or click to view details</span>
          </div>
        </div>
      </article>
    </Link>
  );
}
