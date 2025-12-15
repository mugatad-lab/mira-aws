"use client";

import { useMemo, useState } from "react";
import {
  type Ticket,
  TicketType,
  StatusCategory,
  type User,
  TicketPriority,
  SprintStatus,
} from "@/hooks/types";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Settings2,
  Search,
  ChevronDown,
  Plus,
  CheckSquare,
  Bug as BugIcon,
  BookOpen,
  Zap,
  Calendar as CalendarIcon,
  UserRound,
  Target,
  Tags,
  PlusSquare,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useAppState } from "@/hooks/use-app-state";
import { PriorityDot } from "@/lib/ui-utils/priority-badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type ColumnKey =
  | "work"
  | "assignee"
  | "reporter"
  | "priority"
  | "status"
  | "resolution"
  | "created"
  | "updated"
  | "dueDate";

const allColumns: { key: ColumnKey; label: string }[] = [
  { key: "work", label: "Work" },
  { key: "assignee", label: "Assignee" },
  { key: "reporter", label: "Reporter" },
  { key: "priority", label: "Priority" },
  { key: "status", label: "Status" },
  { key: "resolution", label: "Resolution" },
  { key: "created", label: "Created" },
  { key: "updated", label: "Updated" },
  { key: "dueDate", label: "Due date" },
];

interface AllWorkTableProps {
  tickets: Ticket[];
  defaultStatus?: StatusCategory;
}

