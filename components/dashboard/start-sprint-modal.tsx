"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, X } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import React from "react";

interface StartSprintModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sprint?: {
    id: string;
    title: string;
    tickets: any[];
  } | null;
  onStartSprint: (sprintData: {
    name: string;
    duration: string;
    startDate: Date;
    endDate: Date;
    goal: string;
  }) => void;
}

export default function StartSprintModal({
  open,
  onOpenChange,
  sprint,
  onStartSprint,
}: StartSprintModalProps) {
  const [sprintName, setSprintName] = useState(sprint?.title || "");
  const [duration, setDuration] = useState("2 weeks");
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [goal, setGoal] = useState("");
  const [isClosing, setIsClosing] = useState(false);

  // Update sprintName when sprint changes
  React.useEffect(() => {
    if (sprint) {
      setSprintName(sprint.title);
    }
  }, [sprint]);

  // Reset closing state when modal opens/closes
  React.useEffect(() => {
    if (!open) {
      setIsClosing(false);
    }
  }, [open]);

  // Calculate end date based on duration and start date
  const getEndDate = () => {
    const endDate = new Date(startDate);
    switch (duration) {
      case "1 week":
        endDate.setDate(endDate.getDate() + 7);
        break;
      case "2 weeks":
        endDate.setDate(endDate.getDate() + 14);
        break;
      case "3 weeks":
        endDate.setDate(endDate.getDate() + 21);
        break;
      case "4 weeks":
        endDate.setDate(endDate.getDate() + 28);
        break;
      default:
        endDate.setDate(endDate.getDate() + 14);
    }
    return endDate;
  };

  const handleStartSprint = () => {
    setIsClosing(true);
    onStartSprint({
      name: sprintName,
      duration,
      startDate,
      endDate: getEndDate(),
      goal,
    });
  };

  const handleCancel = () => {
    // Reset form to original values
    setSprintName(sprint?.title || "");
    setDuration("2 weeks");
    setStartDate(new Date());
    setGoal("");
    onOpenChange(false);
  };

  // Don't render the modal if it's in closing state
  if (isClosing) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] z-50 bg-white border border-gray-200 shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">
            Start Sprint
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Work items count */}
          {sprint && (
            <p className="text-sm text-muted-foreground">
              {sprint.tickets.length} work item
              {sprint.tickets.length !== 1 ? "s" : ""} will be included in this
              sprint.
            </p>
          )}

          <p className="text-sm text-muted-foreground">
            Required fields are marked with an asterisk *
          </p>

          {/* Sprint name */}
          <div className="space-y-2">
            <Label htmlFor="sprint-name">
              Sprint name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="sprint-name"
              value={sprintName}
              onChange={(e) => setSprintName(e.target.value)}
              placeholder="Enter sprint name"
              className="border border-gray-300 p-2 rounded"
            />
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <Label htmlFor="duration">
              Duration <span className="text-red-500">*</span>
            </Label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger>
                <SelectValue placeholder="Select duration" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1 week">1 week</SelectItem>
                <SelectItem value="2 weeks">2 weeks</SelectItem>
                <SelectItem value="3 weeks">3 weeks</SelectItem>
                <SelectItem value="4 weeks">4 weeks</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Start date */}
          <div className="space-y-2">
            <Label htmlFor="start-date">
              Start date <span className="text-red-500">*</span>
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !startDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? (
                    format(startDate, "PPP")
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={(date) => date && setStartDate(date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* End date (read-only, calculated) */}
          <div className="space-y-2">
            <Label htmlFor="end-date">End date</Label>
            <div className="flex items-center space-x-2">
              <Input
                id="end-date"
                value={format(getEndDate(), "PPP")}
                readOnly
                className="bg-muted"
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10"
                onClick={() => setStartDate(new Date())}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Sprint goal */}
          <div className="space-y-2">
            <Label htmlFor="goal">Sprint goal</Label>
            <Textarea
              id="goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Enter sprint goal (optional)"
              rows={3}
            />
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex justify-end space-x-2 pt-4">
          <Button variant="ghost" onClick={handleCancel}>
            Cancel
          </Button>
          <Button
            onClick={handleStartSprint}
            disabled={!sprint || !sprintName.trim()}
          >
            Start
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}