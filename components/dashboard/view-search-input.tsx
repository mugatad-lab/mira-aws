'use client';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X } from 'lucide-react';

interface ViewSearchInputProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  placeholder: string;
}

export default function ViewSearchInput({
  searchQuery,
  onSearchChange,
  placeholder,
}: ViewSearchInputProps) {
  const handleClear = () => {
    onSearchChange('');
  };

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-tertiary w-4 h-4" />
      <Input
        placeholder={placeholder}
        className="pl-10 pr-8 bg-white border-border-primary text-text-primary placeholder-text-tertiary w-48 rounded-sm h-8 text-sm"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      {searchQuery && (
        <Button
          variant="ghost"
          size="sm"
          className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 hover:bg-neutral-100 rounded-sm"
          onClick={handleClear}
          title="Clear search"
        >
          <X className="w-3 h-3 text-text-tertiary hover:text-text-primary" />
        </Button>
      )}
    </div>
  );
} 