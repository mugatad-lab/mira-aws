"use client"

import React, { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { X, Calendar } from 'lucide-react'
import { Epic } from '@/hooks/types'

interface EditEpicDatesModalProps {
  isOpen: boolean
  onClose: () => void
  epic: Epic | null
  onSave: (epicId: string, startDate: string | null, dueDate: string | null) => void
}

export default function EditEpicDatesModal({
  isOpen,
  onClose,
  epic,
  onSave
}: EditEpicDatesModalProps) {
  const [startDate, setStartDate] = useState<string>('')
  const [dueDate, setDueDate] = useState<string>('')

  // Update form when epic changes
  useEffect(() => {
    if (epic) {
      // Convert ISO strings to date input format (YYYY-MM-DD)
      setStartDate(epic.startDate ? epic.startDate.split('T')[0] : '')
      setDueDate(epic.dueDate ? epic.dueDate.split('T')[0] : '')
    }
  }, [epic])

  const handleSave = () => {
    if (!epic) return
    
    // Convert empty strings to null, otherwise convert to ISO string
    const startDateValue = startDate ? new Date(startDate).toISOString() : null
    const dueDateValue = dueDate ? new Date(dueDate).toISOString() : null
    
    onSave(epic.id, startDateValue, dueDateValue)
    onClose()
  }

  const handleCancel = () => {
    onClose()
  }

  if (!epic) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] p-0 bg-white">
        {/* Header */}
        <div className="flex items-center justify-between p-6 pb-4">
          <DialogTitle className="text-lg font-semibold text-gray-900">
            Edit Dates
          </DialogTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 hover:bg-gray-100"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Epic Info */}
        <div className="px-6 pb-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span className="text-purple-600">⚡</span>
            <span className="font-medium">{epic.id}</span>
            <span>{epic.name}</span>
          </div>
        </div>

        {/* Current Dates Display */}
        <div className="px-6 pb-4">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <div className="text-sm font-medium text-gray-700 mb-1">Start date</div>
              <div className="text-sm text-gray-500">
                {epic.startDate ? new Date(epic.startDate).toLocaleDateString() : 'None'}
              </div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-700 mb-1">Due date</div>
              <div className="text-sm text-gray-500">
                {epic.dueDate ? new Date(epic.dueDate).toLocaleDateString() : 'None'}
              </div>
            </div>
          </div>
        </div>

        {/* Date Inputs */}
        <div className="px-6 pb-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Start date
              </label>
              <div className="relative">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full pr-10"
                  placeholder="None"
                />
                <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Due date
              </label>
              <div className="relative">
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full pr-10"
                  placeholder="None"
                />
                <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-gray-50 border-t">
          <Button
            variant="outline"
            onClick={handleCancel}
            className="px-4 py-2"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white"
          >
            Confirm
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}