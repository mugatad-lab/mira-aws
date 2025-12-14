"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

// 10 color options for column colors (excludes default colors from DEFAULT_BOARD_COLUMN_COLORS)
const COLUMN_COLOR_OPTIONS: string[] = [
  "#EF4444", // Red
  "#8B5CF6", // Purple
  "#EC4899", // Pink
  "#06B6D4", // Cyan
  "#F97316", // Orange
  "#84CC16", // Lime
  "#14B8A6", // Teal
  "#A855F7", // Violet
  "#0EA5E9", // Sky Blue
  "#DC2626", // Dark Red
];

interface AddColumnButtonProps {
  onCreateColumn: (columnName: string, color: string) => void;
  usedColors?: string[];
}

export default function AddColumnButton({
  onCreateColumn,
  usedColors = [],
}: AddColumnButtonProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [columnName, setColumnName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter out colors that are already used by existing columns
  const availableColors = COLUMN_COLOR_OPTIONS.filter(
    (color) => !usedColors.includes(color)
  );

  const [selectedColor, setSelectedColor] = useState(
    availableColors[0] || COLUMN_COLOR_OPTIONS[0]
  );

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  // Update selected color when available colors change
  useEffect(() => {
    if (!availableColors.includes(selectedColor)) {
      setSelectedColor(availableColors[0] || COLUMN_COLOR_OPTIONS[0]);
    }
  }, [availableColors, selectedColor]);

  const handleAddClick = () => {
    setIsEditing(true);
    setColumnName("");
    setSelectedColor(availableColors[0] || COLUMN_COLOR_OPTIONS[0]);
  };

  const handleSave = () => {
    if (columnName.trim()) {
      onCreateColumn(columnName.trim(), selectedColor);
      setIsEditing(false);
      setColumnName("");
      setSelectedColor(availableColors[0] || COLUMN_COLOR_OPTIONS[0]);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setColumnName("");
    setSelectedColor(availableColors[0] || COLUMN_COLOR_OPTIONS[0]);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      handleCancel();
    }
  };

  if (isEditing) {
    return (
      <div className="min-w-[280px] p-4 bg-white rounded-lg shadow-sm border border-neutral-200">
        <div className="space-y-3">
          <Input
            ref={inputRef}
            value={columnName}
            onChange={(e) => setColumnName(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Enter list name..."
            className="w-full text-sm border-neutral-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />

          {/* Color Picker - Only show colors not already used */}
          {availableColors.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-neutral-600">
                Board Color
              </label>
              <div className="flex flex-wrap gap-2">
                {availableColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={cn(
                      "w-7 h-7 rounded-full transition-all duration-150 hover:scale-110",
                      selectedColor === color
                        ? "ring-2 ring-offset-2 ring-blue-500"
                        : "hover:ring-2 hover:ring-offset-1 hover:ring-neutral-300"
                    )}
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <Button
              onClick={handleSave}
              size="sm"
              disabled={!columnName.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 h-auto text-xs font-medium"
            >
              Add
            </Button>
            <Button
              onClick={handleCancel}
              size="sm"
              variant="ghost"
              className="px-2 py-1.5 h-auto hover:bg-neutral-100"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-2">
      <Button
        onClick={handleAddClick}
        variant="ghost"
        className="w-full h-8 bg-neutral-100 hover:bg-neutral-200 transition-colors duration-200 flex items-center justify-center text-neutral-600 hover:text-neutral-800 rounded-md border-0"
      >
        <Plus className="w-4 h-4 mr-1" />
      </Button>
    </div>
  );
}