export default function AllWorkTable({
  tickets,
  defaultStatus,
}: AllWorkTableProps) {
  const { state, dispatch } = useAppState();

  // Get board columns for dynamic status options
  const currentBoard = state.jiraState.boards[0]; // or get the current project's board
  const boardColumns = currentBoard?.boardColumns || [];

  const [visible, setVisible] = useState<Record<ColumnKey, boolean>>({
    work: true,
    assignee: true,
    reporter: true,
    priority: true,
    status: true,
    resolution: true,
    created: true,
    updated: true,
    dueDate: true,
  });
  const [open, setOpen] = useState(false);
  const [columnSearch, setColumnSearch] = useState("");
  const [tableSearch, setTableSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [createType, setCreateType] = useState<TicketType>(TicketType.Task);
  const [newTitle, setNewTitle] = useState("");
  const [createDueDate, setCreateDueDate] = useState<Date | undefined>(
    undefined
  );
  const [createAssignee, setCreateAssignee] = useState<User | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const cols = useMemo(
    () => allColumns.filter((c) => visible[c.key]),
    [visible]
  );
  const filteredColumnOptions = useMemo(
    () =>
      allColumns.filter((c) =>
        c.label.toLowerCase().includes(columnSearch.toLowerCase())
      ),
    [columnSearch]
  );

  // Handle ticket click to open details pane
  const handleTicketClick = (ticket: Ticket) => {
    dispatch({ type: "SET_SELECTED_TICKET", payload: ticket });
  };

  // Column widths for responsive layout; scrolls horizontally if total exceeds viewport
  const colWidth: Record<ColumnKey, number> = {
    work: 480,
    assignee: 160,
    reporter: 160,
    priority: 120,
    status: 140,
    resolution: 140,
    created: 150,
    updated: 150,
    dueDate: 150,
  };

  const gridTemplate = useMemo(() => {
    const parts = ["48px"]; // checkbox column
    cols.forEach((c) => parts.push(`${colWidth[c.key]}px`));
    parts.push("120px"); // configure button column
    return parts.join(" ");
  }, [cols]);

  // Filter tickets by a simple search query across common fields
  const filteredTickets = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return tickets;
    return tickets.filter((t) => {
      const id = t.id?.toLowerCase() || "";
      const title = (t.title || "").toLowerCase();
      const assignee = (t.assignee?.name || "").toLowerCase();
      const reporter = (t.reporter?.name || "").toLowerCase();
      const priority = String(t.priority || "").toLowerCase();
      const status = String(t.status || "").toLowerCase();
      return (
        id.includes(q) ||
        title.includes(q) ||
        assignee.includes(q) ||
        reporter.includes(q) ||
        priority.includes(q) ||
        status.includes(q)
      );
    });
  }, [tickets, tableSearch]);

  const allSelected =
    filteredTickets.length > 0 && selectedIds.length === filteredTickets.length;
  const toggleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? filteredTickets.map((t) => t.id) : []);
  };
  const toggleRow = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked
        ? Array.from(new Set([...prev, id]))
        : prev.filter((x) => x !== id)
    );
  };
  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    // Capture tickets before deletion for history logging
    const toDelete = state.jiraState.tickets.filter((t) =>
      selectedIds.includes(t.id)
    );
    toDelete.forEach((t) => {
      dispatch({ type: "DELETE_TICKET", payload: t.id });
      const author = state.jiraState.users[0];
      if (author) {
        dispatch({
          type: "ADD_HISTORY_ITEM",
          payload: {
            author: author as any,
            action: "DELETE" as any,
            field: "ticket",
            oldValue: t.title,
            ticket: t as any,
          },
        });
      }
    });
    setSelectedIds([]);
    // Toast notification
    dispatch({
      type: "ADD_TOAST",
      payload: {
        id: `toast-${Date.now()}`,
        title: "Deleted",
        description: "Selected work item(s) were deleted.",
        open: true,
      },
    });
    // Auto-dismiss after a few seconds
    const tid = setTimeout(() => {
      dispatch({ type: "DISMISS_TOAST" });
    }, 2500);
    // Optional cleanup if component unmounts soon
    setTimeout(() => clearTimeout(tid), 3000);
  };

  const normalizePriority = (p: any): "High" | "Medium" | "Low" => {
    const v = String(p);
    if (v === "Highest" || v === "High") return "High";
    if (v === "Lowest" || v === "Low") return "Low";
    return "Medium";
  };

  // Create status options from board columns with fallback
  const statusOptions: Array<{ key: StatusCategory | string; label: string }> =
    boardColumns.length > 0
      ? boardColumns.map((column) => ({
          key: column.type,
          label: column.name,
        }))
      : [
          { key: "todo", label: "To do" },
          { key: "in-progress", label: "In progress" },
          { key: "testing", label: "Testing" },
          { key: "done", label: "Done" },
          { key: "bugs", label: "Bugs" },
        ];

  // Dynamic status color mapping
  const statusColorMap: Record<string, string> =
    boardColumns.length > 0
      ? boardColumns.reduce((acc, column) => {
          // Use the same color mapping logic as other components
          switch (column.type) {
            case "in-progress":
              acc[column.type] = "bg-blue-500";
              break;
            case "done":
              acc[column.type] = "bg-green-500";
              break;
            case "testing":
              acc[column.type] = "bg-amber-500";
              break;
            case "bugs":
              acc[column.type] = "bg-red-500";
              break;
            case "todo":
              acc[column.type] = "bg-gray-400";
              break;
            default:
              acc[column.type] = "bg-gray-400";
          }
          return acc;
        }, {} as Record<string, string>)
      : {
          todo: "bg-gray-400",
          "in-progress": "bg-blue-500",
          testing: "bg-amber-500",
          done: "bg-green-500",
          bugs: "bg-red-500",
        };

  const typeMeta: Record<
    TicketType,
    { label: string; color: string; Icon: any }
  > = {
    [TicketType.Task]: {
      label: "Task",
      color: "text-blue-600",
      Icon: CheckSquare,
    },
    [TicketType.Bug]: { label: "Bug", color: "text-red-600", Icon: BugIcon },
    [TicketType.Story]: {
      label: "Story",
      color: "text-green-600",
      Icon: BookOpen,
    },
    [TicketType.Epic]: { label: "Epic", color: "text-purple-600", Icon: Zap },
    [TicketType.Subtask]: {
      label: "Subtask",
      color: "text-green-600",
      Icon: PlusSquare,
    },
    [TicketType.Request]: {
      label: "Request",
      color: "text-orange-600",
      Icon: Target,
    },
    [TicketType.Feature]: {
      label: "Feature",
      color: "text-indigo-600",
      Icon: Tags,
    },
  } as const;

  const handleCreate = () => {
    const title = newTitle.trim();
    if (!title) return;
    const project = state.uiState.currentProject || state.jiraState.projects[0];
    const board =
      state.jiraState.boards.find((b) => b.projectId === project?.id) ||
      state.jiraState.boards[0];
    if (!project || !board) return;

    // Find the most recently created active sprint to assign the ticket to
    const activeSprints = state.jiraState.sprints
      .filter(
        (sprint) =>
          sprint.status === SprintStatus.InProgress &&
          sprint.boardId === board.id
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    const activeSprint = activeSprints[0]; // Get the most recently created active sprint

    // const now = new Date().toISOString(); // Not used currently
    const reporter = state.jiraState.users[0];
    const dueTimestamp = createDueDate
      ? new Date(
          Date.UTC(
            createDueDate.getFullYear(),
            createDueDate.getMonth(),
            createDueDate.getDate()
          )
        ).toISOString()
      : undefined;
    dispatch({
      type: "CREATE_TICKET",
      payload: {
        title,
        description: "",
        type: createType,
        status: defaultStatus || StatusCategory.Todo,
        priority: TicketPriority.Medium,
        assignee: createAssignee || undefined,
        reporter: reporter || undefined,
        projectId: project.id,
        boardId: board.id,
        sprintId: activeSprint?.id, // Assign to active sprint if one exists
        dueDate: dueTimestamp,
      } as any,
    });
    setNewTitle("");
    setCreateDueDate(undefined);
    setCreateAssignee(null);
    setCreating(false);
  };

  const getStatusPill = (status: Ticket["status"]) => {
    const s = String(status).toLowerCase();
    const map: Record<string, string> = {
      done: "bg-green-100 text-green-700",
      "in-progress": "bg-blue-100 text-blue-700",
      testing: "bg-amber-100 text-amber-700",
      todo: "bg-gray-100 text-gray-700",
      bugs: "bg-red-100 text-red-700",
    };
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded text-xs ${
          map[s] || "bg-gray-100 text-gray-700"
        }`}
      >
        {String(status).toUpperCase()}
      </span>
    );
  };

  return (
    <div className="bg-white border border-gray-200 rounded-md overflow-hidden">
      <div className="overflow-x-auto">
        {/* Table search */}
        <div className="p-3 bg-white border-b border-gray-100">
          <div className="relative w-full max-w-md">
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              placeholder="Search work"
              className="w-full pl-9 pr-3 h-10 text-[13px] border border-gray-300 rounded-md outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
            />
          </div>
        </div>
        {/* Header row */}
        <div
          className="sticky top-0 z-10 bg-gray-100 text-[13px] font-semibold text-gray-800 shadow-sm"
          style={{
            minWidth: "980px",
            display: "grid",
            gridTemplateColumns: gridTemplate,
          }}
        >
          <div className="px-3 py-3 flex items-center bg-inherit">
            <Checkbox
              checked={allSelected}
              onCheckedChange={(v) => toggleSelectAll(Boolean(v))}
            />
          </div>
          {cols.map((c) => (
            <div
              key={c.key}
              className="px-3 py-3 whitespace-nowrap bg-inherit leading-6"
            >
              {c.label}
            </div>
          ))}
          <div className="px-3 py-3 ml-auto flex justify-end bg-inherit">
            <DropdownMenu open={open} onOpenChange={setOpen}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-7 gap-1">
                  <Settings2 className="w-4 h-4" /> Configure
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="p-0 bg-white border w-64">
                <div className="p-2 border-b flex items-center gap-2">
                  <Search className="w-4 h-4 text-gray-500" />
                  <input
                    value={columnSearch}
                    onChange={(e) => setColumnSearch(e.target.value)}
                    placeholder="Search columns"
                    className="w-full text-sm outline-none"
                  />
                </div>
                <div className="max-h-60 overflow-y-auto py-1">
                  {filteredColumnOptions.map((opt) => (
                    <label
                      key={opt.key}
                      className="flex items-center gap-2 px-3 py-1 text-sm cursor-pointer"
                    >
                      <Checkbox
                        checked={visible[opt.key]}
                        onCheckedChange={(v) =>
                          setVisible((prev) => ({
                            ...prev,
                            [opt.key]: Boolean(v),
                          }))
                        }
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Body rows */}
        <div style={{ minWidth: "980px" }}>
          {filteredTickets.map((t) => {
            const renderCell = (key: ColumnKey) => {
              switch (key) {
                case "work":
                  return (
                    <div
                      className="px-3 py-2 min-w-0 bg-inherit cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTicketClick(t);
                      }}
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-blue-700 underline whitespace-nowrap leading-5 hover:text-blue-800 transition-colors">
                          {t.id}
                        </span>
                        <span
                          className="truncate min-w-0 leading-5 text-text-primary"
                          title={t.title}
                        >
                          {t.title}
                        </span>
                      </div>
                    </div>
                  );
                case "assignee":
                  return (
                    <div className="px-3 py-2 whitespace-nowrap bg-inherit">
                      {t.assignee?.name || "Unassigned"}
                    </div>
                  );
                case "reporter":
                  return (
                    <div className="px-3 py-2 whitespace-nowrap bg-inherit">
                      {t.reporter?.name || ""}
                    </div>
                  );
                case "priority":
                  return (
                    <div className="px-3 py-2 whitespace-nowrap bg-inherit flex items-center gap-2">
                      <PriorityDot
                        priority={normalizePriority(t.priority) as any}
                      />
                      <span>{String(t.priority)}</span>
                    </div>
                  );
                case "status":
                  return (
                    <div
                      className="px-3 py-2 whitespace-nowrap bg-inherit"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-gray-200 hover:bg-gray-50">
                            {getStatusPill(t.status)}
                            <ChevronDown className="w-3 h-3 text-gray-500" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="bg-white border w-40">
                          {statusOptions.map((opt) => (
                            <DropdownMenuItem
                              key={opt.key as string}
                              onSelect={() =>
                                dispatch({
                                  type: "CHANGE_TICKET_STATUS",
                                  payload: {
                                    ticketId: t.id,
                                    status: opt.key as any,
                                  },
                                })
                              }
                              className="flex items-center gap-2"
                            >
                              <span
                                className={`w-2.5 h-2.5 rounded-full ${
                                  statusColorMap[opt.key as string] ||
                                  "bg-gray-400"
                                }`}
                              />
                              <span>{opt.label}</span>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  );
                case "resolution":
                  return (
                    <div className="px-3 py-2 whitespace-nowrap bg-inherit">
                      {String(t.status).toLowerCase() === "done"
                        ? "Done"
                        : "Unresolved"}
                    </div>
                  );
                case "created":
                  return (
                    <div className="px-3 py-2 whitespace-nowrap bg-inherit">
                      {new Date(t.createdAt).toLocaleDateString()}
                    </div>
                  );
                case "updated":
                  return (
                    <div className="px-3 py-2 whitespace-nowrap bg-inherit">
                      {new Date(t.updatedAt).toLocaleDateString()}
                    </div>
                  );
                case "dueDate":
                  return (
                    <div className="px-3 py-2 whitespace-nowrap bg-inherit">
                      {t.dueDate
                        ? new Date(t.dueDate).toLocaleDateString()
                        : ""}
                    </div>
                  );
              }
            };

            return (
              <div
                key={t.id}
                className={`text-[13px] odd:bg-white even:bg-gray-50 hover:bg-neutral-50 transition-colors`}
                style={{ display: "grid", gridTemplateColumns: gridTemplate }}
              >
                {/* Checkbox column */}
                <div className="px-3 py-3 flex items-center">
                  <Checkbox
                    checked={selectedIds.includes(t.id)}
                    onCheckedChange={(v) => toggleRow(t.id, Boolean(v))}
                  />
                </div>
                {/* Dynamic columns in order */}
                {cols.map((c) => (
                  <div key={c.key} className="bg-inherit">
                    {renderCell(c.key)}
                  </div>
                ))}
                {/* Configure column spacer */}
                <div className="px-3 py-3 bg-inherit" />
              </div>
            );
          })}
        </div>
      </div>
      {/* Inline create bar */}
      <div className="border-t bg-white px-3 py-3">
        {!creating ? (
          <div className="flex items-center">
            <Button onClick={() => setCreating(true)} size="sm" className="h-8">
              + create
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1 capitalize"
                >
                  {String(createType)} <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-white border w-40">
                {[
                  TicketType.Task,
                  TicketType.Bug,
                  TicketType.Story,
                  TicketType.Epic,
                ].map((t) => {
                  const M = typeMeta[t];
                  const Icon = M.Icon;
                  return (
                    <DropdownMenuItem
                      key={t}
                      onSelect={() => setCreateType(t)}
                      className="capitalize flex items-center gap-2"
                    >
                      <Icon className={`w-4 h-4 ${M.color}`} />
                      <span>{M.label}</span>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="flex-1">
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full border rounded-md h-10 px-3 text-[13px] outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
                placeholder="What needs to be done?"
              />
            </div>
            {/* Due date picker */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1">
                  <CalendarIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {createDueDate
                      ? createDueDate.toLocaleDateString()
                      : "Due date"}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-2" align="end">
                <Calendar
                  mode="single"
                  selected={createDueDate}
                  onSelect={(d) => setCreateDueDate(d || undefined)}
                />
              </PopoverContent>
            </Popover>
            {/* Assignee selector */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1">
                  <UserRound className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {createAssignee?.name || "Assignee"}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-white border w-64">
                {(state.jiraState.users || []).map((u) => (
                  <DropdownMenuItem
                    key={u.id}
                    onSelect={() => setCreateAssignee(u)}
                    className="flex items-center gap-2"
                  >
                    <Avatar className="w-6 h-6">
                      <AvatarImage src={u.avatar} />
                      <AvatarFallback>{u.initials}</AvatarFallback>
                    </Avatar>
                    <span>{u.name}</span>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem onSelect={() => setCreateAssignee(null)}>
                  Unassigned
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button onClick={handleCreate} size="sm" className="h-8 gap-1">
              <Plus className="w-4 h-4" /> Create
            </Button>
          </div>
        )}
      </div>
      {/* Selection toolbar */}
      {selectedIds.length > 0 && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-6 bg-gray-800 text-white rounded-md shadow-lg z-20">
          <div className="flex items-center gap-6 px-6 py-3">
            <span>
              {selectedIds.length} item{selectedIds.length > 1 ? "s" : ""}{" "}
              selected
            </span>
            <Button
              onClick={handleDeleteSelected}
              variant="destructive"
              className="bg-red-600 hover:bg-red-700 h-8"
            >
              Delete
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
