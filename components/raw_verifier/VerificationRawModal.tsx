"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  ChevronDown,
  ChevronRight,
  CheckCircle,
  XCircle,
  Clock,
  Download,
  Copy,
  ChevronLeft,
} from "lucide-react"
import { useAppState } from "@/hooks/use-app-state"
import { DiffViewer } from "@/components/ui/diff-viewer"
interface AssertionResult {
  result: "pass" | "fail"
  actual: any
  expected: any
  operator: string
  executionTime?: number
  error?: string
  score?: number
  details?: {
    overall?: number
    criteria?: Record<string, { score: number; rationale: string }>
    rationale?: string
    hard_rules_triggered?: any[]
  }
}

interface AssertionState {
  status: "idle" | "loading" | "success" | "error"
  result?: AssertionResult
}

interface LogEntry {
  timestamp: string
  message: string
  type: "info" | "success" | "error" | "warning"
}

interface VerificationRawModalProps {
  isOpen: boolean
  onClose: () => void
  promptId: string
  prompt: string
  assertions: any[]
  onNavigate?: (direction: 'prev' | 'next') => void
  hasPrevious?: boolean
  hasNext?: boolean
  currentIndex?: number
  totalCount?: number
}

export function VerificationRawModal({
  isOpen,
  onClose,
  promptId,
  prompt,
  assertions,
  onNavigate,
  hasPrevious = false,
  hasNext = false,
  currentIndex = 0,
  totalCount = 0,
}: VerificationRawModalProps) {
  const [assertionStates, setAssertionStates] = useState<Record<number, AssertionState>>({})
  const [expandedAssertions, setExpandedAssertions] = useState<Record<number, boolean>>({})
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [modelResponses, setModelResponses] = useState<Record<number, string>>({})
  const [modelResponseErrors, setModelResponseErrors] = useState<Record<number, string>>({})
  const logEndRef = useRef<HTMLDivElement>(null)
  const { state } = useAppState()

  // Auto-scroll logs to bottom
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [logs])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isOpen) return

      if (event.key === 'ArrowLeft' && hasPrevious) {
        event.preventDefault()
        onNavigate?.('prev')
      } else if (event.key === 'ArrowRight' && hasNext) {
        event.preventDefault()
        onNavigate?.('next')
      } else if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, hasPrevious, hasNext, onNavigate, onClose])

  const addLog = (message: string, type: LogEntry["type"] = "info") => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs(prev => [...prev, { timestamp, message, type }])
  }

  const scrollAssertionIntoView = (index: number) => {
    const element = document.getElementById(`assertion-${index}`)
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" })
    }
  }

  const runAssertion = async (index: number) => {
    const assertion = assertions[index]
    if (!assertion) return

    // Validate LLM_RUBRIC_JUDGE assertions need model response
    if (assertion.operator === "LLM_RUBRIC_JUDGE" && !modelResponses[index]?.trim()) {
      setModelResponseErrors(prev => ({
        ...prev,
        [index]: "Model response is required for LLM rubric judge assertions"
      }))
      setExpandedAssertions(prev => ({ ...prev, [index]: true }))
      return
    }

    // Set loading state
    setAssertionStates(prev => ({
      ...prev,
      [index]: { status: "loading" }
    }))

    // Scroll assertion into view
    setTimeout(() => scrollAssertionIntoView(index), 100)

    addLog(`Starting assertion: ${assertion.title || `Assertion ${index + 1}`}`, "info")

    try {
      const formData = new FormData()
      
      // Add localStorage data for non-LLM assertions
      if (assertion.operator !== "LLM_RUBRIC_JUDGE") {
        const appState = localStorage.getItem('appState')
        if (!appState) {
          throw new Error('No appState found in localStorage')
        }
        
        const dataBlob = new Blob([appState], { type: "application/json" })
        const localStorageDump = new File([dataBlob], "localStorageDump.json", { type: "application/json" })
        formData.append("localStorageDump", localStorageDump)
      }
      
      formData.append("taskId", promptId)
      formData.append("assertion", JSON.stringify(assertion))
      
      if (modelResponses[index]) {
        formData.append("modelResponse", modelResponses[index])
      }
      
      // Call assertion verification API
      const response = await fetch('/api/verify-assertion', {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
      }

      const result = await response.json()

      if (result) {
        const success = result.result === "pass"

        setAssertionStates(prev => ({
          ...prev,
          [index]: { 
            status: success ? "success" : "error",
            result: result
          }
        }))

        addLog(
          `Assertion ${index + 1} ${success ? "PASSED" : "FAILED"}: ${assertion.title || `Assertion ${index + 1}`}`,
          success ? "success" : "error"
        )

        // Log additional details if available
        if (result.actual !== null) {
          addLog(`Actual value: ${JSON.stringify(result.actual)}`, "info")
        }
        if (result.expected !== null) {
          addLog(`Expected value: ${JSON.stringify(result.expected)}`, "info")
        }
        if (result.error) {
          addLog(`Error: ${result.error}`, "error")
        }
        if (result.executionTime) {
          addLog(`Execution time: ${result.executionTime}ms`, "info")
        }
      } else {
        throw new Error("No result returned from verification API")
      }
    } catch (error) {
      setAssertionStates(prev => ({
        ...prev,
        [index]: { status: "error" }
      }))
      addLog(`Assertion ${index + 1} ERROR: ${error instanceof Error ? error.message : 'Unknown error'}`, "error")
    }
  }

  const runAllAssertions = async () => {
    // Validate all LLM assertions have responses
    for (let i = 0; i < assertions.length; i++) {
      if (assertions[i].operator === "LLM_RUBRIC_JUDGE" && !modelResponses[i]?.trim()) {
        setModelResponseErrors(prev => ({
          ...prev,
          [i]: "Model response is required for LLM rubric judge assertions"
        }))
        setExpandedAssertions(prev => ({ ...prev, [i]: true }))
        addLog("Please provide model responses for all LLM rubric judge assertions", "error")
        return
      }
    }

    addLog("Starting all assertions...", "info")
    
    for (let i = 0; i < assertions.length; i++) {
      await runAssertion(i)
    }
    
    addLog("All assertions completed", "info")
  }

  const clearResults = () => {
    setAssertionStates({})
    setLogs([])
    addLog("Results cleared", "info")
  }

  const toggleAssertionExpansion = (index: number) => {
    setExpandedAssertions(prev => ({
      ...prev,
      [index]: !prev[index]
    }))
  }

  const getAssertionIcon = (state?: AssertionState) => {
    switch (state?.status) {
      case "loading":
        return <Clock className="h-5 w-5 text-blue-500 animate-spin" />
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />
      default:
        return <div className="h-5 w-5 border-2 border-gray-300 rounded-full" />
    }
  }

  const getLogColor = (type: LogEntry["type"]) => {
    switch (type) {
      case "success": return "text-green-600"
      case "error": return "text-red-600"
      case "warning": return "text-yellow-600"
      default: return "text-gray-700"
    }
  }

  const getAssertionCounts = () => {
    const states = Object.values(assertionStates)
    const passed = states.filter(s => s.status === "success").length
    const failed = states.filter(s => s.status === "error").length
    const total = assertions.length
    return { passed, failed, total }
  }

  const getTaskStatus = () => {
    const { passed, failed, total } = getAssertionCounts()

    if (passed === 0 && failed === 0) {
      return { status: "pending", message: "Ready to run", color: "text-gray-500" }
    }

    if (passed + failed === total && total > 0) {
      if (failed === 0) {
        return { status: "passed", message: "All assertions passed", color: "text-green-600" }
      } else {
        return { status: "failed", message: `${failed} of ${total} assertions failed`, color: "text-red-600" }
      }
    }

    return { status: "partial", message: `${passed + failed} of ${total} completed`, color: "text-yellow-600" }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    addLog("Copied to clipboard", "info")
  }

  const downloadResults = () => {
    const results = {
      promptId,
      prompt,
      assertions: assertions.map((assertion, index) => ({
        ...assertion,
        state: assertionStates[index],
        modelResponse: modelResponses[index]
      })),
      summary: getAssertionCounts(),
      logs,
      timestamp: new Date().toISOString()
    }

    const blob = new Blob([JSON.stringify(results, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `verification-results-${promptId}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const taskStatus = getTaskStatus()

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[88vh] overflow-hidden flex flex-col bg-white border-0 outline-none focus:outline-none focus:ring-0 focus:border-0">
        <DialogHeader className="border-b border-gray-200 pb-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <DialogTitle className="text-xl font-semibold text-gray-900">
                Raw Verifier - {promptId}
              </DialogTitle>
              {totalCount > 0 && (
                <div className="text-sm text-gray-500">
                  {currentIndex + 1} of {totalCount} tasks
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div className={`px-3 py-1 rounded text-sm font-medium ${taskStatus.status === "passed"
                ? "bg-green-100 text-green-800"
                : taskStatus.status === "failed"
                  ? "bg-red-100 text-red-800"
                  : taskStatus.status === "partial"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-gray-100 text-gray-600"
                }`}>
                {taskStatus.message}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto space-y-5 p-5">
          {/* Prompt Section */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-gray-900">
              Prompt ID: {promptId}
            </h3>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono leading-relaxed">
                {prompt}
              </pre>
            </div>
          </div>

          {/* Assertions Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Assertions ({assertions.length})
                </h3>
                {assertions.length > 0 && (
                  <div className="flex items-center gap-3 text-sm">
                    {getAssertionCounts().passed > 0 && (
                      <div className="flex items-center gap-1 bg-green-100 px-2 py-1 rounded text-green-800">
                        <CheckCircle className="h-4 w-4" />
                        <span className="font-medium">{getAssertionCounts().passed}</span>
                      </div>
                    )}
                    {getAssertionCounts().failed > 0 && (
                      <div className="flex items-center gap-1 bg-red-100 px-2 py-1 rounded text-red-800">
                        <XCircle className="h-4 w-4" />
                        <span className="font-medium">{getAssertionCounts().failed}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {assertions.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    onClick={runAllAssertions}
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white transition-colors duration-200"
                  >
                    Run All
                  </Button>
                  <Button
                    onClick={clearResults}
                    variant="outline"
                    size="sm"
                    className="border-gray-300 hover:bg-gray-50"
                  >
                    Clear
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-3">
              {assertions.map((assertion, index) => (
                <div
                  key={index}
                  id={`assertion-${index}`}
                  className="bg-white border border-gray-200 rounded-lg shadow-sm"
                >
                  <div
                    className="flex items-center p-4 cursor-pointer hover:bg-gray-50"
                    onClick={() => toggleAssertionExpansion(index)}
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className="flex items-center justify-center w-6 h-6">
                        {getAssertionIcon(assertionStates[index])}
                      </div>

                      <div className="flex-1">
                        <div className="font-medium text-gray-900 text-sm">
                          {assertion.title || `Assertion ${index + 1}`}
                        </div>
                        <div className="text-xs text-gray-500 flex items-center gap-2 mt-1">
                          <span className="font-mono bg-gray-100 px-2 py-1 rounded">
                            {assertion.operator}
                          </span>
                          {assertion.path && (
                            <>
                              <span>•</span>
                              <code className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs">
                                {assertion.path}
                              </code>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          runAssertion(index)
                        }}
                        disabled={assertionStates[index]?.status === "loading"}
                        className="bg-green-600 hover:bg-green-700 text-white text-sm px-3 py-1 transition-colors duration-200"
                      >
                        {assertionStates[index]?.status === "loading" ? (
                          <>
                            <Clock className="h-4 w-4 mr-1 animate-spin" />
                            Running
                          </>
                        ) : (
                          "Run"
                        )}
                      </Button>

                      {expandedAssertions[index] ? (
                        <ChevronDown className="h-4 w-4 text-gray-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  </div>

                  {expandedAssertions[index] && (
                    <div className="border-t border-gray-200 bg-gray-50 p-4 space-y-4">
                      {/* Model Response Input for LLM assertions */}
                      {assertion.operator === "LLM_RUBRIC_JUDGE" && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Model Response *
                          </label>
                          <Textarea
                            placeholder="Enter the model's response to evaluate..."
                            value={modelResponses[index] || ""}
                            onChange={(e) => {
                              setModelResponses(prev => ({
                                ...prev,
                                [index]: e.target.value
                              }))
                              setModelResponseErrors(prev => ({
                                ...prev,
                                [index]: ""
                              }))
                            }}
                            className={modelResponseErrors[index] ? "border-red-500" : ""}
                            rows={4}
                          />
                          {modelResponseErrors[index] && (
                            <p className="text-red-500 text-sm mt-1">
                              {modelResponseErrors[index]}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Assertion Details */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-sm font-medium text-gray-700">Assertion Details:</h4>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => copyToClipboard(JSON.stringify(assertion, null, 2))}
                            className="text-xs"
                          >
                            <Copy className="h-3 w-3 mr-1" />
                            Copy
                          </Button>
                        </div>
                        <pre className="bg-white border border-gray-200 rounded p-3 text-xs overflow-auto max-h-32 font-mono">
                          {JSON.stringify(assertion, null, 2)}
                        </pre>
                      </div>

                      {/* Verification Results */}
                      {assertionStates[index]?.result && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Verification Results</h4>
                          <div className="bg-white border rounded-lg p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                {assertionStates[index]?.result?.result === "pass" ? (
                                  <CheckCircle className="h-5 w-5 text-green-500" />
                                ) : (
                                  <XCircle className="h-5 w-5 text-red-500" />
                                )}
                                <span className={`font-medium ${assertionStates[index]?.result?.result === "pass"
                                  ? "text-green-600"
                                  : "text-red-600"
                                  }`}>
                                  {assertionStates[index]?.result?.result === "pass" ? "PASSED" : "FAILED"}
                                </span>
                              </div>
                              {assertionStates[index]?.result?.executionTime && (
                                <span className="text-sm text-gray-500">
                                  {assertionStates[index]?.result?.executionTime}ms
                                </span>
                              )}
                            </div>

                            <DiffViewer
                              actual={assertionStates[index]?.result?.actual}
                              expected={assertionStates[index]?.result?.expected}
                              maxHeight="max-h-[500px]"
                              title={assertion.operator === "LLM_RUBRIC_JUDGE" ? "Model Response vs Expected" : "Actual vs Expected"}
                            />

                            {assertionStates[index]?.result?.error && (
                              <div>
                                <div className="text-xs font-medium text-gray-500 mb-1">Error</div>
                                <div className="bg-red-50 border border-red-200 rounded p-2 text-xs text-red-700">
                                  {assertionStates[index]?.result?.error}
                                </div>
                              </div>
                            )}

                            {/* LLM Rubric Judge specific details */}
                            {assertion.operator === "LLM_RUBRIC_JUDGE" && assertionStates[index]?.result?.details && (
                              <div className="space-y-3 border-t pt-3">
                                <div>
                                  <div className="text-xs font-medium text-gray-500 mb-1">Score</div>
                                  <div className="bg-blue-50 border rounded p-2 text-xs">
                                    {assertionStates[index]?.result?.score?.toFixed(2) || 'N/A'}
                                  </div>
                                </div>
                                
                                {assertionStates[index]?.result?.details?.rationale && (
                                  <div>
                                    <div className="text-xs font-medium text-gray-500 mb-1">Rationale</div>
                                    <div className="bg-gray-50 border rounded p-2 text-xs">
                                      {assertionStates[index]?.result?.details?.rationale}
                                    </div>
                                  </div>
                                )}

                                {assertionStates[index]?.result?.details?.criteria && (
                                  <div>
                                    <div className="text-xs font-medium text-gray-500 mb-1">Criteria Scores</div>
                                    <div className="bg-gray-50 border rounded p-2 text-xs space-y-1">
                                      {Object.entries(assertionStates[index]?.result?.details?.criteria || {}).map(([key, value]: [string, any]) => (
                                        <div key={key} className="flex justify-between">
                                          <span className="capitalize">{key}:</span>
                                          <span>{value?.score?.toFixed(2) || 'N/A'}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Execution Log */}
          {assertions.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-gray-900">
                Execution Log
              </h3>
              <div className="bg-gray-100 border border-gray-200 rounded-lg p-4 font-mono text-sm max-h-56 overflow-auto">
                {logs.length === 0 ? (
                  <div className="text-gray-500 italic">
                    No logs yet. Run an assertion to see execution details.
                  </div>
                ) : (
                  logs.map((log, index) => (
                    <div key={index} className="flex gap-3 mb-1">
                      <span className="text-gray-400 text-xs shrink-0">
                        [{log.timestamp}]
                      </span>
                      <span className={`${getLogColor(log.type)}`}>
                        {log.message}
                      </span>
                    </div>
                  ))
                )}
                <div ref={logEndRef} />
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="border-t border-gray-200 pt-4">
          <div className="flex justify-between items-center w-full">
            <div className="flex gap-2">
              <Button
                onClick={() => onNavigate?.('prev')}
                variant="outline"
                disabled={!hasPrevious}
                className="bg-white border-gray-300 hover:bg-gray-50 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              <Button
                onClick={() => onNavigate?.('next')}
                variant="outline"
                disabled={!hasNext}
                className="bg-white border-gray-300 hover:bg-gray-50 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>

            <Button
              onClick={onClose}
              variant="outline"
              className="bg-white border-gray-300 hover:bg-gray-50 text-gray-700"
            >
              Close
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

