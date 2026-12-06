/**
 * VirtualCallBanner
 * @param {string|null} virtualCallLink - the doctor's call link (null if none)
 * @param {string} doctorName
 * @param {string} [status] - consultation status. The join button only shows while IN_PROGRESS.
 */
const isSafeLink = (link) => /^https:\/\//i.test(String(link || '').trim());

export default function VirtualCallBanner({ virtualCallLink, doctorName, status }) {
  if (!virtualCallLink || !isSafeLink(virtualCallLink)) return null;
  // After the case is completed, cancelled or escalated, the call is no longer offered.
  if (status && status !== 'IN_PROGRESS') return null;

  return (
    <section
      aria-label="Virtual call"
      className="rounded-lg border-2 border-green-300 bg-gradient-to-r from-green-50 to-emerald-50 p-4 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-green-100">
          <svg className="h-5 w-5 text-green-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-green-900">Virtual call enabled</h3>
          <p className="mt-1 text-sm text-green-900">
            {doctorName || 'Your doctor'} has enabled a virtual consultation. Select the button to join the call. It opens in a new tab.
          </p>
          <a
            href={virtualCallLink.trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-2 rounded-md bg-green-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            Join virtual call
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </div>
    </section>
  );
}
