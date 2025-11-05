import React from 'react';
import { Badge } from '@/components/ui/badge';
import { getPriorityColor } from '@/lib/design-system';

interface PriorityBadgeProps {
  priority: 'High' | 'Medium' | 'Low';
  className?: string;
}

const priorityConfig = {
  High: {
    label: 'High',
    className: 'bg-error-50 text-error-700 border-error-300',
    icon: '🔴',
  },
  Medium: {
    label: 'Medium',
    className: 'bg-warning-50 text-warning-700 border-warning-300',
    icon: '🟡',
  },
  Low: {
    label: 'Low',
    className: 'bg-success-50 text-success-700 border-success-300',
    icon: '🟢',
  },
};

export function PriorityBadge({ priority, className = '' }: PriorityBadgeProps) {
  const config = priorityConfig[priority];
  
  return (
    <Badge
      variant="outline"
      className={`rounded-full border px-2 py-0.5 text-xs font-medium ${config.className} ${className}`}
    >
      {config.icon} {config.label}
    </Badge>
  );
}

export function PriorityDot({ priority, className = '' }: PriorityBadgeProps) {
  const color = getPriorityColor(priority);
  
  return (
    <div
      className={`w-3 h-3 rounded-full ${className}`}
      style={{ backgroundColor: color }}
    />
  );
} 