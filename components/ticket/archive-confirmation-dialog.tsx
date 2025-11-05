"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

interface ArchiveConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  ticketTitle?: string;
  isLoading?: boolean;
}

export default function ArchiveConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  ticketTitle = "this work item",
  isLoading = false,
}: ArchiveConfirmationDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-lg bg-white border border-gray-200 shadow-xl">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-sm bg-yellow-100 p-1.5">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
            </div>
            <div className="space-y-2">
              <DialogTitle className="text-left text-xl font-semibold text-gray-900">
                Move to archive?
              </DialogTitle>
              <p className="text-left text-sm text-gray-700">
                You&apos;re about to archive <span className="font-medium text-blue-600">{ticketTitle}</span>.
              </p>
              <DialogDescription asChild>
                <div className="text-left text-sm text-gray-600 space-y-2">
                  <p>This work item and any subtasks will be archived. You won&apos;t be able to edit them.</p>
                  <p>They will no longer appear in your board or backlog. You can view archived items under <span className="font-medium">Archived work items</span>.</p>
                </div>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogFooter className="flex flex-row-reverse gap-3 mt-4">
          <Button
            onClick={onConfirm}
            disabled={isLoading}
            className="bg-yellow-500 hover:bg-yellow-600 text-white border-yellow-500 px-4 py-2"
          >
            {isLoading ? "Archiving..." : "Archive"}
          </Button>
          <DialogClose asChild>
            <Button
              onClick={onClose}
              disabled={isLoading}
              variant="outline"
              className="border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2"
            >
              Cancel
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
} 