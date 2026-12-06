import { useEffect, useRef } from 'react';

/**
 * ChatThread component
 * @param {Object} props
 * @param {Array} props.messages - Chat messages [{ id, senderId, senderName, senderRole, content, timestamp }]
 * @param {string} props.consultationStatus - 'OPEN' | 'IN_REVIEW' | 'PHYSICAL_VISIT_RECOMMENDED' | 'CLOSED'
 * @param {string} props.currentUserId - Current logged-in user's ID
 * @param {boolean} props.isLoading - Loading state for messages
 */
export default function ChatThread({ messages = [], consultationStatus, currentUserId, isLoading }) {
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getStatusBanner = () => {
    switch (consultationStatus) {
      case 'PHYSICAL_VISIT_RECOMMENDED':
        return (
          <div className="mx-auto mb-4 max-w-2xl rounded-lg border-2 border-amber-300 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <svg className="mt-0.5 h-6 w-6 flex-shrink-0 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <h3 className="font-semibold text-amber-900">Physical Visit Recommended</h3>
                <p className="mt-1 text-sm text-amber-800">
                  Your doctor has recommended an in-person visit to the hospital for further examination. Please visit the hospital at your earliest convenience.
                </p>
              </div>
            </div>
          </div>
        );
      case 'COMPLETED':
      case 'CANCELLED':
      case 'CLOSED':
        return (
          <div className="mx-auto mb-4 max-w-2xl rounded-lg border border-gray-300 bg-gray-50 p-4 text-center">
            <p className="text-sm font-medium text-gray-700">This consultation has been closed.</p>
          </div>
        );
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="mt-2 text-sm text-gray-600">Loading messages...</p>
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <p className="mt-2 text-sm text-gray-600">No messages yet. Start the conversation below.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {getStatusBanner()}

      <div className="space-y-4">
        {messages.map((message) => {
          const isCurrentUser = message.senderId === currentUserId;
          const isDoctor = message.senderRole === 'DOCTOR';

          return (
            <div
              key={message.id}
              className={`flex gap-2 ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar */}
              <div
                className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  isDoctor
                    ? 'bg-green-100 text-green-700'
                    : isCurrentUser
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {message.senderName?.charAt(0).toUpperCase() || '?'}
              </div>

              {/* Message Bubble */}
              <div className={`max-w-[70%] ${isCurrentUser ? 'items-end' : 'items-start'}`}>
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-700">{message.senderName}</span>
                  {isDoctor && (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                      Doctor
                    </span>
                  )}
                </div>
                <div
                  className={`rounded-lg px-3 py-2 ${
                    isCurrentUser
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                </div>
                <p className={`mt-1 text-xs text-gray-500 ${isCurrentUser ? 'text-right' : 'text-left'}`}>
                  {formatTimestamp(message.timestamp)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}