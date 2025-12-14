"use client";

import { type DragEvent } from "react";
import { type Ticket, TicketType } from "@/hooks/types";
import KanbanColumn from "./kanban-column";
import AddColumnButton from "./add-column-button";

interface KanbanBoardProps {
  columns: Array<{
    id: string;
    title: string;
    count: number;
    color: string;
  }>;
  tickets: Ticket[];
  onTicketClick: (ticket: Ticket) => void;
  onDragStart: (e: DragEvent, ticket: Ticket) => void;
  onDragEnd: () => void;
  onDragOver: (e: DragEvent) => void;
  onDrop: (e: DragEvent, targetStatus: string, targetIndex?: number) => void;
  getTicketsByStatus: (status: string) => Ticket[];
  onCreateTicket?: (title: string, type: TicketType, status: string) => void;
  onCreateColumn?: (columnName: string, color: string) => void;
  onArchiveTicket?: (ticket: Ticket) => void;
  onDeleteColumn?: (columnId: string) => void;
  onUpdateColumnName?: (columnId: string, newName: string) => void;
  onCloneTicket?: (ticket: Ticket) => void;
  onDeleteTicket?: (ticket: Ticket) => void;
  // Access control props
  canEdit?: boolean;
  canCreate?: boolean;
  canDragDrop?: boolean;
}

export default function KanbanBoard({
  columns,
  tickets,
  onTicketClick,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  getTicketsByStatus,
  onCreateTicket,
  onCreateColumn,
  onDeleteColumn,
  onUpdateColumnName,
  onArchiveTicket,
  onCloneTicket,
  onDeleteTicket,
  canEdit = true,
  canCreate = true,
  canDragDrop = true,
}: KanbanBoardProps) {
  return (
    <div className="flex-1 bg-white overflow-auto" onDragOver={onDragOver}>
      <div className="flex gap-6 p-6">
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            tickets={getTicketsByStatus(column.id)}
            onTicketClick={onTicketClick}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDragOver={onDragOver}
            onDrop={onDrop}
            onCreateTicket={onCreateTicket}
            onDeleteColumn={onDeleteColumn}
            onUpdateColumnName={onUpdateColumnName}
            onArchiveTicket={onArchiveTicket}
            onCloneTicket={onCloneTicket}
            onDeleteTicket={onDeleteTicket}
            canEdit={canEdit}
            canCreate={canCreate}
            canDragDrop={canDragDrop}
          />
        ))}
        {onCreateColumn && canEdit && (
          <AddColumnButton
            onCreateColumn={onCreateColumn}
            usedColors={columns.map((col) => col.color).filter(Boolean)}
          />
        )}
      </div>
    </div>
  );
}
