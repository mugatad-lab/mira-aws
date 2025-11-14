/**
 * VerifyRawHeader Component
 * 
 * A reusable, standalone header component for verification pages.
 * Can be easily integrated into any Next.js/React project.
 * 
 * DEPENDENCIES:
 * - React 18+
 * - Tailwind CSS (for styling)
 * 
 * INTEGRATION GUIDE:
 * 1. Copy this file to your project's components folder
 * 2. Ensure you have a page route at /localStorage that downloads localStorage data
 *    (or provide a custom handler via onDownloadState prop)
 * 3. Import and use in your page
 * 
 * @example
 * // Basic usage (without download button)
 * import { VerifyRawHeader } from '@/components/common/VerifyRawHeader'
 * 
 * <VerifyRawHeader
 *   title="My Verifier"
 *   taskCount={10}
 *   onClearResults={() => {
 *     localStorage.clear()
 *     window.location.reload()
 *   }}
 * />
 * 
 * @example
 * // With download button (opens /localStorage page in new tab)
 * <VerifyRawHeader
 *   title="My Verifier"
 *   taskCount={25}
 *   loading={false}
 *   withDownload={true}
 *   onClearResults={() => console.log('Clear clicked')}
 * />
 * 
 * @example
 * // With custom base URL (useful for different environments)
 * <VerifyRawHeader
 *   title="Declarative Raw Verifier"
 *   withDownload={true}
 *   apiBaseUrl="https://myapp.com"
 * />
 * 
 * @example
 * // With custom download handler (override default behavior)
 * <VerifyRawHeader
 *   title="My Verifier"
 *   withDownload={true}
 *   onDownloadState={() => {
 *     // Custom download logic
 *     const data = localStorage.getItem('myData')
 *     // ... download logic
 *   }}
 * />
 */

"use client"

// SVG Icons as components
const RotateCcwIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
    <path d="M3 21v-5h5" />
  </svg>
)

const DownloadIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" x2="12" y1="15" y2="3" />
  </svg>
)

interface VerifyRawHeaderProps {
  /** Title of the verifier */
  title?: string
  /** Number of tasks to display */
  taskCount?: number
  /** Loading state */
  loading?: boolean
  /** Whether tasks are filtered */
  isFiltered?: boolean
  /** Callback when reset/clear button is clicked */
  onClearResults?: () => void
  /** Show download button and enable download functionality */
  withDownload?: boolean
  /** Custom callback when download button is clicked (optional - if not provided, uses API route) */
  onDownloadState?: () => void
  /** Base URL for the API (defaults to current origin) */
  apiBaseUrl?: string
  /** Header positioning level - primary: replaces main header (top-0), secondary: under main header */
  headerLevel?: 'primary' | 'secondary'
  /** Whether to account for sidebar layout (adjusts left margin on desktop) */
  withSidebar?: boolean
}

export function VerifyRawHeader({
  title = "Declarative Raw Verifier",
  taskCount,
  loading = false,
  isFiltered = false,
  onClearResults,
  withDownload = false,
  onDownloadState,
  apiBaseUrl,
  headerLevel = 'primary',
  withSidebar = false
}: VerifyRawHeaderProps) {
  const handleClearResults = () => {
    if (onClearResults) {
      onClearResults()
    } else {
      // Default behavior: clear localStorage and reload
      if (typeof window !== 'undefined') {
        localStorage.clear()
        window.location.reload()
      }
    }
  }

  const handleDownloadState = () => {
    // If custom handler is provided, use it
    if (onDownloadState) {
      onDownloadState()
      return
    }

    // Otherwise, navigate to the standard /localStorage page route
    // This page automatically downloads localStorage as a JSON file
    if (typeof window !== 'undefined') {
      const baseUrl = apiBaseUrl || window.location.origin
      window.open(`${baseUrl}/localStorage`, '_blank')
    }
  }

  // Determine positioning classes based on headerLevel and sidebar
  const getPositionClasses = () => {
    if (headerLevel === 'primary') {
      return withSidebar 
        ? "fixed top-0 left-0 md:left-[220px] right-0 z-50"
        : "fixed top-0 left-0 right-0 z-50";
    } else {
      return withSidebar
        ? "fixed top-16 left-0 md:left-[220px] right-0 z-40"
        : "fixed top-16 left-0 right-0 z-40";
    }
  };
  
  const positionClasses = getPositionClasses();

  return (
    <div className={`${positionClasses} bg-gradient-to-r from-white via-gray-50 to-white border-b border-gray-200/80 shadow-sm backdrop-blur-sm`}>
      <div className="max-w-7xl mx-auto px-4 xl:px-6 py-2 xl:py-4">
        <div className="flex justify-between items-center gap-4 xl:gap-8">
          {/* Left Side - Title and Description */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-0 xl:mb-1.5">
              <h1 className="text-xl xl:text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                {title}
              </h1>
              {!loading && taskCount !== undefined && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
                  {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600 leading-relaxed hidden xl:block">
              Test and debug individual and full assertions with comprehensive verification tools
              {!loading && isFiltered && (
                <span className="inline-flex items-center ml-2 px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                  Filtered by TASK_IDS
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-1">
           

            {/* Action Buttons */}
            <div className="flex items-center gap-1">
               {/* Reset State Description Text - Hidden on smaller screens */}
            <div className="flex items-end gap-1.5 max-w-[320px] hidden xl:block">
              <p className="text-xs text-gray-600 leading-tight">
                Reset states using <span className="font-bold text-gray-900">Reset State</span> button before starting new task.
                {withDownload && " The download button will download the localStorage."}
              </p>
            </div>
              {/* Download localStorage Button - Only shown if withDownload is true */}
              {withDownload && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleDownloadState}
                    className="inline-flex items-center justify-center bg-white hover:bg-blue-50 border border-gray-300 hover:border-blue-400 text-gray-700 hover:text-blue-700 font-medium p-2.5 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 h-10 w-10"
                    title="Download localStorage"
                    aria-label="Download localStorage"
                  >
                    <DownloadIcon className="h-4 w-4" />
                  </button>
                </div>
              )}
              
              {/* Reset State Button */}
              <button
                onClick={handleClearResults}
                className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-medium px-5 py-2.5 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 text-sm whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 h-10"
                aria-label="Reset state"
              >
                <RotateCcwIcon className="h-4 w-4" />
                Reset State
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}