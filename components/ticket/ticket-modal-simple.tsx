"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { type Ticket } from "@/hooks/types";

interface TicketModalProps {
  ticket: Ticket | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusChange: (ticketId: string, newStatus: string) => void;
}

export default function TicketModal({
  ticket,
  isOpen,
  onClose,
  onStatusChange,
}: TicketModalProps) {
  if (!ticket) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="max-w-4xl max-h-[90vh] overflow-hidden p-0 border-gray-700 rounded-[3px]"
        style={{ backgroundColor: "#2A2A2C" }}
      >
        <DialogTitle className="sr-only">
          {ticket.title} - Ticket Details
        </DialogTitle>

        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-semibold text-white">
              {ticket.title}
            </h1>
            {/* <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-gray-400 rounded-[3px]"
            >
              <X className="w-4 h-4" />
            </Button> */}
          </div>

          <div className="space-y-4 text-white">
            <div>
              <strong>ID:</strong> {ticket.id}
            </div>
            <div>
              <strong>Status:</strong> {ticket.status}
            </div>
            <div>
              <strong>Priority:</strong> {ticket.priority}
            </div>
            <div>
              <strong>Assignee:</strong> {ticket.assignee?.name || 'Unassigned'}
            </div>
            <div>
              <strong>Type:</strong> {ticket.type}
            </div>
            {ticket.description && (
              <div>
                <strong>Description:</strong> {ticket.description}
              </div>
            )}
          </div>

          <div className="mt-6 flex space-x-2">
            <Button
              onClick={() => onStatusChange(ticket.id, "in-progress")}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Move to In Progress
            </Button>
            <Button
              onClick={() => onStatusChange(ticket.id, "done")}
              className="bg-green-600 hover:bg-green-700"
            >
              Mark as Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
