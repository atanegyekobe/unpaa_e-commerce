"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/useToast";
import { useNotifications } from "@/lib/notification-alert-context";

interface Message {
  id: string;
  subject: string;
  content: string;
  status: string;
  priority: string;
  createdAt: string;
  readAt: string | null;
  User: {
    id: string;
    name: string;
    email: string;
  };
  MessageReplies: Array<{
    id: string;
    content: string;
    isAdminReply: boolean;
    createdAt: string;
    User: {
      id: string;
      name: string;
      email: string;
      role: string;
    };
  }>;
}

export default function MessagesPage() {
  const router = useRouter();
  const toast = useToast();
  const { markMessageAsRead } = useNotifications();
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [replyContent, setReplyContent] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [showNewMessageModal, setShowNewMessageModal] = useState(false);
  const [allCustomers, setAllCustomers] = useState<Array<{ id: string; name: string; email: string }>>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<string>("");
  const [newMessageSubject, setNewMessageSubject] = useState("");
  const [newMessageContent, setNewMessageContent] = useState("");
  const [newMessagePriority, setNewMessagePriority] = useState("medium");
  const [sendingMessage, setSendingMessage] = useState(false);

  useEffect(() => {
    fetchMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus, filterPriority]);

  useEffect(() => {
    if (showNewMessageModal) {
      fetchCustomers();
    }
  }, [showNewMessageModal]);

  const fetchCustomers = async () => {
    try {
      const response = await api.get("/customers");
      setAllCustomers(response.data || []);
    } catch (error) {
      console.error("Failed to fetch customers:", error);
    }
  };

  const fetchMessages = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (filterStatus) params.append("status", filterStatus);
      if (filterPriority) params.append("priority", filterPriority);

      const response = await api.get(`/messages?${params.toString()}`);
      setMessages(response.data);

      // Update selected message if it's in the list
      if (selectedMessage) {
        const updated = response.data.find((m: Message) => m.id === selectedMessage.id);
        if (updated) setSelectedMessage(updated);
      }
    } catch (err: any) {
      console.error("Failed to fetch messages:", err);
      if (err.response?.status === 401) {
        setError("Please login as admin");
        setTimeout(() => router.push("/login"), 2000);
      } else {
        setError("Failed to load messages");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMessage = async (message: Message) => {
    setSelectedMessage(message);
    setReplyContent("");
    // Mark message as read when opened
    await markMessageAsRead(message.id);
  };

  const handleSendReply = async () => {
    if (!selectedMessage || !replyContent.trim()) return;

    try {
      setSendingReply(true);
      await api.post(`/messages/${selectedMessage.id}/replies`, {
        content: replyContent,
      });

      setReplyContent("");
      toast.success("Reply sent!");
      await fetchMessages();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to send reply");
    } finally {
      setSendingReply(false);
    }
  };

  const handleUpdateStatus = async (messageId: string, status: string) => {
    try {
      await api.put(`/messages/${messageId}/status`, { status });
      toast.success("Status updated!");
      await fetchMessages();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to update status");
    }
  };

  const handleUpdatePriority = async (messageId: string, priority: string) => {
    try {
      await api.put(`/messages/${messageId}/status`, { priority });
      toast.success("Priority updated!");
      await fetchMessages();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to update priority");
    }
  };

  const handleSendNewMessage = async () => {
    if (!selectedCustomer.trim() || !newMessageSubject.trim() || !newMessageContent.trim()) {
      toast.warning("Please select a customer, add a subject, and write content");
      return;
    }

    try {
      setSendingMessage(true);
      await api.post("/messages/admin/send", {
        userId: selectedCustomer,
        subject: newMessageSubject,
        content: newMessageContent,
        priority: newMessagePriority,
      });

      setShowNewMessageModal(false);
      setSelectedCustomer("");
      setNewMessageSubject("");
      setNewMessageContent("");
      setNewMessagePriority("medium");
      toast.success("Message sent successfully!");
      await fetchMessages();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to send message");
    } finally {
      setSendingMessage(false);
    }
  };

  return (
    <div className="p-6 h-[calc(100vh-80px)]">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Customer Messages</h1>
        <div className="flex gap-3">
          <button
            onClick={() => setShowNewMessageModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition"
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
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            New Message
          </button>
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
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[calc(100%-60px)]">
        {/* Messages List */}
        <div className="bg-white rounded-lg shadow overflow-hidden flex flex-col">
          {/* Filters */}
          <div className="p-4 border-b space-y-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="open">Open</option>
              <option value="replied">Replied</option>
              <option value="closed">Closed</option>
            </select>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Priority</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center text-gray-500">Loading...</div>
            ) : error ? (
              <div className="p-4">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              </div>
            ) : messages.length === 0 ? (
              <div className="p-4 text-center text-gray-500">No messages found</div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={`p-4 border-b hover:bg-gray-50 transition relative ${
                    selectedMessage?.id === message.id ? "bg-blue-50" : ""
                  }`}
                >
                  {/* Unread indicator dot */}
                  {!message.readAt && (
                    <div className="absolute right-4 top-4 h-2 w-2 rounded-full bg-blue-600" />
                  )}
                  <div 
                    onClick={() => handleSelectMessage(message)}
                    className="cursor-pointer"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <p className={`text-sm truncate flex-1 ${!message.readAt ? "font-bold" : "font-semibold"}`}>
                        {message.subject}
                      </p>
                      <span
                        className={`ml-2 px-2 py-0.5 rounded text-xs ${
                          message.priority === "high"
                            ? "bg-red-100 text-red-800"
                            : message.priority === "medium"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {message.priority}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm text-gray-600">
                        {message.User.name}
                      </p>
                    </div>
                    <div className="flex justify-between items-center">
                      <span
                        className={`px-2 py-0.5 rounded text-xs ${
                          message.status === "open"
                            ? "bg-yellow-100 text-yellow-800"
                            : message.status === "replied"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {message.status}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(message.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push(`/admin/customers/${message.User.id}`);
                    }}
                    className="mt-3 w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 bg-gray-100 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-200 transition"
                    title="View customer profile"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                      className="w-3.5 h-3.5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                      />
                    </svg>
                    View Customer Profile
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Message Detail */}
        <div className="md:col-span-2 bg-white rounded-lg shadow overflow-hidden flex flex-col">
          {!selectedMessage ? (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              Select a message to view details
            </div>
          ) : (
            <>
              {/* Message Header */}
              <div className="p-6 border-b">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold mb-2">
                      {selectedMessage.subject}
                    </h2>
                    <div className="flex items-center gap-3">
                      <p className="text-gray-600">
                        From: {selectedMessage.User.name} ({selectedMessage.User.email})
                      </p>
                      <button
                        onClick={() => router.push(`/admin/customers/${selectedMessage.User.id}`)}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 text-white text-xs font-semibold rounded-full hover:bg-blue-700 transition"
                        title="View customer profile"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                          className="w-3.5 h-3.5"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                          />
                        </svg>
                        View Profile
                      </button>
                    </div>
                    <p className="text-sm text-gray-500">
                      {new Date(selectedMessage.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={selectedMessage.priority}
                      onChange={(e) =>
                        handleUpdatePriority(selectedMessage.id, e.target.value)
                      }
                      className="px-3 py-1 border rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                    <select
                      value={selectedMessage.status}
                      onChange={(e) =>
                        handleUpdateStatus(selectedMessage.id, e.target.value)
                      }
                      className="px-3 py-1 border rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="open">Open</option>
                      <option value="replied">Replied</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>

                {/* Original Message */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="whitespace-pre-wrap">{selectedMessage.content}</p>
                </div>
              </div>

              {/* Replies */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {selectedMessage.MessageReplies.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No replies yet</p>
                ) : (
                  selectedMessage.MessageReplies.map((reply) => (
                    <div
                      key={reply.id}
                      className={`p-4 rounded-lg ${
                        reply.isAdminReply
                          ? "bg-blue-50 ml-8"
                          : "bg-gray-50 mr-8"
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <p className="font-semibold text-sm">
                          {reply.User.name}
                          {reply.isAdminReply && (
                            <span className="ml-2 px-2 py-0.5 bg-blue-200 text-blue-800 rounded text-xs">
                              Admin
                            </span>
                          )}
                        </p>
                        <span className="text-xs text-gray-500">
                          {new Date(reply.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap">{reply.content}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Reply Form */}
              <div className="p-6 border-t">
                <textarea
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder="Type your reply..."
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-3 resize-none"
                  rows={3}
                />
                <button
                  onClick={handleSendReply}
                  disabled={sendingReply || !replyContent.trim()}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition"
                >
                  {sendingReply ? "Sending..." : "Send Reply"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* New Message Modal */}
      {showNewMessageModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold">Send Message to Customer</h2>
                <button
                  onClick={() => setShowNewMessageModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Select Customer *
                  </label>
                  <select
                    value={selectedCustomer}
                    onChange={(e) => setSelectedCustomer(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- Choose a customer --</option>
                    {allCustomers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name} ({customer.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Subject *
                  </label>
                  <input
                    type="text"
                    value={newMessageSubject}
                    onChange={(e) => setNewMessageSubject(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Order Update, Special Offer"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Message Content *
                  </label>
                  <textarea
                    value={newMessageContent}
                    onChange={(e) => setNewMessageContent(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-32"
                    placeholder="Write your message here..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Priority
                  </label>
                  <select
                    value={newMessagePriority}
                    onChange={(e) => setNewMessagePriority(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={handleSendNewMessage}
                    disabled={sendingMessage}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold disabled:opacity-50"
                  >
                    {sendingMessage ? "Sending..." : "Send Message"}
                  </button>
                  <button
                    onClick={() => setShowNewMessageModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
