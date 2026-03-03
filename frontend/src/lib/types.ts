export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type ProductVariant = {
  id: string;
  ProductId: string;
  attributes: Record<string, string | number>; // { size: "M", color: "Red" }
  sku?: string | null;
  price?: string | number | null; // null means use parent product price
  stock: number;
  imageUrl?: string | null;
  status: "active" | "inactive";
  createdAt?: string;
  updatedAt?: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: string | number;
  compareAtPrice?: string | number | null;
  sku?: string | null;
  stock: number;
  status: "active" | "draft";
  imageUrl?: string | null;
  Category?: Category;
  CategoryId?: string;
  ProductVariants?: ProductVariant[];
};

export type Order = {
  id: string;
  status:
    | "pending"
    | "paid"
    | "processing"
    | "delivery_pickup"
    | "fulfilled"
    | "cancelled";
  total: string | number;
  currency: string;
  createdAt: string;
  UserId?: string;
  User?: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
};

export type OrderNotification = {
  id: string;
  status: string;
  subject: string;
  content: string;
  readAt: string | null;
  createdAt: string;
  Order?: {
    id: string;
    status: string;
    createdAt: string;
  };
};

export type CartItem = {
  id: string;
  CartId: string;
  ProductId: string;
  quantity: number;
  unitPrice: string | number;
  Product: Product;
};

export type Cart = {
  id: string;
  UserId: string;
  status: "open" | "converted";
};

export type CartSummary = {
  cart: Cart;
  items: CartItem[];
  totals: {
    subtotal: number;
    items: number;
  };
};
