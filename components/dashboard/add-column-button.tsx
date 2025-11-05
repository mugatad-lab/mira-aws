'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Check, X } from 'lucide-react';

interface AddColumnButtonProps {
  onCreateColumn: (columnName: string) => void;
}

export default function AddColumnButton({ onCreateColumn }: AddColumnButtonProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [columnName, setColumnName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const handleAddClick = () => {
    setIsEditing(true);
    setColumnName('');
  };

  const handleSave = () => {
    if (columnName.trim()) {
      onCreateColumn(columnName.trim());
      setIsEditing(false);
      setColumnName('');
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setColumnName('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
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
