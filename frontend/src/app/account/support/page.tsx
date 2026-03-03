"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useNotifications } from "@/lib/notification-alert-context";
import BackButton from "@/components/BackButton";
import api from "@/lib/api";

interface Message {
  id: string;
  subject: string;
  content: string;
  status: string;
  priority: string;
  createdAt: string;
  readAt: string | null;
  MessageReplies: Array<{
    id: string;
    content: string;
    isAdminReply: boolean;
    createdAt: string;
    User: {
      id: string;
      name: string;
      role: string;
    };
  }>;
}

export default function CustomerSupportPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { markMessageAsRead } = useNotifications();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  useEffect(() => {
    if (!user) {
      router.push("/login?redirect=/account/support");
      return;
    }
    fetchMessages();
  }, [user, router]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get("/messages");
      setMessages(response.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load messages");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMessage = async (message: Message) => {
    setSelectedMessage(message);
    // Mark message as read when opened
    await markMessageAsRead(message.id);
  };

  const handleSendReply = async (messageId: string) => {
    if (!replyText.trim()) return;

    setSendingReply(true);
    try {
      await api.post(`/messages/${messageId}/replies`, {
        content: replyText,
      });
      setReplyText("");
      await fetchMessages();
      
      // Update selected message with new reply
      const updatedMessage = messages.find((m) => m.id === messageId);
      if (updatedMessage) {
        const response = await api.get(`/messages/${messageId}`);
        setSelectedMessage(response.data);
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to send reply");
    } finally {
      setSendingReply(false);
    }
  };

  if (!user) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <BackButton />
        </div>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">My Support Messages</h1>
            <p className="text-gray-600">
              View and manage your support conversations
            </p>
          </div>
          <button
            onClick={() => router.push("/support")}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 transition"
          >
            New Message
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4 mb-6">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Messages List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b">
                <h2 className="font-semibold text-lg">All Messages ({messages.length})</h2>
              </div>
              <div className="divide-y max-h-[600px] overflow-y-auto">
                {messages.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <p className="mb-4">No messages yet</p>
                    <button
                      onClick={() => router.push("/support")}
                      className="text-blue-600 hover:underline"
                    >
                      Send your first message
                    </button>
                  </div>
                ) : (
                  messages.map((message) => (
                    <button
                      key={message.id}
                      onClick={() => handleSelectMessage(message)}
                      className={`w-full text-left p-4 hover:bg-gray-50 transition relative ${
                        selectedMessage?.id === message.id ? "bg-blue-50 border-l-4 border-blue-600" : ""
                      } ${!message.readAt ? "font-semibold" : ""}`}
                    >
                      {/* Unread indicator dot */}
                      {!message.readAt && (
                        <div className="absolute right-4 top-4 h-2 w-2 rounded-full bg-blue-600" />
                      )}
                      <div className="flex justify-between items-start mb-2">
                        <p className={`text-sm truncate flex-1 ${!message.readAt ? "font-bold" : "font-semibold"}`}>
                          {message.subject}
                        </p>
                        <span
                          className={`ml-2 px-2 py-0.5 rounded text-xs shrink-0 ${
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
                      <p className="text-xs text-gray-500 mb-2">
                        {new Date(message.createdAt).toLocaleDateString()}
                      </p>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-xs ${
                            message.status === "closed"
                              ? "bg-gray-100 text-gray-700"
                              : message.status === "in_progress"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-green-100 text-green-700"
                          }`}
                        >
                          {message.status.replace("_", " ")}
                        </span>
                        {message.MessageReplies.length > 0 && (
                          <span className="text-xs text-gray-500">
                            {message.MessageReplies.length} {message.MessageReplies.length === 1 ? "reply" : "replies"}
                          </span>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Message Detail */}
          <div className="lg:col-span-2">
            {selectedMessage ? (
              <div className="bg-white rounded-lg shadow">
                <div className="p-6 border-b">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">
                        {selectedMessage.subject}
                      </h2>
                      <p className="text-sm text-gray-500">
                        Created {new Date(selectedMessage.createdAt).toLocaleDateString()} at{" "}
                        {new Date(selectedMessage.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <span
                        className={`px-3 py-1 rounded text-sm ${
                          selectedMessage.priority === "high"
                            ? "bg-red-100 text-red-800"
                            : selectedMessage.priority === "medium"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {selectedMessage.priority}
                      </span>
                      <span
                        className={`px-3 py-1 rounded text-sm ${
                          selectedMessage.status === "closed"
                            ? "bg-gray-100 text-gray-700"
                            : selectedMessage.status === "in_progress"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {selectedMessage.status.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-gray-700 whitespace-pre-wrap">
                      {selectedMessage.content}
                    </p>
                  </div>
                </div>

                {/* Replies */}
                <div className="p-6">
                  <h3 className="font-semibold text-lg mb-4">Replies</h3>
                  <div className="space-y-4 mb-6">
                    {selectedMessage.MessageReplies.length === 0 ? (
                      <p className="text-gray-500 text-center py-4">
                        No replies yet. We'll respond as soon as possible!
                      </p>
                    ) : (
                      selectedMessage.MessageReplies.map((reply) => (
                        <div
                          key={reply.id}
                          className={`p-4 rounded-lg ${
                            reply.isAdminReply
                              ? "bg-blue-50 border border-blue-200"
                              : "bg-gray-50"
                          }`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <p className="font-semibold text-sm">
                              {reply.User.name}
                              {reply.isAdminReply && (
                                <span className="ml-2 px-2 py-0.5 bg-blue-600 text-white rounded text-xs">
                                  Support Team
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-gray-500">
                              {new Date(reply.createdAt).toLocaleDateString()} at{" "}
                              {new Date(reply.createdAt).toLocaleTimeString()}
                            </p>
                          </div>
                          <p className="text-gray-700 whitespace-pre-wrap">
                            {reply.content}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Reply Form */}
                  {selectedMessage.status !== "closed" && (
                    <div className="border-t pt-4">
                      <h4 className="font-semibold mb-3">Send a reply</h4>
                      <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Type your reply here..."
                        rows={4}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none mb-3"
                      />
                      <button
                        onClick={() => handleSendReply(selectedMessage.id)}
                        disabled={sendingReply || !replyText.trim()}
                        className="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
                      >
                        {sendingReply ? "Sending..." : "Send Reply"}
                      </button>
                    </div>
                  )}

                  {selectedMessage.status === "closed" && (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
                      <p className="text-gray-600">
                        This conversation has been closed. If you need further assistance,{" "}
                        <button
                          onClick={() => router.push("/support")}
                          className="text-blue-600 hover:underline"
                        >
                          create a new message
                        </button>
                        .
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <svg
                  className="w-16 h-16 text-gray-300 mx-auto mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
                <p className="text-gray-500 text-lg mb-4">
                  Select a message to view the conversation
                </p>
                <button
                  onClick={() => router.push("/support")}
                  className="text-blue-600 hover:underline"
                >
                  Or create a new message
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
