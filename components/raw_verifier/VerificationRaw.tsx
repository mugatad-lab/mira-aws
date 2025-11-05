"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Download } from "lucide-react"
import { VerificationRawModal } from "@/components/raw_verifier/VerificationRawModal"
import { useAppState } from "@/hooks/use-app-state"

interface SelectedPrompt {
  promptId: string
  prompt: string
  assertions: any[]
}

interface AssertionsData {
  [taskId: string]: {
    prompt: string
    assertions: any[]
  }
}

export function VerificationRaw() {
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedPrompt, setSelectedPrompt] = useState<SelectedPrompt | null>(null)
  const [assertions, setAssertions] = useState<AssertionsData>({})
  const [loading, setLoading] = useState(true)
  const { state } = useAppState()

  // Fetch filtered assertions from API
  useEffect(() => {
    const fetchAssertions = async () => {
      try {
        const response = await fetch('/api/v1/get_expected_state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}) // No taskId = get all tasks
        })
        
        if (response.ok) {
          const data = await response.json()
          setAssertions(data.verifiers || {})
        } else {
          console.error('Failed to fetch assertions:', response.statusText)
        }
      } catch (error) {
        console.error('Error fetching assertions:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchAssertions()
  }, [])

  // Get all prompt IDs in order
  const promptIds = Object.keys(assertions)
  const currentIndex = selectedPrompt ? promptIds.indexOf(selectedPrompt.promptId) : -1

  const handleOpenVerifier = (promptId: string) => {
    if (assertions[promptId]) {
      setSelectedPrompt({
        promptId,
        prompt: assertions[promptId].prompt,
        assertions: assertions[promptId].assertions,
      })
      setModalOpen(true)
    }
  }

  const handleCloseModal = () => {
    setModalOpen(false)
    setSelectedPrompt(null)
  }

  const handleNavigate = (direction: 'prev' | 'next') => {
    if (!selectedPrompt) return
    
    const newIndex = direction === 'prev' ? currentIndex - 1 : currentIndex + 1
    if (newIndex >= 0 && newIndex < promptIds.length) {
      const newPromptId = promptIds[newIndex]
      if (assertions[newPromptId]) {
        setSelectedPrompt({
          promptId: newPromptId,
          prompt: assertions[newPromptId].prompt,
          assertions: assertions[newPromptId].assertions,
        })
      }
    }
  }

  const downloadLocalStorage = () => {
    try {
      // Collect all localStorage data 
      const localStorageData: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          localStorageData[key] = localStorage.getItem(key) || '';
        }
      }
      
      // Create a blob with all localStorage data
      const blob = new Blob([JSON.stringify(localStorageData, null, 2)], {
        type: 'application/json'
      });
      
      // Create download link
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'localStorage.json';
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up
      URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('Error downloading localStorage:', error);
      alert('Error downloading localStorage: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }

  const clearResults = () => {
    localStorage.clear()
    window.location.reload()
  }

  useEffect(() => {
    document.title = "Raw Verifier - Mira"
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-5 py-7">
        {/* Header Section */}
        <div className="flex justify-between items-center mb-7">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Declarative Raw Verifier {!loading && `(${promptIds.length} tasks)`}
            </h1>
            <p className="text-gray-600 text-base">
              Test and debug individual and full assertions with comprehensive verification tools
              {!loading && promptIds.length < 9 && (
                <span className="text-blue-600 font-medium"> • Filtered by TASK_IDs</span>
              )}
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={downloadLocalStorage}
              variant="outline"
              className="bg-white border-gray-300 hover:bg-gray-50 text-gray-700"
            >
              <Download className="h-4 w-4 mr-2" />
              Download State
            </Button>
            <Button
              onClick={clearResults}
              className="bg-slate-700 hover:bg-slate-800 text-white transition-colors duration-200"
            >
              Clear Results
            </Button>
          </div>
        </div>

        {/* Task List */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="text-lg text-gray-600">Loading assertions...</div>
            </div>
          ) : promptIds.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-gray-600 mb-2">No tasks available</div>
              <div className="text-sm text-gray-500">Check your environment variables or assertions data</div>
            </div>
          ) : (
            Object.entries(assertions).map(([promptId, taskData], index) => (
            <div
              key={promptId}
              className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200"
            >
              <div className="p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="flex items-center justify-center w-8 h-8 bg-gray-100 rounded text-sm font-bold text-gray-600">
                      #{index + 1}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">Prompt ID:</span>
                        <span className="text-base font-semibold text-gray-800">{promptId}</span>
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={() => handleOpenVerifier(promptId)}
                    className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 font-medium transition-colors duration-200"
                  >
                    Open verifier
                  </Button>
                </div>
              </div>
            </div>
            ))
          )}
        </div>
      </div>

      {/* Verification Modal */}
      {selectedPrompt && (
        <VerificationRawModal
          isOpen={modalOpen}
          onClose={handleCloseModal}
          promptId={selectedPrompt.promptId}
          prompt={selectedPrompt.prompt}
          assertions={selectedPrompt.assertions}
          onNavigate={handleNavigate}
          hasPrevious={currentIndex > 0}
          hasNext={currentIndex < promptIds.length - 1}
          currentIndex={currentIndex}
          totalCount={promptIds.length}
        />
      )}
    </div>
  )
}
