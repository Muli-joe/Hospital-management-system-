import { useEffect, useRef } from 'react';

/**
 * ChatThread
 * @param {Array} messages - [{ id, senderId, senderName, senderRole, content, timestamp }]
 * @param {string} consultationStatus - OPEN | IN_PROGRESS | PHYSICAL_VISIT_RECOMMENDED | COMPLETED | CANCELLED
 * @param {number|string} [consultationId] - shown in the physical visit banner
 * @param {number|string} currentUserId
 * @param {boolean} isLoading
 */
export default function ChatThread({ messages = [], consultationStatus, consultationId, currentUserId, isLoading }) {
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return '';
    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  // Shown above the messages, even when the thread is empty.
  const getStatusBanner = () => {
    switch (consultationStatus) {
      case 'PHYSICAL_VISIT_RECOMMENDED':
        return (
          <div role="status" className="mx-auto mb-4 max-w-2xl rounded-lg border-2 border-amber-400 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <svg className="mt-0.5 h-6 w-6 flex-shrink-0 text-amber-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <h3 className="font-semibold text-amber-900">Physical hospital visit recommended</h3>
                <p className="mt-1 text-sm text-amber-900">
                  Your doctor recommends an in-person examination. Please visit the hospital
                  {consultationId ? (
                    <>
                      {' '}and give reception your consultation reference: <span className="font-mono font-semibold">{consultationId}</span>
                    </>
                  ) : null}
                  . If your symptoms get suddenly worse, seek emergency care (999 / 112) instead of waiting for a reply here.
                </p>
              </div>
            </div>
          </div>
        );
      case 'COMPLETED':
        return (
          <div role="status" className="mx-auto mb-4 max-w-2xl rounded-lg border border-gray-300 bg-gray-50 p-4 text-center">
            <p className="text-sm font-medium text-gray-800">This consultation is complete.</p>
          </div>
        );
      case 'CANCELLED':
      case 'CLOSED':
        return (
          <div role="status" className="mx-auto mb-4 max-w-2xl rounded-lg border border-gray-300 bg-gray-50 p-4 text-center">
            <p className="text-sm font-medium text-gray-800">This consultation is closed.</p>
          </div>
        );
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12" role="status">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="mt-2 text-sm text-gray-700">Loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {getStatusBanner()}

      {messages.length === 0 ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p className="mt-2 text-sm text-gray-700">No messages yet.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((message) => {
            const isCurrentUser = message.senderId === currentUserId;
            const isDoctor = message.senderRole === 'DOCTOR';

            return (
              <div key={message.id} className={`flex gap-2 ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}>
                {/* Avatar */}
                <div
                  className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    isDoctor ? 'bg-green-100 text-green-800' : isCurrentUser ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                  }`}
                  aria-hidden="true"
                >
                  {message.senderName?.charAt(0).toUpperCase() || '?'}
                </div>

                {/* Message bubble */}
                <div className={`max-w-[70%] ${isCurrentUser ? 'items-end' : 'items-start'}`}>
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-800">{message.senderName}</span>
                    {isDoctor && (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">Doctor</span>
                    )}
                  </div>
                  <div className={`rounded-lg px-3 py-2 ${isCurrentUser ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'}`}>
                    <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
                  </div>
                  <p className={`mt-1 text-xs text-gray-600 ${isCurrentUser ? 'text-right' : 'text-left'}`}>
                    {formatTimestamp(message.timestamp)}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      )}
    </div>
  );
}
