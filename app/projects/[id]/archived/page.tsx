"use client";

import { use, useEffect, useMemo, useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ProjectHeader from "@/components/dashboard/project-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Filter, Search } from "lucide-react";

interface PageProps {
  params: { id: string };
}

export default function ArchivedWorkItemsPage({ params }: PageProps) {
  const resolved = use(params as any) as { id: string };
  const projectId = resolved.id;
  const { state } = useAppState();
  const router = useRouter();

  // If the Archived tab hasn't been added to navigation, redirect to Board
  useEffect(() => {
    const tabs = state.uiState.customNavTabs?.[projectId] || [];
    if (!tabs.includes("Archived work items")) {
      router.replace(`/projects/${projectId}/board`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, state.uiState.customNavTabs]);

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);

  const archived = useMemo(
    () =>
      state.jiraState.tickets.filter(
        (t) => t.projectId === projectId && t.isArchived
      ),
    [state.jiraState.tickets, projectId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return archived;
    return archived.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        (t.reporter?.name || "").toLowerCase().includes(q)
    );
  }, [archived, query]);

  const allSelected =
    selected.length > 0 && selected.length === filtered.length;
  const toggleSelectAll = (checked: boolean) => {
    setSelected(checked ? filtered.map((t) => t.id) : []);
  };
  const toggleRow = (id: string, checked: boolean) => {
    setSelected((prev) =>
      checked
        ? Array.from(new Set([...prev, id]))
        : prev.filter((i) => i !== id)
    );
  };

  const { dispatch } = useAppState();
  const handleRestore = () => {
    if (selected.length === 0) return;
    const now = new Date().toISOString();
    const currentUser = state.jiraState.users[0]; // Get current user for history logging

    selected.forEach((id) => {
      const t = state.jiraState.tickets.find((tt) => tt.id === id);
      if (t && currentUser) {
        // Add history item for restoring
        dispatch({
          type: "ADD_HISTORY_ITEM",
          payload: {
            author: currentUser,
            action: "restore" as any,
            field: "archived",
            oldValue: "true",
            newValue: "false",
            ticket: t,
          },
        });

        // Update ticket to restore it
        dispatch({
          type: "UPDATE_TICKET",
          payload: { ...t, isArchived: false, updatedAt: now } as any,
        });
      }
    });
    setSelected([]);
  };

  // Remove the tab from views once user opened the archived page (UX: it moves from Views to Navigation)
  if (
    (state.uiState.customNavTabs?.[projectId] || []).includes(
      "Archived work items"
    )
  ) {
    // No-op; it already exists in navigation. Optionally we could remove from the dropdown list when selected.
  }

  return (
    <div className="flex flex-col h-screen bg-jira-primary">
      <ProjectHeader
        activeTab="archived"
        projectName={state.uiState.currentProject?.name}
      />
      <div className="flex-1 overflow-auto p-6">
        <div className="bg-white border border-gray-200 rounded-sm overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Archived work items</h2>
              <Button variant="outline" className="gap-2">
                <Filter className="w-4 h-4" /> Filter
              </Button>
            </div>
            <div className="mt-4 relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search work items"
                className="pl-9"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={(v) => toggleSelectAll(Boolean(v))}
                    />
                  </TableHead>
                  <TableHead className="w-16">Type</TableHead>
                  <TableHead>Key</TableHead>
                  <TableHead>Summary</TableHead>
                  <TableHead>Reporter</TableHead>
                  <TableHead>Date archived</TableHead>
                  <TableHead>Archived by</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center text-gray-500 py-10"
                    >
                      No archived work items
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="align-middle">
                        <Checkbox
                          checked={selected.includes(t.id)}
                          onCheckedChange={(v) => toggleRow(t.id, Boolean(v))}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="w-5 h-5 rounded-sm bg-green-100 text-green-700 flex items-center justify-center text-[10px] font-bold">
                          {t.type?.toString()?.charAt(0).toUpperCase()}
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold">{t.id}</TableCell>
                      <TableCell>{t.title}</TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <Avatar className="h-6 w-6 mr-2">
                            <AvatarImage src={t.reporter?.avatar} />
                            <AvatarFallback>
                              {t.reporter?.initials}
                            </AvatarFallback>
                          </Avatar>
                          {t.reporter?.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2 py-1 rounded border border-gray-200 text-xs text-gray-700 bg-gray-50">
                          {new Date(t.updatedAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <Avatar className="h-6 w-6 mr-2">
                            <AvatarImage src={t.reporter?.avatar} />
                            <AvatarFallback>
                              {t.reporter?.initials}
                            </AvatarFallback>
                          </Avatar>
                          {t.reporter?.name}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Selection toolbar */}
        {selected.length > 0 && (
          <div className="fixed left-1/2 -translate-x-1/2 bottom-6 bg-gray-800 text-white rounded-md shadow-lg">
            <div className="flex items-center gap-6 px-6 py-3">
              <span>
                {selected.length} item{selected.length > 1 ? "s" : ""} selected
              </span>
              <Button
                onClick={handleRestore}
                className="bg-white text-gray-900 hover:bg-gray-100"
              >
                Restore
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
