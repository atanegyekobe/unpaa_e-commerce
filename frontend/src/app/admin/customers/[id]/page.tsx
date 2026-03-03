"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import BackButton from "@/components/BackButton";
import api from "@/lib/api";

const formatOrderStatus = (value: string) =>
  value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

interface CustomerDetail {
  customer: {
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
  };
  orders: Array<{
    id: string;
    total: string | number;
    status: string;
    createdAt: string;
    OrderItems: Array<{
      quantity: number;
      unitPrice: string | number;
      Product: {
        id: string;
        name: string;
        imageUrl: string;
      };
    }>;
  }>;
  messages: Array<{
    id: string;
    subject: string;
    status: string;
    priority: string;
    createdAt: string;
  }>;
  stats: {
    orderCount: number;
    totalSpent: string | number;
    avgOrderValue: string | number;
    messageCount: number;
  };
}

export default function CustomerDetailPage() {
  const router = useRouter();
  const params = useParams();
  const customerId = params.id as string;
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCustomerDetail = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/customers/${customerId}`);
      setCustomer(response.data);
    } catch (err: any) {
      console.error("Failed to fetch customer details:", err);
      if (err.response?.status === 401) {
        setError("Please login as admin");
        setTimeout(() => router.push("/login"), 2000);
      } else {
        setError("Failed to load customer details");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (customerId) {
      fetchCustomerDetail();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-gray-600">Loading customer details...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
        </div>
        <button
          onClick={() => router.back()}
          className="mt-4 px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
        >
          Go Back
        </button>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="p-6">
        <p className="text-red-600">Customer not found</p>
        <button
          onClick={() => router.back()}
          className="mt-4 px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <BackButton />
          <div>
            <h1 className="text-3xl font-bold">
              {customer.customer.name}
            </h1>
            <p className="text-gray-600">{customer.customer.email}</p>
          </div>
        </div>
        <span
          className={`px-3 py-1 rounded text-sm font-medium ${
            customer.customer.role === "admin"
              ? "bg-purple-100 text-purple-800"
              : "bg-blue-100 text-blue-800"
          }`}
        >
          {customer.customer.role}
        </span>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-gray-500 text-sm mb-2">Total Orders</p>
          <p className="text-3xl font-bold">{customer.stats.orderCount}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-gray-500 text-sm mb-2">Total Spent</p>
          <p className="text-3xl font-bold text-green-600">
            ${Number(customer.stats.totalSpent).toFixed(2)}
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-gray-500 text-sm mb-2">Avg Order Value</p>
          <p className="text-3xl font-bold text-blue-600">
            ${Number(customer.stats.avgOrderValue).toFixed(2)}
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-gray-500 text-sm mb-2">Messages</p>
          <p className="text-3xl font-bold text-purple-600">
            {customer.stats.messageCount}
          </p>
        </div>
      </div>

      {/* Order History */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-2xl font-semibold mb-4">Order History</h2>
        {customer.orders.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No orders yet</p>
        ) : (
          <div className="space-y-4">
            {customer.orders.map((order) => (
              <div key={order.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-semibold">Order #{order.id.slice(0, 8)}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString()} at{" "}
                      {new Date(order.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-lg">
                      ${Number(order.total).toFixed(2)}
                    </p>
                    <span
                      className={`inline-block px-2 py-1 rounded text-sm ${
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
                      {formatOrderStatus(order.status)}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  {order.OrderItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 py-2 border-t">
                      {item.Product?.imageUrl && (
                        <img
                          src={`http://localhost:4000${item.Product.imageUrl}`}
                          alt={item.Product?.name ?? "Product"}
                          className="w-12 h-12 object-cover rounded"
                        />
                      )}
                      <div className="flex-1">
                        <p className="font-medium">
                          {item.Product?.name ?? "Product not available"}
                        </p>
                        <p className="text-sm text-gray-500">
                          Qty: {item.quantity} × ${Number(item.unitPrice).toFixed(2)}
                        </p>
                      </div>
                      <p className="font-semibold">
                        ${(item.quantity * Number(item.unitPrice)).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Messages */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-2xl font-semibold mb-4">Recent Messages</h2>
        {customer.messages.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No messages</p>
        ) : (
          <div className="space-y-3">
            {customer.messages.map((message) => (
              <div
                key={message.id}
                className="flex justify-between items-center p-3 bg-gray-50 rounded"
              >
                <div>
                  <p className="font-medium">{message.subject}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(message.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-1 rounded text-sm ${
                      message.priority === "high"
                        ? "bg-red-100 text-red-800"
                        : message.priority === "medium"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {message.priority}
                  </span>
                  <span
                    className={`px-2 py-1 rounded text-sm ${
                      message.status === "open"
                        ? "bg-yellow-100 text-yellow-800"
                        : message.status === "replied"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {message.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Customer Info */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-2xl font-semibold mb-4">Customer Information</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-gray-500 text-sm">Member Since</p>
            <p className="font-medium">
              {new Date(customer.customer.createdAt).toLocaleDateString()}
            </p>
          </div>
          <div>
            <p className="text-gray-500 text-sm">Account Type</p>
            <p className="font-medium capitalize">{customer.customer.role}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
