"use client";

import { type DragEvent, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronUp, ChevronDown, ChevronsUp, ChevronsDown, Equal, GitBranch, Square, BookOpen, Bug, Zap, Target, Tags, PlusSquare, CheckSquare } from "lucide-react";
import { type Ticket, TicketType } from "@/hooks/types";
import TicketContextMenu from "../ticket/ticket-context-menu";
import { Button } from "../ui/button";
import { MoreHorizontal } from "lucide-react";

interface TicketCardProps {
  ticket: Ticket;
  onClick: () => void;
  onDragStart: (e: DragEvent, ticket: Ticket) => void;
  onDragEnd: () => void;
  onArchive?: (ticket: Ticket) => void;
  onDelete?: (ticket: Ticket) => void;
  onMove?: (ticket: Ticket, status: string) => void;
  onCopyLink?: (ticket: Ticket) => void;
  onCopyKey?: (ticket: Ticket) => void;
  onAddFlag?: (ticket: Ticket) => void;
  onAddLabel?: (ticket: Ticket) => void;
  onLinkWorkItem?: (ticket: Ticket) => void;
  onChangeParent?: (ticket: Ticket) => void;
  onClone?: (ticket: Ticket) => void;
  // Access control props
  canEdit?: boolean;
  canDragDrop?: boolean;
}

export default function TicketCard({
  ticket,
  onClick,
  onDragStart,
  onDragEnd,
  onArchive,
  onDelete,
  onMove,
  onCopyLink,
  onCopyKey,
  onAddFlag,
  onAddLabel,
  onLinkWorkItem,
  onChangeParent,
  onClone,
  canEdit = true,
  canDragDrop = true,
}: TicketCardProps) {
  const [isDragging, setIsDragging] = useState(false);

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case "Highest":
        return <ChevronsUp className="w-3 h-3 text-red-600" />;
      case "High":
        return <ChevronUp className="w-3 h-3 text-red-500" />;
      case "Medium":
        return <Equal className="w-3 h-3 text-orange-500" />;
      case "Low":
        return <ChevronDown className="w-3 h-3 text-blue-500" />;
      case "Lowest":
        return <ChevronsDown className="w-3 h-3 text-blue-600" />;
      default:
        return <ChevronDown className="w-3 h-3 text-blue-500" />;
    }
  };

  const getTypeIcon = (type: TicketType) => {
    switch (type) {
      case TicketType.Epic:
        return <Zap className="w-4 h-4 text-purple-600" />;
      case TicketType.Task:
        return <CheckSquare className="w-4 h-4 text-blue-600" />;
      case TicketType.Story:
        return <BookOpen className="w-4 h-4 text-green-600" />;
      case TicketType.Bug:
        return <Bug className="w-4 h-4 text-red-600" />;
      case TicketType.Request:
        return <Target className="w-4 h-4 text-orange-600" />;
      case TicketType.Feature:
        return <Tags className="w-4 h-4 text-indigo-600" />;
      case TicketType.Subtask:
        return <PlusSquare className="w-4 h-4 text-green-600" />;
      default:
        return <Square className="w-4 h-4 text-gray-600" />;
    }
  };



  const handleDragStart = (e: DragEvent) => {
    setIsDragging(true);
    onDragStart(e, ticket);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    onDragEnd();
  };



  return (
    <>
      <Card
        className={`bg-white border-border-primary hover:shadow-md cursor-pointer transition-all duration-200 rounded-md border my-1 ${isDragging
          ? "opacity-50 scale-95 shadow-lg rotate-1"
          : "hover:shadow-md"
          }`}
        onClick={onClick}
        draggable={canDragDrop}
        onDragStart={canDragDrop ? handleDragStart : undefined}
        onDragEnd={canDragDrop ? handleDragEnd : undefined}
      >
        <CardContent className="p-3">
          <div className="space-y-2">
            {/* Title */}
            <div className="flex items-start justify-between">
              <h4 className="text-sm font-medium text-text-primary leading-tight flex-1 mr-2">
                {ticket.title}
              </h4>
              {canEdit && (
                <TicketContextMenu
                  ticket={ticket}
                  children={undefined}
                  onArchive={(t) => onArchive && onArchive(t)}
                  onDelete={(t) => onDelete && onDelete(t)}
                  onMove={(t, status) => onMove && onMove(t, status)}
                  onCopyLink={(t) => onCopyLink && onCopyLink(t)}
                  onCopyKey={(t) => onCopyKey && onCopyKey(t)}
                  onAddFlag={(t) => onAddFlag && onAddFlag(t)}
                  onAddLabel={(t) => onAddLabel && onAddLabel(t)}
                  onLinkWorkItem={(t) => onLinkWorkItem && onLinkWorkItem(t)}
                  onChangeParent={(t) => onChangeParent && onChangeParent(t)}
                  onClone={(t) => onClone && onClone(t)}
                >                
                  {/* <Button
                    variant="ghost"
                    size="sm"
                    className="h-5 w-5 p-0 text-text-tertiary hover:text-primary-400 rounded-sm hover:bg-neutral-50 flex-shrink-0"
                  >
                     <MoreHorizontal className="w-3 h-3" /> 
                  </Button> */}
                </TicketContextMenu>
              )}
            </div>

            {/* Labels */}
            <div className="flex flex-wrap gap-1">
              {ticket.labels?.map((label, index) => (
                <Badge
                  key={typeof label === 'string' ? label : label.id}
                  className={`text-xs px-2 py-0.5 rounded-sm border bg-gray-100 text-gray-700 border-gray-200`}
                >
                  {(typeof label === 'string' ? label : label.name).toUpperCase()}
                </Badge>
              ))}
            </div>

            {/* Ticket ID, Type Icon and Priority */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {getTypeIcon(ticket.type)}
                <span className="text-xs text-text-tertiary font-mono">
                  {ticket.id}
                </span>
              </div>

              {/* Priority Icon, Assignee, and Subtask Icon */}
              <div className="flex items-center space-x-2">
                {/* Priority Icon */}
                {getPriorityIcon(ticket.priority)}

                {/* Assignee Avatar */}
                <Avatar className="w-5 h-5 rounded-sm">
                  <AvatarImage
                    src={
                      ticket.assignee?.avatar ||
                      "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541"
                    }
                  />
                  <AvatarFallback className="text-xs bg-neutral-200 text-neutral-700">
                    {ticket.assignee?.initials || "?"}
                  </AvatarFallback>
                </Avatar>

                {/* Subtask Icon */}
                {ticket.subtasks && ticket.subtasks.length > 0 && (
                  <GitBranch className="w-3 h-3 text-blue-600 flex-shrink-0" />
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
