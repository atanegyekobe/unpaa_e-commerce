"use client";

import { useState } from "react";
import api from "@/lib/api";
import { useToast } from "@/hooks/useToast";
import type { ProductVariant } from "@/lib/types";

interface VariantManagerProps {
  productId: string;
  variants: ProductVariant[];
  parentPrice: number;
  onVariantsChange: (variants: ProductVariant[]) => void;
}

interface VariantFormState {
  attributes: Record<string, string | number>;
  sku: string;
  price: string;
  stock: string;
  useParentPrice: boolean;
}

export default function VariantManager({
  productId,
  variants,
  parentPrice,
  onVariantsChange,
}: VariantManagerProps) {
  const toast = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attributeKeys, setAttributeKeys] = useState<string[]>([
    "size",
    "color",
  ]);
  const [newKeyValue, setNewKeyValue] = useState("");
  const [formState, setFormState] = useState<VariantFormState>({
    attributes: { size: "", color: "" },
    sku: "",
    price: "",
    stock: "0",
    useParentPrice: true,
  });

  const resetForm = () => {
    setFormState({
      attributes: { size: "", color: "" },
      sku: "",
      price: "",
      stock: "0",
      useParentPrice: true,
    });
    setEditingId(null);
    setNewKeyValue("");
  };

  const openCreate = () => {
    resetForm();
    setIsOpen(true);
  };

  const openEdit = (variant: ProductVariant) => {
    const keys = Object.keys(variant.attributes || {});
    setAttributeKeys(keys.length > 0 ? keys : ["size", "color"]);
    setFormState({
      attributes: variant.attributes || {},
      sku: variant.sku || "",
      price: variant.price ? String(variant.price) : String(parentPrice),
      stock: String(variant.stock || 0),
      useParentPrice: !variant.price,
    });
    setEditingId(variant.id);
    setIsOpen(true);
  };

  const addAttributeKey = () => {
    if (newKeyValue && !attributeKeys.includes(newKeyValue)) {
      setAttributeKeys([...attributeKeys, newKeyValue]);
      setFormState((prev) => ({
        ...prev,
        attributes: { ...prev.attributes, [newKeyValue]: "" },
      }));
      setNewKeyValue("");
    }
  };

  const removeAttributeKey = (key: string) => {
    setAttributeKeys(attributeKeys.filter((k) => k !== key));
    const newAttrs = { ...formState.attributes };
    delete newAttrs[key];
    setFormState((prev) => ({
      ...prev,
      attributes: newAttrs,
    }));
  };

  const handleAttributeChange = (key: string, value: string) => {
    setFormState((prev) => ({
      ...prev,
      attributes: { ...prev.attributes, [key]: value },
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    // Validate attributes
    const hasEmptyAttribute = Object.values(formState.attributes).some(
      (v) => !v
    );
    if (hasEmptyAttribute) {
      toast.warning("All attribute fields must be filled.");
      setIsSubmitting(false);
      return;
    }

    const payload = {
      attributes: formState.attributes,
      sku: formState.sku || null,
      price: formState.useParentPrice ? null : parseFloat(formState.price) || null,
      stock: parseInt(formState.stock) || 0,
    };

    try {
      if (editingId) {
        await api.patch(`/products/${productId}/variants/${editingId}`, payload);
        toast.success("Variant updated successfully!");
      } else {
        await api.post(`/products/${productId}/variants`, payload);
        toast.success("Variant created successfully!");
      }
      setIsOpen(false);
      resetForm();
      // Reload variants
      const response = await api.get(`/products/${productId}`);
      onVariantsChange(response.data.product.ProductVariants || []);
    } catch {
      toast.error("Unable to save variant.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (variantId: string) => {
    if (
      !window.confirm(
        "Delete this variant? This action cannot be undone."
      )
    ) {
      return;
    }

    try {
      await api.delete(`/products/${productId}/variants/${variantId}`);
      toast.success("Variant deleted successfully!");
      onVariantsChange(variants.filter((v) => v.id !== variantId));
    } catch {
      toast.error("Unable to delete variant.");
    }
  };

  const getVariantLabel = (variant: ProductVariant) => {
    return Object.entries(variant.attributes || {})
      .map(([key, value]) => `${key}: ${value}`)
      .join(" | ");
  };

  return (
    <div className="rounded-2xl border border-black/10 bg-white p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/60">
            Product Variants
          </p>
          <p className="text-xs text-black/50">
            Create size/color variations of this product with unique pricing and stock.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="rounded-full bg-black px-4 py-2 text-xs font-semibold text-white"
        >
          Add variant
        </button>
      </div>

      {isOpen ? (
        <div className="mb-4 rounded-lg border border-black/10 bg-black/5 p-4">
          <div className="mb-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-black/60">
              Attributes
            </p>
            <div className="space-y-2">
              {attributeKeys.map((key) => (
                <div key={key} className="flex gap-2">
                  <label className="flex-1">
                    <span className="text-xs text-black/50">{key}</span>
                    <input
                      type="text"
                      placeholder={`e.g., ${key === "size" ? "M" : "Red"}`}
                      value={formState.attributes[key] || ""}
                      onChange={(e) =>
                        handleAttributeChange(key, e.target.value)
                      }
                      className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm"
                    />
                  </label>
                  {attributeKeys.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeAttributeKey(key)}
                      className="mt-5 text-xs text-red-600 hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                placeholder="Add new attribute (e.g., material)"
                value={newKeyValue}
                onChange={(e) => setNewKeyValue(e.target.value)}
                className="flex-1 rounded-lg border border-black/10 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={addAttributeKey}
                className="rounded-lg bg-black px-3 py-2 text-xs font-semibold text-white"
              >
                Add
              </button>
            </div>
          </div>

          <div className="mb-4 grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-black/60">
                SKU
              </span>
              <input
                type="text"
                placeholder="Optional variant SKU"
                value={formState.sku}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, sku: e.target.value }))
                }
                className="rounded-lg border border-black/10 px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-black/60">
                Stock
              </span>
              <input
                type="number"
                value={formState.stock}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, stock: e.target.value }))
                }
                className="rounded-lg border border-black/10 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="mb-4 flex items-center gap-3 rounded-lg border border-black/10 bg-white p-3">
            <input
              type="checkbox"
              checked={formState.useParentPrice}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  useParentPrice: e.target.checked,
                }))
              }
              id="useParentPrice"
              className="cursor-pointer"
            />
            <label htmlFor="useParentPrice" className="flex-1 cursor-pointer text-xs">
              Use parent product price (${parentPrice})
            </label>
          </div>

          {!formState.useParentPrice && (
            <label className="mb-4 flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-black/60">
                Variant Price
              </span>
              <input
                type="number"
                step="0.01"
                value={formState.price}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, price: e.target.value }))
                }
                className="rounded-lg border border-black/10 px-3 py-2 text-sm"
              />
            </label>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 rounded-lg bg-black px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {editingId ? "Update variant" : "Create variant"}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                resetForm();
              }}
              className="rounded-lg border border-black/10 px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {variants.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border border-black/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-black/5 text-xs uppercase tracking-[0.2em]">
              <tr>
                <th className="px-4 py-3">Attributes</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((variant) => (
                <tr key={variant.id} className="border-t border-black/10">
                  <td className="px-4 py-3 font-medium text-sm">
                    {getVariantLabel(variant)}
                  </td>
                  <td className="px-4 py-3 text-sm">{variant.sku || "—"}</td>
                  <td className="px-4 py-3 text-sm">
                    ${variant.price ? parseFloat(String(variant.price)).toFixed(2) : parentPrice.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-sm">{variant.stock}</td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex gap-2">
                      <button
                        onClick={() => openEdit(variant)}
                        className="text-blue-600 hover:text-blue-700 text-xs font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(variant.id)}
                        className="text-red-600 hover:text-red-700 text-xs font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-xs text-black/50 italic">
          No variants yet. Add one to offer different options.
        </p>
      )}
    </div>
  );
}
