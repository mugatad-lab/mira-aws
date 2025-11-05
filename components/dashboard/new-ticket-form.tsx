import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckSquare, BookOpen, Zap, Bug, Target, Tags, PlusSquare } from 'lucide-react';
import { Ticket } from '@/hooks/types';

// Assuming Ticket['type'] will be defined, let's use a string for now if not.
// For now, let's define the type explicitly for the form.
type TicketType = 'Task' | 'Bug' | 'Story' | 'Request' | 'Feature';

interface NewTicketFormProps {
  onSave: (title: string, type: TicketType) => void;
  onCancel: () => void;
}

const NewTicketForm: React.FC<NewTicketFormProps> = ({ onSave, onCancel }) => {
  const getTypeIcon = (type: TicketType) => {
    switch (type) {
      case 'Task':
        return <CheckSquare className="w-4 h-4 text-blue-600" />;
      case 'Story':
        return <BookOpen className="w-4 h-4 text-green-600" />;
      case 'Request':
        return <Target className="w-4 h-4 text-orange-600" />;
      case 'Feature':
        return <Tags className="w-4 h-4 text-indigo-600" />;
      case 'Bug':
        return <Bug className="w-4 h-4 text-red-600" />;
      default:
        return <CheckSquare className="w-4 h-4 text-gray-600" />;
    }
  };
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TicketType>('Task');

  const handleSave = () => {
    if (title.trim()) {
      onSave(title.trim(), type);
    }
  };

  return (
    <div className="p-2 bg-white border border-blue-500 rounded-sm flex items-center gap-2 shadow-md">
      <Select value={type} onValueChange={(value) => setType(value as TicketType)}>
        <SelectTrigger className="w-[140px] h-8 text-xs">
          <SelectValue>
            <div className="flex items-center gap-2">
              {getTypeIcon(type)}
              <span>{type}</span>
            </div>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {(['Task', 'Story', 'Bug', 'Request', 'Feature'] as const).map((itemType) => (
            <SelectItem key={itemType} value={itemType}>
              <div className="flex items-center gap-2">
                {getTypeIcon(itemType)}
                <span>{itemType}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="What needs to be done?"
        className="h-8 text-sm"
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSave();
          if (e.key === 'Escape') onCancel();
        }}
        autoFocus
      />
      <div className="flex items-center gap-1">
        <Button size="sm" onClick={handleSave} className="h-8 px-3 text-xs">
          Save
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel} className="h-8 px-3 text-xs">
          Cancel
        </Button>
      </div>
    </div>
  );
};

export default NewTicketForm;
