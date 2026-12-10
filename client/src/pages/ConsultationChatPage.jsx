
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BackButton from '../components/BackButton.jsx';
import ChatThread from '../components/ChatThread';
import VirtualCallBanner from '../components/VirtualCallBanner';
import {
  consultationMeta,
  formatDateTime,
  formatKES,
  formatRelative,
  paymentMeta,
} from '../utils/domain';
import {
  createConsultation,
  getConsultation,
  payConsultation,
  sendMessage,
  setVirtualCallLink,
  updateConsultationStatus,
} from '../api/consultations';

const POLL_INTERVAL_MS = 5000;

const isClosedStatus = (status) =>
  ['COMPLETED', 'CANCELLED', 'CLOSED'].includes(status);

const NEXT_STATUSES = {
  OPEN: ['IN_PROGRESS'],
  IN_PROGRESS: ['PHYSICAL_VISIT_RECOMMENDED', 'COMPLETED'],
  PHYSICAL_VISIT_RECOMMENDED: ['COMPLETED'],
};

function StatusBadge({ meta }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badge}`}
    >
      {meta.label}
    </span>
  );
}

function DoctorPanel({
  consultation,
  onStatusChange,
  onSetCallLink,
  onIssuePrescription,
}) {
  const [callLinkInput, setCallLinkInput] = useState(
    consultation.virtualCallLink || ''
  );
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    setCallLinkInput(consultation.virtualCallLink || '');
  }, [consultation.virtualCallLink]);

  const handleStatusChange = async (status) => {
    setIsUpdating(true);

    try {
      await onStatusChange(status);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRemoveLink = async () => {
    setIsUpdating(true);

    try {
      await onSetCallLink(null);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSetCallLink = async (e) => {
    e.preventDefault();
    setIsUpdating(true);

    try {
      await onSetCallLink(callLinkInput.trim() || null);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="rounded-lg border-2 border-green-200 bg-green-50 p-4">
      <h2 className="text-sm font-semibold text-green-900">
        Doctor controls
      </h2>

      <p className="mt-1 text-xs text-green-700">
        Manage consultation status, enable virtual calls, and issue prescriptions.
      </p>

      <div className="mt-4">
        <p className="text-xs font-medium text-gray-700">
          Update status
        </p>

        <div className="mt-2 flex flex-wrap gap-2">
          {(NEXT_STATUSES[consultation.status] || []).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => handleStatusChange(status)}
              disabled={isUpdating || consultation.status === status}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                consultation.status === status
                  ? 'bg-green-600 text-white'
                  : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {consultationMeta(status).label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSetCallLink} className="mt-4">
        <label
          htmlFor="call-link"
          className="text-xs font-medium text-gray-700"
        >
          Virtual call link
        </label>

        <div className="mt-1 flex gap-2">
          <input
            id="call-link"
            type="url"
            value={callLinkInput}
            onChange={(e) => setCallLinkInput(e.target.value)}
            placeholder="https://meet.example.com/..."
            className="flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
            disabled={isUpdating}
          />

          <button
            type="submit"
            disabled={isUpdating}
            className="rounded-md bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {isUpdating ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>

      <p className="mt-1 text-xs text-gray-700">
        {consultation.status === 'IN_PROGRESS'
          ? 'The link must start with https:// and is shown to the patient as a join button.'
          : 'A call link can only be added while the consultation is in progress.'}
      </p>

      {consultation.virtualCallLink && (
        <button
          type="button"
          onClick={handleRemoveLink}
          disabled={isUpdating}
          className="mt-2 rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
        >
          Remove call link
        </button>
      )}

      <div className="mt-4">
        <button
          type="button"
          onClick={onIssuePrescription}
          className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Issue prescription
        </button>
      </div>
    </div>
  );
}

function PaymentPanel({ consultation, onPay, isPaying }) {
  const isFailed = consultation.paymentStatus === 'FAILED';

  return (
    <div
      className={`rounded-lg border-2 p-4 ${
        isFailed
          ? 'border-red-300 bg-red-50'
          : 'border-amber-300 bg-amber-50'
      }`}
    >
      <div className="flex items-start gap-3">
        <svg
          className={`mt-0.5 h-5 w-5 flex-shrink-0 ${
            isFailed ? 'text-red-600' : 'text-amber-600'
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>

        <div className="flex-1">
          <h3
            className={`text-sm font-semibold ${
              isFailed ? 'text-red-900' : 'text-amber-900'
            }`}
          >
            {isFailed ? 'Payment failed' : 'Payment pending'}
          </h3>

          <p
            className={`mt-1 text-sm ${
              isFailed ? 'text-red-800' : 'text-amber-800'
            }`}
          >
            {isFailed
              ? 'Your payment could not be processed. Please retry or use a different payment method.'
              : `Pay ${formatKES(consultation.serviceFee)} to enable doctor review. Your consultation will begin once payment is confirmed.`}
          </p>

          <button
            type="button"
            onClick={onPay}
            disabled={isPaying}
            className={`mt-3 inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50 ${
              isFailed
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-amber-600 hover:bg-amber-700'
            }`}
          >
            {isPaying ? (
              <>
                <svg
                  className="h-4 w-4 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Processing…
              </>
            ) : isFailed ? (
              'Retry payment'
            ) : (
              `Pay ${formatKES(consultation.serviceFee)}`
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ConsultationChatPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const hasRole = (role) => user?.role === role;
  const isCreateMode = !id;
  const departmentId = searchParams.get('department');

  const backPath =
    user?.role === 'DOCTOR' ? '/doctor/queue' : '/dashboard';

  const backLabel =
    user?.role === 'DOCTOR' ? 'Back to queue' : 'Back to dashboard';

  const [consultation, setConsultation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [initialSymptoms, setInitialSymptoms] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const pollTimerRef = useRef(null);

  /* ---------------------------------- Fetch --------------------------------- */

  const loadConsultation = useCallback(async () => {
    if (isCreateMode) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const { data } = await getConsultation(id);

      if (!data.consultation) {
        setError('Consultation not found.');
        return;
      }

      setConsultation(data.consultation);
      setMessages(data.messages || []);
    } catch (err) {
      setError(err?.message || 'Could not load consultation.');
    } finally {
      setIsLoading(false);
    }
  }, [id, isCreateMode]);

  useEffect(() => {
    loadConsultation();
  }, [loadConsultation]);

  /* ---------------------------------- Polling --------------------------------- */

  useEffect(() => {
    if (!consultation || isClosedStatus(consultation.status) || isCreateMode) {
      return;
    }

    const poll = async () => {
      try {
        const { data } = await getConsultation(consultation.id);

        if (data.consultation) {
          setConsultation(data.consultation);
          setMessages(data.messages || []);
        }
      } catch (err) {
        console.error('Poll failed:', err);
      }
    };

    pollTimerRef.current = setInterval(() => {
      if (document.visibilityState === 'visible') {
        poll();
      }
    }, POLL_INTERVAL_MS);

    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
      }
    };
  }, [consultation?.id, consultation?.status, isCreateMode]);

  /* ------------------------------ Create mode ------------------------------ */

  const handleCreateConsultation = async (e) => {
    e.preventDefault();

    if (!departmentId) {
      setError('Please choose a department from the home page first.');
      return;
    }

    if (initialSymptoms.trim().length < 10) {
      setError(
        'Please describe your symptoms in a little more detail (at least 10 characters).'
      );
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const { data } = await createConsultation(
        departmentId,
        initialSymptoms.trim()
      );

      navigate(`/consultations/${data.consultation.id}`, {
        replace: true,
      });
    } catch (err) {
      setError(err?.message || 'Could not create consultation.');
      setIsLoading(false);
    }
  };

  /* ------------------------------ Send message ------------------------------ */

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!newMessage.trim() || isSending || !consultation) {
      return;
    }

    const optimisticMessage = {
      id: `temp-${Date.now()}`,
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      content: newMessage.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setNewMessage('');
    setIsSending(true);

    try {
      const { data } = await sendMessage(
        consultation.id,
        optimisticMessage.content
      );

      setMessages((prev) =>
        prev.map((message) =>
          message.id === optimisticMessage.id ? data.message : message
        )
      );
    } catch (err) {
      setMessages((prev) =>
        prev.filter((message) => message.id !== optimisticMessage.id)
      );

      setError(err?.message || 'Failed to send message. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  /* ---------------------------------- Pay --------------------------------- */

  const handlePay = async () => {
    if (isPaying || !consultation) return;

    setIsPaying(true);
    setError('');

    try {
      const { data } = await payConsultation(consultation.id);

      if (data.consultation?.paymentStatus !== 'PAID') {
        setNotice(
          'Payment started. This page updates as soon as the hospital receives confirmation.'
        );
      }

      setConsultation(data.consultation);
    } catch (err) {
      setError(err?.message || 'Payment failed. Please try again.');
    } finally {
      setIsPaying(false);
    }
  };

  /* --------------------------- Doctor: status change --------------------------- */

  const handleStatusChange = async (status) => {
    if (!consultation) return;

    try {
      const { data } = await updateConsultationStatus(
        consultation.id,
        status
      );

      setConsultation(data.consultation);
    } catch (err) {
      setError(err?.message || 'Could not update status.');
    }
  };

  /* --------------------------- Doctor: virtual call --------------------------- */

  const handleSetCallLink = async (link) => {
    if (!consultation) return;

    try {
      const { data } = await setVirtualCallLink(consultation.id, link);
      setConsultation(data.consultation);
    } catch (err) {
      setError(err?.message || 'Could not update virtual call link.');
    }
  };

  /* --------------------------- Doctor: issue prescription --------------------------- */

  const handleIssuePrescription = () => {
    navigate(`/doctor/prescriptions?consultation=${consultation.id}`);
  };

  /* --------------------------------- Render --------------------------------- */

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="mt-4 text-sm text-gray-600">
            Loading consultation…
          </p>
        </div>
      </div>
    );
  }

  if (error && !consultation && !isCreateMode) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow-sm">
          <svg
            className="mx-auto h-12 w-12 text-red-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>

          <h2 className="mt-4 text-lg font-semibold text-gray-900">
            {error}
          </h2>

          <button
            type="button"
            onClick={() => navigate(backPath)}
            className="mt-6 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {backLabel}
          </button>
        </div>
      </div>
    );
  }

  /* ------------------------------ Create mode UI ------------------------------ */

  if (isCreateMode) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-2xl">
          <div className="mb-5">
            <BackButton />
          </div>

          <h1 className="text-2xl font-bold text-gray-900">
            Start a new consultation
          </h1>

          <p className="mt-2 text-sm text-gray-600">
            Describe your symptoms below. A doctor will be assigned to your case once payment is confirmed.
          </p>

          {error && (
            <div
              className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              role="alert"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleCreateConsultation} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="symptoms"
                className="block text-sm font-medium text-gray-700"
              >
                Describe your symptoms
              </label>

              <textarea
                id="symptoms"
                rows={6}
                value={initialSymptoms}
                onChange={(e) => setInitialSymptoms(e.target.value)}
                placeholder="e.g. I have had a persistent cough and mild fever for the past four days…"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
                disabled={isLoading}
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isLoading || !initialSymptoms.trim()}
                className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? 'Creating…' : 'Continue'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  /* ------------------------------ View mode UI ------------------------------ */

  const isClosed = isClosedStatus(consultation.status);
  const paymentPending =
    consultation.paymentStatus === 'PENDING' ||
    consultation.paymentStatus === 'FAILED';

  const canSendMessages = !isClosed && !paymentPending;
  const isDoctor = hasRole('DOCTOR');

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <BackButton to={backPath} label={backLabel} />

          <h1 className="mt-2 text-2xl font-bold text-gray-900">
            {consultation.departmentName || 'Consultation'}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge meta={consultationMeta(consultation.status)} />
            <StatusBadge meta={paymentMeta(consultation.paymentStatus)} />

            <span className="text-sm text-gray-600">
              Ref <span className="font-mono">{consultation.id}</span>
            </span>
          </div>

          <p className="mt-2 text-sm text-gray-600">
            {consultation.doctorName || 'Awaiting doctor assignment'} ·{' '}
            {formatKES(consultation.serviceFee)} · Started{' '}
            {formatDateTime(consultation.createdAt)}
          </p>
        </div>

        {/* Error banner */}
        {error && (
          <div
            className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            role="alert"
          >
            {error}

            <button
              type="button"
              onClick={() => setError('')}
              className="ml-2 font-medium underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {notice && (
          <div
            className="mb-4 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
            role="status"
          >
            {notice}

            <button
              type="button"
              onClick={() => setNotice('')}
              className="ml-2 font-medium underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Doctor panel */}
        {isDoctor && (
          <div className="mb-6">
            <DoctorPanel
              consultation={consultation}
              onStatusChange={handleStatusChange}
              onSetCallLink={handleSetCallLink}
              onIssuePrescription={handleIssuePrescription}
            />
          </div>
        )}

        {/* Virtual call banner */}
        {consultation.virtualCallLink && (
          <div className="mb-6">
            <VirtualCallBanner
              virtualCallLink={consultation.virtualCallLink}
              doctorName={consultation.doctorName}
              status={consultation.status}
            />
          </div>
        )}

        {/* Payment panel */}
        {paymentPending && hasRole('PATIENT') && (
          <div className="mb-6">
            <PaymentPanel
              consultation={consultation}
              onPay={handlePay}
              isPaying={isPaying}
            />
          </div>
        )}

        {/* Chat thread */}
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <ChatThread
            messages={messages}
            consultationStatus={consultation.status}
            consultationId={consultation.id}
            currentUserId={user.id}
            isLoading={false}
          />
        </div>

        {/* Composer */}
        {canSendMessages ? (
          <form onSubmit={handleSendMessage} className="mt-4 flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={
                paymentPending
                  ? 'Complete payment to send messages'
                  : 'Type your message…'
              }
              className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              disabled={isSending || paymentPending}
            />

            <button
              type="submit"
              disabled={isSending || !newMessage.trim() || paymentPending}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isSending ? 'Sending…' : 'Send'}
            </button>
          </form>
        ) : (
          <div className="mt-4 rounded-md border border-gray-200 bg-gray-50 p-4 text-center">
            <p className="text-sm text-gray-600">
              {isClosed
                ? 'This consultation is closed. You can no longer send messages.'
                : 'Complete payment to continue the conversation.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
