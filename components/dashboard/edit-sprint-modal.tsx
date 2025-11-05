"use client";

import { useEffect, useState } from "react";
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
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface EditSprintModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sprint?: {
    id: string;
    name: string;
    goal?: string;
    startDate?: string;
    endDate?: string;
  } | null;
  onUpdate: (updates: { id: string; name: string; startDate?: Date | null; endDate?: Date | null; goal?: string }) => void;
}

export default function EditSprintModal({ open, onOpenChange, sprint, onUpdate }: EditSprintModalProps) {
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [goal, setGoal] = useState("");
  const [duration, setDuration] = useState<string>("2 weeks");

  const inferDuration = (s: Date | null, e: Date | null): string => {
    if (!s || !e) return "2 weeks";
    const dayMs = 24 * 60 * 60 * 1000;
    const diffDays = Math.round((e.getTime() - s.getTime()) / dayMs);
    if (diffDays === 7) return "1 week";
    if (diffDays === 14) return "2 weeks";
    if (diffDays === 21) return "3 weeks";
    if (diffDays === 28) return "4 weeks";
    return "Custom";
  };

  const computeEndDate = (s: Date, d: string): Date => {
    const end = new Date(s);
    switch (d) {
      case "1 week":
        end.setDate(end.getDate() + 7);
        break;
      case "2 weeks":
        end.setDate(end.getDate() + 14);
        break;
      case "3 weeks":
        end.setDate(end.getDate() + 21);
        break;
      case "4 weeks":
        end.setDate(end.getDate() + 28);
        break;
      default:
        break;
    }
    return end;
  };

  useEffect(() => {
    if (sprint) {
      setName(sprint.name || "");
      setGoal(sprint.goal || "");
      setStartDate(sprint.startDate ? new Date(sprint.startDate) : null);
      setEndDate(sprint.endDate ? new Date(sprint.endDate) : null);
      setDuration(inferDuration(sprint.startDate ? new Date(sprint.startDate) : null, sprint.endDate ? new Date(sprint.endDate) : null));
    }
  }, [sprint]);

  // Recalculate end date when start date or duration changes (non-Custom)
  useEffect(() => {
    if (duration !== "Custom" && startDate) {
      setEndDate(computeEndDate(startDate, duration));
    }
  }, [startDate, duration]);

  const handleCancel = () => {
    // Reset to incoming sprint values and close
    if (sprint) {
      setName(sprint.name || "");
      setGoal(sprint.goal || "");
      setStartDate(sprint.startDate ? new Date(sprint.startDate) : null);
      setEndDate(sprint.endDate ? new Date(sprint.endDate) : null);
    }
    onOpenChange(false);
  };

  const handleUpdate = () => {
    if (!sprint) return;
    onUpdate({ id: sprint.id, name, startDate, endDate, goal });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogContent className="sm:max-w-[520px] z-50 bg-white border border-gray-200 shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">Edit sprint</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-gray-600">Required fields are marked with an asterisk *</p>

          <div className="space-y-2">
            <Label htmlFor="sprint-name">Sprint name <span className="text-red-500">*</span></Label>
            <Input
              id="sprint-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sprint name"
              className="border border-gray-300"
            />
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <Label htmlFor="duration">Duration <span className="text-red-500">*</span></Label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger id="duration">
                <SelectValue placeholder="Select duration" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1 week">1 week</SelectItem>
                <SelectItem value="2 weeks">2 weeks</SelectItem>
                <SelectItem value="3 weeks">3 weeks</SelectItem>
                <SelectItem value="4 weeks">4 weeks</SelectItem>
                <SelectItem value="Custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Start date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn("w-full justify-start text-left font-normal", !startDate && "text-muted-foreground")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={startDate ?? undefined} onSelect={(d) => setStartDate(d ?? null)} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label>End date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    disabled={duration !== "Custom"}
                    className={cn("w-full justify-start text-left font-normal", !endDate && "text-muted-foreground", duration !== "Custom" && "opacity-70")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={endDate ?? undefined} onSelect={(d) => setEndDate(d ?? null)} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="goal">Sprint goal</Label>
            <Textarea id="goal" value={goal} onChange={(e) => setGoal(e.target.value)} rows={3} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="ghost" onClick={handleCancel}>Cancel</Button>
          <Button variant="default" className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleUpdate} disabled={!sprint || !name.trim()}>Update</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}


