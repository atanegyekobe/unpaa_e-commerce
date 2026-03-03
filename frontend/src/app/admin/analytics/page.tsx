"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BackButton from "@/components/BackButton";
import api from "@/lib/api";

interface AnalyticsData {
  revenue: {
    total: string | number;
    period: string | number;
    avgOrderValue: string | number;
  };
  orders: {
    total: number;
    period: number;
    pending: number;
  };
  customers: {
    total: number;
    new: number;
    active: number;
  };
  products: {
    topSelling: Array<{
      ProductId: string;
      totalSold: number;
      totalRevenue: string | number;
      Product: {
        id: string;
        name: string;
        imageUrl: string;
      };
    }>;
    categoryPerformance: Array<{
      totalSold: number;
      totalRevenue: string | number;
      Product: {
        Category: {
          id: string;
          name: string;
        };
      };
    }>;
    lowStock: Array<{
      id: string;
      name: string;
      stock: number;
      price: string | number;
      imageUrl: string;
      Category: {
        id: string;
        name: string;
      };
    }>;
    critical: Array<{
      id: string;
      name: string;
      stock: number;
    }>;
  };
  support: {
    openMessages: number;
    totalMessages: number;
  };
  coupons: {
    active: number;
    totalUsed: number;
  };
  recentOrders: Array<{
    id: string;
    total: string | number;
    status: string;
    createdAt: string;
    User: {
      name: string;
      email: string;
    };
  }>;
  period: string;
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [period, setPeriod] = useState("month");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/admin/analytics?period=${period}`);
      setAnalytics(response.data);
    } catch (err: any) {
      console.error("Failed to fetch analytics:", err);
      if (err.response?.status === 401) {
        setError("Please login as admin to view analytics");
        setTimeout(() => router.push("/login"), 2000);
      } else {
        setError("Failed to load analytics data");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-gray-600">Loading analytics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="p-6">
        <p className="text-red-600">Failed to load analytics data.</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Back Button */}
      <BackButton />
      
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Analytics & Reports</h1>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="day">Today</option>
          <option value="week">Last 7 Days</option>
          <option value="month">This Month</option>
          <option value="year">This Year</option>
        </select>
      </div>

      {/* Revenue Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-500 text-sm font-medium mb-2">
            Total Revenue
          </h3>
          <p className="text-3xl font-bold text-green-600">
            ${Number(analytics?.revenue?.total ?? 0).toFixed(2)}
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-500 text-sm font-medium mb-2">
            Period Revenue
          </h3>
          <p className="text-3xl font-bold text-blue-600">
            ${Number(analytics?.revenue?.period ?? 0).toFixed(2)}
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-500 text-sm font-medium mb-2">
            Avg Order Value
          </h3>
          <p className="text-3xl font-bold text-purple-600">
            ${Number(analytics?.revenue?.avgOrderValue ?? 0).toFixed(2)}
          </p>
        </div>
      </div>

      {/* Orders & Customers Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Orders</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Total Orders:</span>
              <span className="font-semibold">{analytics?.orders?.total ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Period Orders:</span>
              <span className="font-semibold">{analytics?.orders?.period ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Pending Orders:</span>
              <span className="font-semibold text-orange-600">
                {analytics?.orders?.pending ?? 0}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Customers</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Total Customers:</span>
              <span className="font-semibold">{analytics?.customers?.total ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">New Customers:</span>
              <span className="font-semibold text-green-600">
                {analytics?.customers?.new ?? 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Active Customers:</span>
              <span className="font-semibold text-blue-600">
                {analytics?.customers?.active ?? 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Top Selling Products</h2>
        <div className="space-y-4">
          {analytics?.products?.topSelling && analytics.products.topSelling.length > 0 ? (
            analytics.products.topSelling.map((product: any) => (
              <div
                key={product.ProductId}
                className="flex items-center justify-between p-3 bg-gray-50 rounded"
              >
                <div className="flex items-center space-x-4">
                  {product.Product.imageUrl && (
                    <img
                      src={`http://localhost:4000${product.Product.imageUrl}`}
                      alt={product.Product.name}
                      className="w-12 h-12 object-cover rounded"
                    />
                  )}
                  <div>
                    <p className="font-medium">{product.Product.name}</p>
                    <p className="text-sm text-gray-500">
                      Sold: {product.totalSold} units
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-green-600">
                    ${Number(product.totalRevenue).toFixed(2)}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p className="text-gray-500 text-center py-4">
              No sales data for this period
            </p>
          )}
        </div>
      </div>

      {/* Category Performance */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Category Performance</h2>
        <div className="space-y-3">
          {analytics?.products?.categoryPerformance && analytics.products.categoryPerformance.length > 0 ? (
            analytics.products.categoryPerformance.map((cat: any, index: number) => (
              <div
                key={index}
                className="flex justify-between items-center p-3 bg-gray-50 rounded"
              >
                <div>
                  <p className="font-medium">
                    {cat.Product.Category.name}
                  </p>
                  <p className="text-sm text-gray-500">
                    Units sold: {cat.totalSold}
                  </p>
                </div>
                <p className="font-semibold text-green-600">
                  ${Number(cat.totalRevenue).toFixed(2)}
                </p>
              </div>
            ))
          ) : (
            <p className="text-gray-500 text-center py-4">
              No category data for this period
            </p>
          )}
        </div>
      </div>

      {/* Support & Coupons Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Low Stock Alerts */}
        <div className="bg-white p-6 rounded-lg shadow border-l-4 border-red-500">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <span className="text-red-600">⚠️</span> Restock Needed
          </h2>
          {analytics?.products?.critical && analytics.products.critical.length > 0 && (
            <div className="mb-4 p-3 bg-red-50 rounded border border-red-200">
              <p className="text-sm font-semibold text-red-800 mb-2">
                🚨 Critical - Out of Stock ({analytics.products.critical.length})
              </p>
              {analytics.products.critical.map((product: any) => (
                <p key={product.id} className="text-xs text-red-700">
                  • {product.name}
                </p>
              ))}
            </div>
          )}
          {analytics?.products?.lowStock && analytics.products.lowStock.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm text-gray-600 mb-3">
                {analytics.products.lowStock.length} product{analytics.products.lowStock.length !== 1 ? "s" : ""} below threshold (5 units)
              </p>
              {analytics.products.lowStock.map((product: any) => (
                <div key={product.id} className="flex justify-between items-center p-2 bg-yellow-50 rounded border border-yellow-200">
                  <div>
                    <p className="text-sm font-medium">{product.name}</p>
                    <p className="text-xs text-gray-500">{product.Category?.name}</p>
                  </div>
                  <span className={`text-sm font-semibold px-2 py-1 rounded ${product.stock === 0 ? 'bg-red-200 text-red-800' : 'bg-yellow-200 text-yellow-800'}`}>
                    {product.stock} units
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">All products well stocked ✓</p>
          )}
        </div>

        {/* Support Stats */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Support</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Open Messages:</span>
              <span className="font-semibold text-orange-600">
                {analytics?.support?.openMessages ?? 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Total Messages:</span>
              <span className="font-semibold">
                {analytics?.support?.totalMessages ?? 0}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Coupons</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Active Coupons:</span>
              <span className="font-semibold text-green-600">
                {analytics?.coupons?.active ?? 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Total Used:</span>
              <span className="font-semibold">
                {analytics?.coupons?.totalUsed ?? 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Recent Orders</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b">
              <tr className="text-left">
                <th className="pb-3 font-semibold">Customer</th>
                <th className="pb-3 font-semibold">Amount</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody>
              {analytics?.recentOrders && analytics.recentOrders.length > 0 ? (
                analytics.recentOrders.map((order: any) => (
                  <tr key={order.id} className="border-b last:border-0">
                  <td className="py-3">
                    <div>
                      <p className="font-medium">
                        {order.User.name}
                      </p>
                      <p className="text-sm text-gray-500">{order.User.email}</p>
                    </div>
                  </td>
                  <td className="py-3">${Number(order.total).toFixed(2)}</td>
                  <td className="py-3">
                    <span
                      className={`px-2 py-1 rounded text-sm ${
                        order.status === "fulfilled"
                          ? "bg-green-100 text-green-800"
                          : order.status === "delivery_pickup"
                          ? "bg-purple-100 text-purple-800"
                          : order.status === "processing"
                          ? "bg-blue-100 text-blue-800"
                          : order.status === "paid"
                          ? "bg-indigo-100 text-indigo-800"
                          : order.status === "pending"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {order.status
                        .split("_")
                        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
                        .join(" ")}
                    </span>
                  </td>
                  <td className="py-3 text-gray-600">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-gray-500">
                    No recent orders
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
