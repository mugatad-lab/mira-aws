"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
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
  ChevronUp,
  ChevronRight,
  CheckCircle,
  XCircle,
  Clock,
  Copy,
  ChevronLeft,
} from "lucide-react"
import { RDT_OPERATORS } from "@/lib/utils/assertion-operators"
import { DiffViewer } from "@/components/ui/diff-viewer"

interface SingleAssertion {
  title: string
  operator: string
  path?: string
  expected?: any
  options?: Record<string, any>
  description?: string
  expected_facts?: Array<{ fact: string; weight: number }> | string[]
  aspects?: Array<{ aspect: string; weight: number }>
  expected_reasonings?: string[]
  pass_threshold_percent?: number
  status?: 'pending' | 'running' | 'passed' | 'failed'
  actual?: any
  error?: string
  executionTime?: number
  score?: number
  details?: {
    criteria: Record<string, number> | any[]
    overall: number
    overall_display?: string
    individualFactDetails?: Array<{
      id: string
      score: string
      max_score: string
      reason: string
      weight: number
    }>
    individualAspectDetails?: Array<{
      id: string
      score: string
      max_score: string
      reason: string
      weight: number
    }>
    precisionDetails?: {
      score: string
      max_score: string
      reason: string
    }
    hard_rules_triggered: string[]
    rationale: string
  }
}

