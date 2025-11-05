import React from 'react';
import { Badge } from '@/components/ui/badge';
import { getStatusColor } from '@/lib/design-system';

interface StatusBadgeProps {
  status: 'todo' | 'in-progress' | 'testing' | 'done' | 'bugs';
  className?: string;
}

const statusConfig = {
  todo: {
    label: 'TO DO',
    className: 'bg-neutral-100 text-neutral-700 border-neutral-300',
  },
  'in-progress': {
    label: 'IN PROGRESS',
    className: 'bg-primary-50 text-primary-700 border-primary-300',
  },
  testing: {
    label: 'TESTING',
    className: 'bg-warning-50 text-warning-700 border-warning-300',
  },
  done: {
    label: 'DONE',
    className: 'bg-success-50 text-success-700 border-success-300',
  },
  bugs: {
    label: 'BUGS',
    className: 'bg-error-50 text-error-700 border-error-300',
  },
};

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const config = statusConfig[status];
  
  return (
    <Badge
      variant="outline"
      className={`rounded-full border px-2 py-0.5 text-xs font-medium ${config.className} ${className}`}
    >
      {config.label}
    </Badge>
  );
}

export function StatusDot({ status, className = '' }: StatusBadgeProps) {
  const color = getStatusColor(status);
  
  return (
    <div
      className={`w-3 h-3 rounded-full ${className}`}
      style={{ backgroundColor: color }}
    />
  );
} 