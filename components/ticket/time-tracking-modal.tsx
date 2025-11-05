"use client"

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { X, Info, CalendarIcon, Clock } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";

interface TimeTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (timeSpent: string, timeRemaining: string, dateStarted?: Date, workDescription?: string) => void;
  ticketTitle?: string;
  currentTimeSpent?: number; // in minutes
  currentTimeEstimate?: number; // in minutes
  lastLoggedWork?: {
    timeSpent: string;
    timeRemaining: string;
    dateStarted?: Date;
    workDescription?: string;
  };
}

export default function TimeTrackingModal({
  isOpen,
  onClose,
  onSave,
  ticketTitle,
  currentTimeSpent = 0,
  currentTimeEstimate = 0,
  lastLoggedWork,
}: TimeTrackingModalProps) {
  const [timeSpent, setTimeSpent] = useState("");
  const [timeRemaining, setTimeRemaining] = useState("");
  const [dateStarted, setDateStarted] = useState<Date | undefined>(new Date());
  const [workDescription, setWorkDescription] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedTime, setSelectedTime] = useState("18:42"); // Default time

  // Generate time options in 30-minute increments
  const generateTimeOptions = () => {
    const times = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        times.push(timeString);
      }
    }
    return times;
  };

  const timeOptions = generateTimeOptions();

  // Parse time string to minutes for calculations
  const parseTimeToMinutes = (timeStr: string): number => {
    if (!timeStr.trim()) return 0;
    
    let totalMinutes = 0;
    const regex = /(\d+)([wdhm])/g;
    let match;
    
    while ((match = regex.exec(timeStr)) !== null) {
      const value = parseInt(match[1]);
      const unit = match[2];
      
      switch (unit) {
        case 'w':
          totalMinutes += value * 7 * 24 * 60; // weeks to minutes
          break;
        case 'd':
          totalMinutes += value * 24 * 60; // days to minutes
          break;
        case 'h':
          totalMinutes += value * 60; // hours to minutes
          break;
        case 'm':
          totalMinutes += value; // minutes
          break;
      }
    }
    
    return totalMinutes;
  };

  // Format minutes to readable string
  const formatMinutesToString = (minutes: number): string => {
    if (minutes === 0) return "";
    
    const weeks = Math.floor(minutes / (7 * 24 * 60));
    const days = Math.floor((minutes % (7 * 24 * 60)) / (24 * 60));
    const hours = Math.floor((minutes % (24 * 60)) / 60);
    const mins = minutes % 60;
    
    let result = "";
    if (weeks > 0) result += `${weeks}w `;
    if (days > 0) result += `${days}d `;
    if (hours > 0) result += `${hours}h `;
    if (mins > 0) result += `${mins}m`;
    
    return result.trim();
  };

  // Calculate progress for the blue bar
  const calculateProgress = () => {
    const spentMinutes = parseTimeToMinutes(timeSpent);
    const remainingMinutes = parseTimeToMinutes(timeRemaining);
    const totalEstimate = currentTimeEstimate;
    
    if (spentMinutes === 0) return 0;
    if (remainingMinutes > 0) {
      // When time remaining is set, show progress based on spent vs (spent + remaining)
      return Math.min((spentMinutes / (spentMinutes + remainingMinutes)) * 100, 100);
    } else if (totalEstimate > 0) {
      // When no time remaining set, show progress based on spent vs original estimate
      return Math.min((spentMinutes / totalEstimate) * 100, 100);
    } else {
      // No estimate, show a default progress
      return Math.min(spentMinutes / 480, 100); // 8 hours as default
    }
  };

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      // If there's last logged work, populate the form
      if (lastLoggedWork) {
        setTimeSpent(lastLoggedWork.timeSpent || "");
        setTimeRemaining(lastLoggedWork.timeRemaining || "");
        setDateStarted(lastLoggedWork.dateStarted || new Date());
        setWorkDescription(lastLoggedWork.workDescription || "");
      } else {
        // Reset to empty state
        setTimeSpent("");
        setTimeRemaining("");
        setDateStarted(new Date());
        setWorkDescription("");
        setSelectedTime("18:42");
      }
    }
  }, [isOpen, lastLoggedWork]);

  const handleSave = () => {
    // Combine date and time
    let finalDateStarted = dateStarted;
    if (dateStarted && selectedTime) {
      const [hours, minutes] = selectedTime.split(':').map(Number);
      finalDateStarted = new Date(dateStarted);
      finalDateStarted.setHours(hours, minutes, 0, 0);
    }
    
    onSave(timeSpent, timeRemaining, finalDateStarted, workDescription);
    onClose();
  };

  const handleCancel = () => {
    onClose();
  };

  const handleClearDateTime = () => {
    setDateStarted(new Date());
    setSelectedTime("18:42");
  };

  const progress = calculateProgress();
  const hasTimeSpent = timeSpent.trim().length > 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className="sm:max-w-md z-[9999] bg-white border-2 border-gray-200 shadow-2xl"
        aria-describedby="time-tracking-description"
      >
        <DialogTitle className="flex items-center justify-between text-gray-900 font-semibold">
          <span>Time tracking</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-6 w-6 p-0"
          >
            <X className="w-4 h-4" />
          </Button>
        </DialogTitle>
        
        <DialogDescription id="time-tracking-description" className="sr-only">
          Time tracking modal for logging work hours and time spent on tasks
        </DialogDescription>

        <div className="space-y-4">
          {/* Blue Progress Bar - appears when time spent is entered */}
          {hasTimeSpent && (
            <>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-in-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              {/* Time Summary - shows entered time values */}
              <div className="flex justify-between text-sm text-gray-600 mb-4">
                <span>{timeSpent} logged</span>
                {timeRemaining && <span>{timeRemaining} remaining</span>}
              </div>
            </>
          )}

          {/* Time Spent and Time Remaining - Parallel Layout */}
          <div className="grid grid-cols-2 gap-4">
            {/* Time Spent */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Time spent
              </label>
              <Input
                value={timeSpent}
                onChange={(e) => setTimeSpent(e.target.value)}
                placeholder="e.g., 2h 30m"
                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 bg-white"
              />
            </div>

            {/* Time Remaining */}
            <div className="space-y-2">
              <div className="flex items-center space-x-1">
                <label className="text-sm font-medium text-gray-700">
                  Time remaining
                </label>
                <Info className="w-4 h-4 text-gray-400" />
              </div>
              <Input
                value={timeRemaining}
                onChange={(e) => setTimeRemaining(e.target.value)}
                placeholder="e.g., 1h 45m"
                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 bg-white"
              />
            </div>
          </div>

          {/* Format Instructions */}
          <div className="text-sm text-gray-600">
            Use the format: 2w 4d 6h 45m
          </div>

          {/* Format Legend */}
          <div className="text-sm text-gray-600 space-y-1">
            <div>• w = weeks</div>
            <div>• d = days</div>
            <div>• h = hours</div>
            <div>• m = minutes</div>
          </div>

          {/* Date Started and Work Description - appears when time spent is entered, positioned at bottom */}
          {hasTimeSpent && (
            <div className="space-y-4 pt-4 border-t border-gray-200">
              {/* Date Started with Time */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Date started *
                </label>
                <div className="relative">
                  <Input
                    value={dateStarted ? format(dateStarted, "dd/MM/yyyy") : "Select date"}
                    readOnly
                    className="pr-16 pl-4 border-gray-300 bg-white cursor-pointer"
                    onClick={() => setShowDatePicker(true)}
                  />
                  
                  {/* Calendar Icon positioned after the date - clickable */}
                  <Popover open={showDatePicker} onOpenChange={setShowDatePicker}>
                    <PopoverTrigger asChild>
                      <div className="absolute inset-y-0 left-1/2 transform -translate-x-1/2 flex items-center">
                        <CalendarIcon 
                          className="w-4 h-4 text-gray-400 cursor-pointer hover:text-blue-600" 
                        />
                      </div>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 z-[10000]" align="start" sideOffset={5}>
                      <Calendar
                        mode="single"
                        selected={dateStarted}
                        onSelect={(date) => {
                          setDateStarted(date);
                          setShowDatePicker(false);
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  
                  {/* Time positioned between calendar icon and cross icon */}
                  <Popover open={showTimePicker} onOpenChange={setShowTimePicker}>
                    <PopoverTrigger asChild>
                      <div className="absolute inset-y-0 right-[140px] flex items-center">
                        <span className="text-gray-900 cursor-pointer hover:text-blue-600">
                          {selectedTime || "Select time"}
                        </span>
                      </div>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 z-[10000]" align="start" sideOffset={5}>
                      <div className="max-h-60 overflow-y-auto p-2">
                        {timeOptions.map((time) => (
                          <div
                            key={time}
                            className={`px-3 py-2 cursor-pointer hover:bg-gray-100 rounded ${
                              selectedTime === time ? 'bg-blue-100 text-blue-700' : ''
                            }`}
                            onClick={() => {
                              setSelectedTime(time);
                              setShowTimePicker(false);
                            }}
                          >
                            {time}
                          </div>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                  
                  {/* Clear Button on Right - only show when date or time is selected */}
                  {(dateStarted || selectedTime !== "18:42") && (
                    <div className="absolute inset-y-0 right-0 flex items-center pr-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 hover:bg-gray-100"
                        onClick={handleClearDateTime}
                      >
                        <X className="w-4 h-4 text-gray-500" />
                      </Button>
                    </div>
                  )}
                </div>
                
                {/* Date Picker Popover */}
                {/* Removed as it's now handled by PopoverTrigger */}

                {/* Time Picker Popover */}
                {/* Removed as it's now handled by PopoverTrigger */}
              </div>

              {/* Work Description */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Work description
                </label>
                <Textarea
                  value={workDescription}
                  onChange={(e) => setWorkDescription(e.target.value)}
                  placeholder="Type /ai for Atlassian Intelligence or @ to..."
                  className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 bg-white resize-none"
                  rows={3}
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button
              variant="outline"
              onClick={handleCancel}
              className="border-gray-300 text-gray-700 hover:bg-gray-50 bg-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!timeSpent.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              Save
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