interface LogEntry {
  id: string
  timestamp: string
  message: string
  type: 'info' | 'success' | 'error'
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
  assertions: initialAssertions,
  onNavigate,
  hasPrevious = false,
  hasNext = false,
  currentIndex = 0,
  totalCount = 0,
}: VerificationRawModalProps) {
  const [assertions, setAssertions] = useState<SingleAssertion[]>([])
  const [expandedAssertions, setExpandedAssertions] = useState<Set<number>>(new Set())
  const [isRunning, setIsRunning] = useState(false)
  const [completedCount, setCompletedCount] = useState(0)
  const [executionLog, setExecutionLog] = useState<LogEntry[]>([])
  const [assertionStatuses, setAssertionStatuses] = useState<
    Record<number, 'pending' | 'running' | 'passed' | 'failed'>
  >({})
  
  // RDT-specific state: only used for RDT operators
  const [modelResponses, setModelResponses] = useState<Record<number, string>>({})
  const [modelResponsesErrors, setModelResponsesErrors] = useState<Record<number, string>>({})
  const textareaRefs = useRef<Record<number, HTMLTextAreaElement | null>>({})
  
  const executionLogRef = useRef<HTMLDivElement | null>(null)

  // RDT-specific helper: checks if operator requires model response input
  const requiresModelResponse = (operator: string) => {
    return RDT_OPERATORS.includes(operator)
  }

  // Initialize assertions when modal opens or assertions change
  useEffect(() => {
    if (isOpen && initialAssertions) {
      setAssertions(
        initialAssertions.map(assertion => ({
          ...assertion,
          status: 'pending' as const,
        }))
      )
      setExpandedAssertions(new Set())
      setCompletedCount(0)
      setExecutionLog([])
      setModelResponses({})
      setModelResponsesErrors({})
      setAssertionStatuses({})
    }
  }, [isOpen, initialAssertions])

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      return () => document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen, onClose])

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
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, hasPrevious, hasNext, onNavigate])

  // RDT-specific: Focus and scroll to first textarea when there are model response errors
  useEffect(() => {
    const hasErrors = Object.values(modelResponsesErrors).some(error => error && error.length > 0)
    if (hasErrors) {
      const firstErrorIndex = Object.keys(modelResponsesErrors).find(
        index =>
          modelResponsesErrors[Number(index)] && modelResponsesErrors[Number(index)].length > 0
      )

      if (firstErrorIndex !== undefined) {
        const errorIndex = Number(firstErrorIndex)
        setExpandedAssertions(prev => new Set([...prev, errorIndex]))

        const textareaRef = textareaRefs.current[errorIndex]
        if (textareaRef) {
          setTimeout(() => {
            textareaRef.scrollIntoView({
              behavior: 'smooth',
              block: 'center',
            })
            textareaRef.focus()
          }, 200)
        }
      }
    }
  }, [modelResponsesErrors])

  // Auto-scroll execution log to bottom when new entries are added
  useEffect(() => {
    if (executionLogRef.current) {
      executionLogRef.current.scrollTop = executionLogRef.current.scrollHeight
    }
  }, [executionLog])

  const addLogEntry = (message: string, type: 'info' | 'success' | 'error' = 'info') => {
    const timestamp = new Date().toLocaleTimeString('en-US', {
      hour12: true,
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
    })

    setExecutionLog(prev => [
      ...prev,
      {
        id: `${Date.now().toString()}-${Math.random().toString(36).substring(2, 11)}`,
        timestamp: `[${timestamp}]`,
        message,
        type,
      },
    ])
  }

  const toggleAssertionExpansion = (assertionIndex: number) => {
    setExpandedAssertions(prev => {
      const newSet = new Set(prev)
      if (newSet.has(assertionIndex)) {
        newSet.delete(assertionIndex)
      } else {
        newSet.add(assertionIndex)
      }
      return newSet
    })
  }

  const runAssertion = async (assertionIndex: number) => {
    const assertion = assertions[assertionIndex]
    if (!assertion) return

    // RDT-specific: Validate model response is provided for RDT operators
    if (requiresModelResponse(assertion.operator) && !modelResponses[assertionIndex]) {
      setModelResponsesErrors(prev => ({
        ...prev,
        [assertionIndex]: 'Please enter a model response for this assertion.',
      }))
      setExpandedAssertions(prev => new Set([...prev, assertionIndex]))
      return
    }

    addLogEntry(`Starting assertion: ${assertion.title || `Assertion ${assertionIndex + 1}`}`)

    setAssertions(prev =>
      prev.map((a, index) => (index === assertionIndex ? { ...a, status: 'running' } : a))
    )

    try {
      // Capture current localStorage data
      const localStorageData: Record<string, string> = {}
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key) {
          localStorageData[key] = localStorage.getItem(key) || ''
        }
      }

      // Convert localStorage data to a File object
      const dataStr = JSON.stringify(localStorageData, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      const localStorageFile = new File([dataBlob], 'localStorage.json', {
        type: 'application/json',
      })

      // Create form data for the API call
      const formData = new FormData()
      formData.append('taskId', promptId)
      formData.append('localStorageDump', localStorageFile)
      formData.append('assertion', JSON.stringify(assertion))

      // RDT-specific: Add model response only for RDT operators
      if (requiresModelResponse(assertion.operator) && modelResponses[assertionIndex]) {
        formData.append('modelResponse', modelResponses[assertionIndex])
      }

      // Call the get_actual_state endpoint
      const response = await fetch('/api/v1/get_actual_state', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`API call failed: ${response.statusText}`)
      }

      const result = await response.json()

      // Update assertion with the result
      setAssertions(prev =>
        prev.map((a, index) =>
          index === assertionIndex
            ? {
                ...a,
                status: result.result === 'pass' ? 'passed' : 'failed',
                actual: result.actual,
                error: result.error,
                executionTime: result.executionTime,
                score: result.score,
                details: result.details,
              }
            : a
        )
      )

      setAssertionStatuses(prev => ({
          ...prev,
        [assertionIndex]: result.result === 'pass' ? 'passed' : 'failed',
      }))

      if (result.result === 'pass') {
        addLogEntry(
          `Assertion ${assertionIndex + 1} PASSED: ${
            assertion.title || `Assertion ${assertionIndex + 1}`
          }`,
          'success'
        )
        addLogEntry(`Actual value: ${JSON.stringify(result.actual)}`)
        addLogEntry(`Expected value: ${JSON.stringify(result.expected)}`)
        addLogEntry(`Execution time: ${result.executionTime}ms`)
      } else {
        addLogEntry(
          `Assertion ${assertionIndex + 1} FAILED: ${
            assertion.title || `Assertion ${assertionIndex + 1}`
          }`,
          'error'
        )
        if (result.error) {
          addLogEntry(`Error: ${result.error}`)
        }
        addLogEntry(`Actual value: ${JSON.stringify(result.actual)}`)
        addLogEntry(`Expected value: ${JSON.stringify(result.expected)}`)
        addLogEntry(`Execution time: ${result.executionTime}ms`)
      }
      setCompletedCount(prev => prev + 1)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'

      setAssertions(prev =>
        prev.map((a, index) =>
          index === assertionIndex
            ? {
                ...a,
                status: 'failed',
                error: errorMessage,
                executionTime: 0,
              }
            : a
        )
      )

      addLogEntry(
        `Assertion ${assertionIndex + 1} FAILED: ${
          assertion.title || `Assertion ${assertionIndex + 1}`
        }`,
        'error'
      )
      addLogEntry(`Error: ${errorMessage}`)
    }
  }

  const runAllAssertions = async () => {
    setIsRunning(true)
    setCompletedCount(0)
    addLogEntry(`Starting execution of ${assertions.length} assertions`)

    // RDT-specific: Check for missing model responses before starting (only for RDT operators)
    for (let i = 0; i < assertions.length; i++) {
      if (requiresModelResponse(assertions[i].operator) && !modelResponses[i]) {
        setModelResponsesErrors(prev => ({
          ...prev,
          [i]: 'Please enter a model response for this assertion.',
        }))
        setExpandedAssertions(prev => new Set([...prev, i]))
        setIsRunning(false)
        return
      }
    }
    
    for (let i = 0; i < assertions.length; i++) {
      await runAssertion(i)
    }
    
    addLogEntry(`Execution completed. All assertions have been processed.`)
    setIsRunning(false)
  }

  const clearResults = () => {
    setAssertions(prev =>
      prev.map(a => ({
        ...a,
        status: 'pending' as const,
        actual: undefined,
        error: undefined,
        executionTime: undefined,
        score: undefined,
        details: undefined,
      }))
    )
    setAssertionStatuses({})
    setModelResponses({})
    setModelResponsesErrors({})
    setCompletedCount(0)
    setExecutionLog([])
    setTimeout(() => {
      addLogEntry('Results cleared')
    }, 0)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'passed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />
      case 'running':
        return (
          <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        )
      default:
        return <Clock className="w-5 h-5 text-gray-400" />
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'passed':
        return 'PASSED'
      case 'failed':
        return 'FAILED'
      case 'running':
        return 'RUNNING'
      default:
        return 'PENDING'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'passed':
        return 'text-green-600'
      case 'failed':
        return 'text-red-600'
      case 'running':
        return 'text-blue-600'
      default:
        return 'text-gray-600'
    }
  }

  const getTaskStatus = () => {
    const statusValues = Object.values(assertionStatuses)
    if (statusValues.length === 0) {
      return { status: 'pending', message: 'Ready to run', color: 'text-gray-500' }
    }

    if (statusValues.length !== assertions.length) {
      return {
        status: 'partial',
        message: `${statusValues.length} / ${assertions.length} assertions running`,
        color: 'text-yellow-600',
      }
    }

    if (statusValues.every(status => status === 'passed')) {
      return { status: 'passed', message: 'All assertions passed', color: 'text-green-600' }
    }

    const failedCount = statusValues.filter(status => status === 'failed').length
    return {
      status: 'failed',
      message: `${failedCount} / ${assertions.length} assertions failed`,
      color: 'text-red-600',
    }
  }

  const taskStatus = getTaskStatus()

  if (!isOpen) return null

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
              <div className={`px-3 py-1 rounded text-sm font-medium ${
                taskStatus.status === 'passed'
                  ? 'bg-green-100 text-green-800'
                  : taskStatus.status === 'failed'
                  ? 'bg-red-100 text-red-800'
                  : taskStatus.status === 'partial'
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-gray-100 text-gray-600'
                }`}>
                {taskStatus.message}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto space-y-5 p-5">
          {/* Prompt Section */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-gray-900">Prompt ID: {promptId}</h3>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono leading-relaxed">
                {prompt}
              </pre>
            </div>
          </div>

          {/* Assertions Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Assertions ({assertions.length})
                </h3>
              {assertions.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    onClick={runAllAssertions}
                    disabled={isRunning}
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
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
              {assertions.map((assertion, index) => {
                const isExpanded = expandedAssertions.has(index)

                return (
                <div
                  key={index}
                  id={`assertion-${index}`}
                  className="bg-white border border-gray-200 rounded-lg shadow-sm"
                >
                    <div className="p-4">
                  <div
                        className="flex items-center justify-between cursor-pointer"
                    onClick={() => toggleAssertionExpansion(index)}
                  >
                    <div className="flex items-center gap-3 flex-1">
                          {getStatusIcon(assertion.status || 'pending')}
                      <div className="flex-1">
                            <h4 className="font-medium text-gray-900">
                          {assertion.title || `Assertion ${index + 1}`}
                            </h4>
                            <p className="text-sm text-gray-500 font-mono">
                              {assertion.operator}
                              {assertion.path && ` - ${assertion.path}`}
                            </p>
                        </div>
                        </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                            onClick={e => {
                          e.stopPropagation()
                          runAssertion(index)
                        }}
                            disabled={(assertion.status || 'pending') === 'running'}
                            className="bg-green-600 hover:bg-green-700 text-white text-sm px-3 py-1 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Run
                      </Button>
                          <button
                            onClick={() => toggleAssertionExpansion(index)}
                            className="p-1 hover:bg-gray-100 rounded"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                    </div>
                  </div>

                      {isExpanded && (
                        <div className="mt-4 space-y-4">
                          {/* RDT-specific: Model response textarea - only shown for RDT operators */}
                          {requiresModelResponse(assertion.operator) && (
                            <div className="space-y-2">
                              <label className="block text-sm font-medium text-gray-700">
                                Model Response:
                              </label>
                              <Textarea
                                ref={el => {
                                  textareaRefs.current[index] = el
                                }}
                                className={`w-full h-24 ${
                                  modelResponsesErrors[index]
                                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                                    : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
                                }`}
                                placeholder="Enter model response"
                                value={modelResponses[index] || ''}
                                onChange={e => {
                                  setModelResponses(prev => ({
                                    ...prev,
                                    [index]: e.target.value,
                                  }))
                                  if (modelResponsesErrors[index]) {
                                    setModelResponsesErrors(prev => ({
                                      ...prev,
                                      [index]: '',
                                    }))
                                  }
                                }}
                                onFocus={() => {
                                  if (modelResponsesErrors[index]) {
                                    setModelResponsesErrors(prev => ({
                                      ...prev,
                                      [index]: '',
                                    }))
                                  }
                                }}
                              />
                              {modelResponsesErrors[index] && (
                                <div className="text-sm text-red-600">
                                  {modelResponsesErrors[index]}
                                </div>
                              )}
                            </div>
                          )}

                      <div>
                            <h5 className="font-medium text-gray-900 mb-2">Assertion Details:</h5>
                            <div className="bg-gray-50 rounded p-3">
                              <pre className="text-xs text-gray-700 whitespace-pre-wrap">
                          {JSON.stringify(assertion, null, 2)}
                        </pre>
                            </div>
                      </div>

                        <div>
                            <h5 className="font-medium text-gray-900 mb-2">Verification Result:</h5>
                            <div className="bg-gray-50 rounded p-3">
                              <div className="flex items-center gap-2 mb-2">
                                {getStatusIcon(assertion.status || 'pending')}
                                <span className={`font-medium ${getStatusColor(assertion.status || 'pending')}`}>
                                  {getStatusText(assertion.status || 'pending')}
                                  {assertion.executionTime && ` (${assertion.executionTime}ms)`}
                                </span>
                              </div>
                              <div className="text-sm text-gray-600 space-y-1">
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <span className="font-medium">Operator:</span> {assertion.operator}
                                  </div>
                                  <div>
                                    <span className="font-medium">Result:</span>
                                    <span
                                      className={`ml-1 ${
                                        assertion.status === 'passed'
                                          ? 'text-green-600'
                                          : assertion.status === 'failed'
                                          ? 'text-red-600'
                                          : 'text-gray-600'
                                      }`}
                                    >
                                      {assertion.status === 'passed'
                                        ? 'pass'
                                        : assertion.status === 'failed'
                                        ? 'fail'
                                        : 'pending'}
                                </span>
                            </div>
                                </div>
                                {assertion.error && (
                                  <div className="bg-red-100 text-red-800 p-2 rounded text-xs">
                                    <span className="font-medium">Error:</span> {assertion.error}
                                  </div>
                                )}
                                
                                {/* RDT-specific: Enhanced result display for RDT operators */}
                                {requiresModelResponse(assertion.operator) ? (
                                  <div className="space-y-3">
                                    <div>
                                      <span className="font-medium">Model Response:</span>
                                      <div className="mt-1 p-2 bg-gray-100 rounded text-xs font-mono overflow-y-auto">
                                        {assertion.actual !== undefined
                                          ? JSON.stringify(assertion.actual)
                                          : 'N/A'}
                                      </div>
                                    </div>
                                    {assertion.details && (
                                      <div className="space-y-2">
                                        <div>
                                          <span className="font-medium">Rationale:</span>
                                          <div className="mt-1 p-2 bg-gray-100 rounded text-xs font-mono overflow-y-auto">
                                            {assertion.details.rationale}
                                          </div>
                                        </div>
                                        <div>
                                          <span className="font-medium">Overall Score:</span>
                                          <div className="mt-1 p-2 bg-blue-50 rounded text-xs font-mono overflow-y-auto">
                                            {assertion.details.overall_display || 
                                             (assertion.actual && assertion.actual.overall_score) || 
                                             `${Math.round(assertion.score || 0)}/5`}
                                          </div>
                                        </div>
                                        <div>
                                          <span className="text-xs text-gray-600">
                                            {assertion.operator === 'FACTUAL_VERIFICATION' && 'Individual Fact Scores:'}
                                            {assertion.operator === 'REASONING_QUALITY' && 'Individual Aspect Scores:'}
                                            {assertion.operator === 'INFORMATION_PRECISION' && 'Precision Details:'}
                                          </span>
                                          <div className="space-y-2 mt-1">
                                            {/* Display individual fact/aspect scores for new format */}
                                            {(assertion.operator === 'FACTUAL_VERIFICATION' || assertion.operator === 'REASONING_QUALITY') && 
                                             assertion.actual && Array.isArray(assertion.actual.fact_scores || assertion.actual.aspect_scores) ? (
                                              (assertion.actual.fact_scores || assertion.actual.aspect_scores).map((item: any, index: number) => (
                                                <div key={index} className="p-3 bg-gray-50 rounded border text-xs">
                                                  <div className="flex justify-between items-start mb-2">
                                                    <span className="font-medium text-blue-700">{item.id || `Item ${index + 1}`}</span>
                                                    <span className="bg-blue-100 px-2 py-1 rounded font-mono text-xs">
                                                      {typeof item.score === 'string' && item.score.includes('/') 
                                                        ? item.score 
                                                        : `${item.score}/${item.max_score || '5'}`}
                                                    </span>
                                                  </div>
                                                  <div className="text-gray-700">
                                                    <span className="font-medium">Reasoning:</span> {item.reason}
                                                  </div>
                                                  {item.weight && (
                                                    <div className="text-gray-500 text-xs mt-1">
                                                      Weight: {item.weight}
                                                    </div>
                                                  )}
                                                </div>
                                              ))
                                            ) : assertion.operator === 'INFORMATION_PRECISION' && assertion.actual && assertion.actual.reason ? (
                                              /* Display INFORMATION_PRECISION details */
                                              <div className="p-3 bg-gray-50 rounded border text-xs">
                                                <div className="flex justify-between items-start mb-2">
                                                  <span className="font-medium text-blue-700">Precision Score</span>
                                                  <span className="bg-blue-100 px-2 py-1 rounded font-mono text-xs">
                                                    {(() => {
                                                      const score = assertion.actual.score || assertion.actual.overall_score;
                                                      return typeof score === 'string' && score.includes('/') 
                                                        ? score 
                                                        : `${score}/${assertion.actual.max_score || '5'}`;
                                                    })()}
                                                  </span>
                                                </div>
                                                <div className="text-gray-700">
                                                  <span className="font-medium">Reasoning:</span> {assertion.actual.reason}
                                                </div>
                                              </div>
                                            ) : (
                                              /* Fallback to legacy format */
                                              assertion.details.criteria &&
                                              Object.entries(assertion.details.criteria).map(([key, value]) => (
                                                <div
                                                  key={key}
                                                  className="p-2 bg-gray-100 rounded text-xs font-mono"
                                                >
                                                  <span className="font-medium capitalize">{key}:</span>{' '}
                                                  {String(value)}
                                                </div>
                                              ))
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  /* Standard result display for non-RDT operators with diff viewer */
                                  <div className="space-y-3">
                                    {/* Diff Viewer - shows visual comparison of actual vs expected */}
                                    {assertion.status !== 'pending' && (assertion.actual !== undefined || assertion.expected !== undefined) ? (
                                      <DiffViewer
                                        actual={assertion.actual}
                                        expected={assertion.expected}
                                        maxHeight="max-h-[400px]"
                                        showLegend={true}
                                        title="Actual vs Expected Comparison"
                                      />
                                    ) : (
                                      /* Simple display before running or if no results */
                                      <div className="grid grid-cols-2 gap-2">
                                        <div>
                                          <span className="font-medium">Actual:</span>
                                          <span className="ml-1 font-mono text-xs">
                                            {assertion.actual !== undefined
                                              ? String(assertion.actual)
                                              : 'N/A'}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="font-medium">Expected:</span>
                                          <span className="ml-1 font-mono text-xs">
                                            {assertion.expected !== undefined
                                              ? String(assertion.expected)
                                              : 'N/A'}
                                          </span>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                                {assertion.executionTime !== undefined && (
                                  <div>
                                    <span className="font-medium">Execution Time:</span> {assertion.executionTime}ms
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                </div>
                )
              })}
            </div>
          </div>

          {/* Execution Log */}
          {assertions.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-gray-900">Execution Log</h3>
              <div
                ref={executionLogRef}
                className="bg-gray-100 border border-gray-200 rounded-lg p-4 font-mono text-sm max-h-56 overflow-auto"
              >
                {executionLog.length === 0 ? (
                  <div className="text-gray-500 italic">
                    No execution log entries yet. Run some assertions to see the log.
                  </div>
                ) : (
                  executionLog.map(entry => (
                    <div
                      key={entry.id}
                      className={`mb-1 ${
                        entry.type === 'success'
                          ? 'text-green-600'
                          : entry.type === 'error'
                          ? 'text-red-600'
                          : 'text-gray-700'
                      }`}
                    >
                      <span className="text-gray-500">{entry.timestamp}</span> {entry.message}
                    </div>
                  ))
                )}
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

