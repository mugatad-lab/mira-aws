'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface BacklogInsightsProps {
  onClose?: () => void;
}

export default function BacklogInsights({ onClose }: BacklogInsightsProps) {
  const { state } = useAppState();
  const allSprints = state.jiraState.sprints || [];
  const currentProjectId = state.uiState.currentProject?.id;
  const sprints = useMemo(() => {
    if (!currentProjectId) return [] as typeof allSprints;
    const projectSprintsFromProject = (state.uiState.currentProject?.sprints || []) as any[];
    const byBoardProject = allSprints.filter((s) => {
      const board = state.jiraState.boards.find(b => b.id === s.boardId);
      return board?.projectId === currentProjectId;
    });
    // Union unique by id
    const map = new Map<string, any>();
    [...projectSprintsFromProject, ...byBoardProject].forEach((s: any) => map.set(s.id, s));
    return Array.from(map.values());
  }, [allSprints, currentProjectId, state.uiState.currentProject?.sprints]);
  const [selectedSprintId, setSelectedSprintId] = useState<string | undefined>(undefined);

  // Keep selected sprint within the filtered list
  useEffect(() => {
    if (!sprints.some((s) => s.id === selectedSprintId)) {
      setSelectedSprintId(sprints[0]?.id);
    }
  }, [sprints, selectedSprintId]);

  const sprintTickets = useMemo(() => {
    if (!selectedSprintId) return [] as any[];
    return state.jiraState.tickets.filter(t => t.sprintId === selectedSprintId);
  }, [selectedSprintId, state.jiraState.tickets]);

  // Work type breakdown for selected sprint (only types present in sprint)
  const workType = useMemo(() => {
    const totalItems = sprintTickets.length;
    const byType = sprintTickets.reduce<Record<string, number>>((acc, t) => {
      const key = String(t.type);
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    const entries = Object.entries(byType);
    const top = entries.length > 0 ? entries.reduce((a, b) => (a[1] >= b[1] ? a : b)) : null;
    return { totalItems, byType, topKey: top?.[0] || null };
  }, [sprintTickets]);

  const getTypeColor = (k: string) => {
    const key = k.toLowerCase();
    if (key === 'task') return 'bg-blue-500';
    if (key === 'bug') return 'bg-red-500';
    if (key === 'story') return 'bg-purple-500';
    if (key === 'request') return 'bg-yellow-500';
    if (key === 'feature') return 'bg-orange-500';
    return 'bg-gray-400';
  };

  return (
    <div className="space-y-4">
      {/* Sprint selector */}
      <div>
        <div className="text-sm text-text-secondary mb-2">Sprint</div>
        <Select value={selectedSprintId} onValueChange={setSelectedSprintId}>
          <SelectTrigger>
            <SelectValue placeholder="Select sprint" />
          </SelectTrigger>
          <SelectContent>
            {sprints.map(s => (
              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Sprint commitment card (static info) */}
      <div className="border rounded-md p-4">
        <div className="text-lg font-semibold">Sprint commitment</div>
        <div className="mt-2 text-base font-semibold">Add estimates to plan sprints with more accuracy</div>
        <div className="mt-3 text-sm text-text-secondary max-w-prose">
          This insight compares how much effort was allocated to a sprint against how much was completed, so you can plan sprints more effectively.{' '}
          <a href="#" className="text-blue-600 hover:underline">Learn more</a>
        </div>
      </div>

      {/* Work type breakdown card */}
      <div className="border rounded-md p-4">
        <div className="text-lg font-semibold">Work type breakdown</div>
        <div className="text-sm text-text-secondary mt-1">Shows distribution of work types allocated to this sprint.</div>
        <div className="mt-3 space-y-3">
          {Object.keys(workType.byType).length === 0 ? (
            <div className="text-sm text-text-tertiary">No work items in the selected sprint.</div>
          ) : (
            Object.entries(workType.byType).sort((a,b)=>b[1]-a[1]).map(([k, v]) => {
              const pct = workType.totalItems === 0 ? 0 : Math.round((v / workType.totalItems) * 100);
              const isTop = workType.topKey === k;
              return (
                <div key={k}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className={`capitalize ${isTop ? 'font-semibold' : ''}`}>{k}{isTop && <span className="ml-2 text-[10px] text-orange-600 bg-orange-50 border border-orange-200 rounded px-1 py-0.5">Top</span>}</span>
                    <span className="text-text-tertiary">{v} ({pct}%)</span>
                  </div>
                  <div className="h-2 bg-neutral-100 rounded" title={`${k}: ${v} items (${pct}%)`}>
                    <div className={`h-2 rounded ${getTypeColor(k)}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}


