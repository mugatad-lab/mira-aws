import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckSquare, BookOpen, Zap, Bug, Target, Tags, PlusSquare, CornerDownLeft } from 'lucide-react';
import { TicketType } from '@/hooks/types';
import { useAppState } from '@/hooks/use-app-state';

interface MiniTicketCreationFormProps {
  onSave: (title: string, type: TicketType) => void;
  onCancel: () => void;
}

const MiniTicketCreationForm: React.FC<MiniTicketCreationFormProps> = ({ onSave, onCancel }) => {
  // Get current filter state
  const { state } = useAppState();
  
  // Determine prefilled type from current filters
  const getPrefilledType = (): TicketType => {
    const selectedTypes = state.uiState.filters.selectedTypes;
    // Only prefill if exactly one type is selected
    return selectedTypes.length === 1 ? selectedTypes[0] as TicketType : TicketType.Task;
  };
  // Determine prefilled priority from current filters
  const getPrefilledPriority = () => {
    const selectedPriorities = state.uiState.filters.selectedPriorities;
    return selectedPriorities.length === 1 ? selectedPriorities[0] : undefined;
  };

  // Determine prefilled status from current filters
  const getPrefilledStatus = () => {
    const selectedStatuses = state.uiState.filters.selectedStatuses;
    return selectedStatuses.length === 1 ? selectedStatuses[0] : undefined;
  };
  
  const getTypeIcon = (type: TicketType) => {
    switch (type) {
      case TicketType.Task:
        return <CheckSquare className="w-4 h-4 text-blue-600" />;
      case TicketType.Story:
        return <BookOpen className="w-4 h-4 text-green-600" />;
      case TicketType.Epic:
        return <Zap className="w-4 h-4 text-purple-600" />;
      case TicketType.Bug:
        return <Bug className="w-4 h-4 text-red-600" />;
      case TicketType.Subtask:
        return <PlusSquare className="w-4 h-4 text-green-600" />;
      case TicketType.Request:
        return <Target className="w-4 h-4 text-orange-600" />;
      case TicketType.Feature:
        return <Tags className="w-4 h-4 text-indigo-600" />;
      default:
        return <CheckSquare className="w-4 h-4 text-gray-600" />;
    }
  };

  // Get all available ticket types from the enum, excluding Subtask for creation
  const availableTicketTypes = Object.values(TicketType).filter(type => type !== TicketType.Subtask);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<TicketType>(getPrefilledType());
  
  // Update type when filters change
  useEffect(() => {
    const prefilledType = getPrefilledType();
    setType(prefilledType);
  }, [state.uiState.filters.selectedTypes]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = () => {
    if (title.trim()) {
      onSave(title.trim(), type);
      setTitle('');
      // Reset type to current filter state after saving
      setType(getPrefilledType());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  return (
    <div className="bg-white border-2 border-blue-500 rounded-md p-3 shadow-lg">
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="What needs to be done?"
        className="border-0 p-0 text-sm focus-visible:ring-0 focus-visible:ring-offset-0 pr-8 mb-8"
        onKeyDown={handleKeyDown}
        autoFocus
      />
      <div className="relative">
        <div className="absolute left-1 bottom-1">
          <div className="flex items-center">
            <Select value={type} onValueChange={(value) => setType(value as TicketType)}>
              <SelectTrigger className="w-[40px] h-6 text-xs border-none p-0 focus:ring-0">
                <SelectValue>
                  <div className="flex items-center gap-1">
                    {getTypeIcon(type)}
                    {/* <span className="capitalize text-xs">{type}</span> */}
                  </div>
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="start" side="bottom" sideOffset={4}>
                {availableTicketTypes.map((itemType) => (
                  <SelectItem key={itemType} value={itemType}>
                    <div className="flex items-center gap-2">
                      {getTypeIcon(itemType)}
                      <span className="capitalize">{itemType}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="absolute right-1 bottom-1">
          <CornerDownLeft 
            className={`w-3 h-3 transition-colors ${
              title.trim() 
                ? "text-gray-400 cursor-pointer hover:text-gray-600" 
                : "text-gray-200 cursor-not-allowed"
            }`}
            onClick={title.trim() ? handleSave : undefined}
          />
        </div>
      </div>
    </div>
  );
};

export default MiniTicketCreationForm; 