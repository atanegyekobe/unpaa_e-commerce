"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useNotifications } from "@/lib/notification-alert-context";
import BackButton from "@/components/BackButton";
import api from "@/lib/api";

export default function SupportPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const [formData, setFormData] = useState({
    subject: "",
    content: "",
    priority: "low",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      router.push("/login?redirect=/support");
      return;
    }

    if (!formData.subject.trim() || !formData.content.trim()) {
      setError("Please fill in all fields");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await api.post("/messages", formData);
      setSuccess(true);
      setFormData({ subject: "", content: "", priority: "low" });
      await refreshNotifications();
      
      setTimeout(() => {
        router.push("/account/support");
      }, 2000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <BackButton />
        </div>
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold mb-2">Contact Support</h1>
          <p className="text-gray-600 mb-8">
            Need help? Send us a message and we'll get back to you as soon as possible.
          </p>

          {success ? (
            <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-4 mb-6">
              <div className="flex items-center gap-3">
                <svg
                  className="w-5 h-5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="font-semibold">Message sent successfully!</p>
                  <p className="text-sm">Redirecting to your messages...</p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
                  {error}
                </div>
              )}

              {!user && (
                <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-lg p-4">
                  <p className="font-semibold mb-2">Login required</p>
                  <p className="text-sm">
                    You need to be logged in to send a support message.
                  </p>
                </div>
              )}

              <div>
                <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-2">
                  Subject *
                </label>
                <input
                  type="text"
                  id="subject"
                  value={formData.subject}
                  onChange={(e) =>
                    setFormData({ ...formData, subject: e.target.value })
                  }
                  placeholder="Brief description of your issue"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-2">
                  Priority
                </label>
                <select
                  id="priority"
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({ ...formData, priority: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="low">Low - General inquiry</option>
                  <option value="medium">Medium - Need assistance</option>
                  <option value="high">High - Urgent issue</option>
                </select>
              </div>

              <div>
                <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
                  Message *
                </label>
                <textarea
                  id="content"
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  placeholder="Please describe your issue or question in detail..."
                  rows={8}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  required
                />
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={loading || !user}
                  className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
                >
                  {loading ? "Sending..." : "Send Message"}
                </button>
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="px-6 py-3 border border-gray-300 rounded-lg font-semibold hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
              </div>

              {user && (
                <p className="text-sm text-gray-500 text-center">
                  You can view all your messages in{" "}
                  <button
                    type="button"
                    onClick={() => router.push("/account/support")}
                    className="text-blue-600 hover:underline"
                  >
                    My Support
                  </button>
                </p>
              )}
            </form>
          )}
        </div>

        {/* FAQ Section */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Common Questions</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-medium text-gray-900 mb-1">How long does it take to get a response?</h3>
              <p className="text-sm text-gray-600">
                We typically respond within 24 hours during business days. High priority messages are addressed first.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 mb-1">Can I track my support ticket?</h3>
              <p className="text-sm text-gray-600">
                Yes! Go to <span className="font-medium">My Support</span> in your account to view all your messages and their status.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 mb-1">What about order issues?</h3>
              <p className="text-sm text-gray-600">
                For order-related issues, please include your order ID in the message. You can find it in your order history.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
