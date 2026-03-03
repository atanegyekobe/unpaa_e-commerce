"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { useToast } from "@/hooks/useToast";

interface Customer {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  stats: {
    orderCount: number;
    totalSpent: string | number;
    messageCount: number;
    lastOrderDate: string | null;
  };
}

export default function CustomersPage() {
  const router = useRouter();
  const toast = useToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("customer");

  useEffect(() => {
    fetchCustomers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterRole]);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (filterRole) params.append("role", filterRole);
      if (searchTerm) params.append("search", searchTerm);

      const response = await api.get(`/customers?${params.toString()}`);
      setCustomers(response.data);
    } catch (err: unknown) {
      const statusCode = (err as { response?: { status?: number } })?.response
        ?.status;
      console.error("Failed to fetch customers:", err);
      if (statusCode === 401) {
        setError("Please login as admin");
        setTimeout(() => router.push("/login"), 2000);
      } else {
        setError("Failed to load customers");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchCustomers();
  };

  const handleDelete = async (customerId: string) => {
    if (!confirm("Are you sure you want to delete this customer?")) return;

    try {
      await api.delete(`/customers/${customerId}`);
      toast.success("Customer deleted successfully!");
      fetchCustomers();
    } catch (error: unknown) {
      const responseError = (error as { response?: { data?: { error?: string } } })
        ?.response?.data?.error;
      toast.error(responseError || "Failed to delete customer");
    }
  };

  const viewCustomerDetails = (customerId: string) => {
    router.push(`/admin/customers/${customerId}`);
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Customers</h1>
          <p className="text-gray-600 mt-2">Manage your customer base</p>
        </div>
        <button
          onClick={() => router.push("/admin")}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300 transition"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="w-4 h-4"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
            />
          </svg>
          Back to Admin
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-6">
        <input
          type="text"
          placeholder="Search by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="customer">Customer</option>
        </select>
        <button
          onClick={handleSearch}
          className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
        >
          Search
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Customers Table */}
      {loading ? (
        <div className="text-center py-8">Loading...</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold">Customer</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Role</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Orders</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Total Spent</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Messages</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">
                  Last Order
                </th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Joined</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                    No customers found
                  </td>
                </tr>
              ) : (
                customers.map((customer) => (
                  <tr key={customer.id} className="border-b hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium">
                          {customer.name}
                        </p>
                        <p className="text-sm text-gray-500">{customer.email}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700">
                        Customer
                      </span>
                    </td>
                    <td className="px-6 py-4">{customer.stats.orderCount}</td>
                    <td className="px-6 py-4 font-semibold text-green-600">
                      ${Number(customer.stats.totalSpent).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">{customer.stats.messageCount}</td>
                    <td className="px-6 py-4 text-gray-600">
                      {customer.stats.lastOrderDate
                        ? new Date(customer.stats.lastOrderDate).toLocaleDateString()
                        : "Never"}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {new Date(customer.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => viewCustomerDetails(customer.id)}
                          className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                        >
                          View
                        </button>
                        <button
                          onClick={() => handleDelete(customer.id)}
                          className="px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-500 text-sm mb-1">Total Customers</p>
          <p className="text-2xl font-bold">{customers.length}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-500 text-sm mb-1">Active (with orders)</p>
          <p className="text-2xl font-bold text-green-600">
            {customers.filter((c) => c.stats.orderCount > 0).length}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-500 text-sm mb-1">Total Revenue</p>
          <p className="text-2xl font-bold text-blue-600">
            $
            {customers
              .reduce((sum, c) => sum + Number(c.stats.totalSpent), 0)
              .toFixed(2)}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-500 text-sm mb-1">Avg per Customer</p>
          <p className="text-2xl font-bold text-purple-600">
            $
            {customers.length > 0
              ? (
                  customers.reduce((sum, c) => sum + Number(c.stats.totalSpent), 0) /
                  customers.length
                ).toFixed(2)
              : "0.00"}
          </p>
        </div>
      </div>
    </div>
  );
}
