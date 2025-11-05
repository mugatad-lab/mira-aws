"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trophy } from "lucide-react";
import React from "react";

interface CompleteSprintModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sprint?: {
    id: string;
    title: string;
    tickets: any[];
  } | null;
  availableSprints?: Array<{
    id: string;
    name: string;
  }>;
  onCompleteSprint: (sprintData: {
    sprintId: string;
    moveOpenItemsTo: string; // 'new-sprint', 'backlog', or sprint ID
  }) => void;
}

export default function CompleteSprintModal({
  open,
  onOpenChange,
  sprint,
  availableSprints = [],
  onCompleteSprint,
}: CompleteSprintModalProps) {
  const [moveOpenItemsTo, setMoveOpenItemsTo] = useState<string>("new-sprint");
  const [isClosing, setIsClosing] = useState(false);

  // Reset closing state when modal opens/closes
  React.useEffect(() => {
    if (!open) {
      setIsClosing(false);
    }
  }, [open]);

  // Calculate completed vs open work items
  const completedItems = sprint?.tickets?.filter(ticket => ticket.status === 'done') || [];
  const openItems = sprint?.tickets?.filter(ticket => ticket.status !== 'done') || [];

  const handleCompleteSprint = () => {
    if (!sprint) return;
    
    setIsClosing(true);
    onCompleteSprint({
      sprintId: sprint.id,
      moveOpenItemsTo,
    });
  };

  const handleCancel = () => {
    // Reset form to original values
    setMoveOpenItemsTo("new-sprint");
    onOpenChange(false);
  };

  // Don't render the modal if it's in closing state
  if (isClosing) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] z-50 bg-white border border-gray-200 shadow-lg">
        {/* Trophy icon */}
        <div className="flex justify-center pt-4 pb-2">
          <div className="w-16 h-16 bg-gradient-to-b from-yellow-400 to-yellow-500 rounded-lg flex items-center justify-center">
            <Trophy className="w-8 h-8 text-white" />
          </div>
        </div>

        <DialogHeader className="text-center">
          <DialogTitle className="text-xl font-semibold">
            Complete {sprint?.title || 'Sprint'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Sprint summary */}
          <div className="text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              This sprint contains{" "}
              <span className="font-semibold text-foreground">
                {completedItems.length} completed work item{completedItems.length !== 1 ? "s" : ""}
              </span>{" "}
              and{" "}
              <span className="font-semibold text-foreground">
                {openItems.length} open work item{openItems.length !== 1 ? "s" : ""}.
              </span>
            </p>
          </div>

          {/* Explanation */}
          <div className="space-y-3 text-sm text-muted-foreground">
            <ul className="space-y-2 list-disc list-inside">
              <li>
                Completed work items includes everything in the last column on the board,{" "}
                <span className="text-blue-600 font-medium">Done</span>.
              </li>
              <li>
                Open work items includes everything from any other column on the board.
                Move these to a new sprint or the backlog.
              </li>
            </ul>
          </div>

          {/* Move open items section */}
          {openItems.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="move-items" className="text-sm font-medium">
                Move open work items to
              </Label>
              <Select value={moveOpenItemsTo} onValueChange={setMoveOpenItemsTo}>
                <SelectTrigger>
                  <SelectValue placeholder="Select destination" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new-sprint">
                    New sprint
                  </SelectItem>
                  <SelectItem value="backlog">
                    Backlog
                  </SelectItem>
                  {availableSprints.map((availableSprint) => (
                    <SelectItem key={availableSprint.id} value={availableSprint.id}>
                      {availableSprint.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex justify-end space-x-2 pt-4">
          <Button variant="ghost" onClick={handleCancel}>
            Cancel
          </Button>
          <Button
            onClick={handleCompleteSprint}
            disabled={!sprint}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Complete sprint
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
