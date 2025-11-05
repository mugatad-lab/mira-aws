"use client";

import React from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  MoreHorizontal,
  Move,
  Settings,
  Copy,
  Link as LinkIcon,
  Flag,
  Tag,
  Link,
  GitBranch,
  Archive,
  Trash2,
  ChevronRight,
} from "lucide-react";
import { type Ticket } from "@/hooks/types";

interface TicketContextMenuProps {
  ticket: Ticket;
  onArchive: (ticket: Ticket) => void;
  onDelete: (ticket: Ticket) => void;
  onMove: (ticket: Ticket, status: string) => void;
  onCopyLink: (ticket: Ticket) => void;
  onCopyKey: (ticket: Ticket) => void;
  onAddFlag: (ticket: Ticket) => void;
  onAddLabel: (ticket: Ticket) => void;
  onLinkWorkItem: (ticket: Ticket) => void;
  onChangeParent: (ticket: Ticket) => void;
  onClone: (ticket: Ticket) => void;
  children: React.ReactNode;
}

export default function TicketContextMenu({
  ticket,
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
  children,
}: TicketContextMenuProps) {
  const handleArchive = (e: React.MouseEvent) => {
    e.stopPropagation();
    onArchive(ticket);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(ticket);
  };

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopyLink(ticket);
  };

  const handleCopyKey = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopyKey(ticket);
  };

  const handleAddFlag = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddFlag(ticket);
  };

  const handleAddLabel = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddLabel(ticket);
  };

  const handleLinkWorkItem = (e: React.MouseEvent) => {
    e.stopPropagation();
    onLinkWorkItem(ticket);
  };

  const handleChangeParent = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChangeParent(ticket);
  };

  const handleClone = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClone(ticket);
  };

  const handleMove = (e: React.MouseEvent, status: string) => {
    e.stopPropagation();
    onMove(ticket, status);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
        {children}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56 bg-white border-gray-200 shadow-lg">
        {/* Section 1: Move and Change Status */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="text-gray-700 hover:bg-gray-50">
            <Move className="w-4 h-4 mr-2" />
            Move work item
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-48">
            <DropdownMenuItem onClick={(e) => handleMove(e, "todo")}>
              To Do
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleMove(e, "bugs")}>
              Bugs
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleMove(e, "in-progress")}>
              In Progress
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleMove(e, "testing")}>
              Testing
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleMove(e, "done")}>
              Done
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="text-gray-700 hover:bg-gray-50">
            <Settings className="w-4 h-4 mr-2" />
            Change status
           </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-48">
            <DropdownMenuItem onClick={(e) => handleMove(e, "todo")}>
              Down
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleMove(e, "bugs")}>
              To the Bottom
            </DropdownMenuItem>
          
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSeparator className="bg-gray-200" />

        {/* Section 2: Copy Actions */}
        <DropdownMenuItem onClick={handleCopyLink} className="text-gray-700 hover:bg-gray-50">
          <LinkIcon className="w-4 h-4 mr-2" />
          Copy link
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleCopyKey} className="text-gray-700 hover:bg-gray-50">
          <Copy className="w-4 h-4 mr-2" />
          Copy key
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleClone} className="text-gray-700 hover:bg-gray-50">
          <Copy className="w-4 h-4 mr-2" />
          Clone
        </DropdownMenuItem>

        <DropdownMenuSeparator className="bg-gray-200" />

        {/* Section 3: Add Actions */}
        <DropdownMenuItem onClick={handleAddFlag} className="text-gray-700 hover:bg-gray-50">
          <Flag className="w-4 h-4 mr-2" />
          Add flag
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleAddLabel} className="text-gray-700 hover:bg-gray-50">
          <Tag className="w-4 h-4 mr-2" />
          Add label
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleLinkWorkItem} className="text-gray-700 hover:bg-gray-50">
          <Link className="w-4 h-4 mr-2" />
          Link work item
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleChangeParent} className="text-gray-700 hover:bg-gray-50">
          <GitBranch className="w-4 h-4 mr-2" />
          Change parent
        </DropdownMenuItem>

        <DropdownMenuSeparator className="bg-gray-200" />

        {/* Section 4: Archive and Delete */}
        <DropdownMenuItem onClick={handleArchive} className="text-gray-700 hover:bg-gray-50">
          <Archive className="w-4 h-4 mr-2" />
          Archive
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleDelete} className="text-red-600 hover:bg-red-50">
          <Trash2 className="w-4 h-4 mr-2" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
} 