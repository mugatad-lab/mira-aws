"use client";

import type React from "react";

import { useState, useRef } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import TimeTrackingModal from "@/components/ticket/time-tracking-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  X,
  MoreHorizontal,
  ChevronDown,
  Plus,
  RefreshCwIcon as Refresh,
  Share,
  Eye,
  Users,
  GitBranch,
  GitCommit,
  Zap,
  Edit,
  Trash2,
  Reply,
  Clock,
  CalendarIcon,
  UserPlus,
  Tag,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import {
  type Ticket,
  type Comment,
  type Attachment,
  type HistoryItem,
  type User,
} from "@/hooks/types";
import { useAppState } from "@/hooks/use-app-state";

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
  const [activeTab, setActiveTab] = useState("Comments");
  const [comment, setComment] = useState("");

  // DataContext hooks for data fetching
  const { state, dispatch } = useAppState();
  const showTimeTrackingModal = state.uiState.modals.timeTracking;

  // Filter data for current ticket
  const comments =
    state.jiraState.comments.filter((c) => c.ticketId === ticket?.id) || [];
  const attachments = [] as Attachment[]; // TODO: Implement attachments in DataContext
  const history = [] as HistoryItem[]; // TODO: Implement history in DataContext
  const users = state.jiraState.users || [];

  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedAssignee, setSelectedAssignee] = useState<User | null>(
    ticket?.assignee || null
  );
  const [labels, setLabels] = useState<string[]>(
    ticket?.labels?.map((l) => l.name) || []
  );
  const [newLabel, setNewLabel] = useState("");
  const [dueDate, setDueDate] = useState<Date | undefined>(
    ticket?.dueDate ? new Date(ticket.dueDate) : undefined
  );
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false);
  const [showLabelInput, setShowLabelInput] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);

  const availableAssignees = [
    {
      name: "Humayoun Baig",
      avatar:
        "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541",
      initials: "HB",
    },
    {
      name: "Sindhu Uppuluri",
      avatar:
        "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541",
      initials: "SU",
    },
    {
      name: "John Doe",
      avatar:
        "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541",
      initials: "JD",
    },
    {
      name: "Sarah Wilson",
      avatar:
        "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541",
      initials: "SW",
    },
    {
      name: "Mike Johnson",
      avatar:
        "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541",
      initials: "MJ",
    },
    {
      name: "Emma Davis",
      avatar:
        "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541",
      initials: "ED",
    },
  ];

  const predefinedLabels = [
    "frontend",
    "backend",
    "bug",
    "enhancement",
    "urgent",
    "low-priority",
    "documentation",
    "testing",
    "mobile",
    "api",
    "ui/ux",
    "performance",
  ];

  if (!ticket) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "in-progress":
        return "bg-blue-600";
      case "done":
        return "bg-green-600";
      case "testing":
        return "bg-yellow-600";
      case "bugs":
        return "bg-red-600";
      default:
        return "bg-gray-600";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "in-progress":
        return "In Progress";
      case "todo":
        return "To Do";
      case "testing":
        return "Testing";
      case "bugs":
        return "Bug";
      case "done":
        return "Done";
      default:
        return status;
    }
  };

  const handleAddComment = async () => {
    if (comment.trim() && ticket?.id) {
      try {
        const currentUser = state.jiraState.users[0] || {
          id: "1",
          name: "John Doe",
          email: "john@example.com",
          avatar:
            "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541",
          initials: "JD",
          role: "member" as any,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        const newComment: Comment = {
          id: `comment-${Date.now()}`,
          author: currentUser,
          content: comment,
          ticketId: ticket?.id || "",
          isEdited: false,
          isDeleted: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        // Find latest comment for this ticket from global state BEFORE adding new comment
        const ticketComments = state.jiraState.comments.filter(
          (c) => c.ticketId === ticket.id && !c.isDeleted
        );
        const lastComment =
          ticketComments.length > 0
            ? ticketComments[ticketComments.length - 1]
            : null;

        dispatch({ type: "ADD_COMMENT", payload: newComment });

        // Log comment creation history
        dispatch({
          type: "ADD_HISTORY_ITEM",
          payload: {
            author: currentUser,
            action: "comment" as any,
            field: "comment",
            oldValue: lastComment?.content || "",
            newValue: comment.trim(),
            ticket: ticket,
          },
        });

        setComment("");
      } catch (error) {
        // Handle error silently for now
      }
    }
  };

  const handleEditComment = async (commentId: string, content: string) => {
    setEditingComment(commentId);
    setEditContent(content);
  };

  const handleSaveEdit = async (commentId: string) => {
    try {
      const commentToUpdate = state.jiraState.comments.find(
        (c) => c.id === commentId
      );
      if (commentToUpdate) {
        const oldContent = commentToUpdate.content;
        const currentUser = state.jiraState.users[0];

        const updatedComment: Comment = {
          ...commentToUpdate,
          content: editContent,
          isEdited: true,
          editedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        dispatch({ type: "UPDATE_COMMENT", payload: updatedComment });

        // Log comment edit history
        if (currentUser && ticket) {
          dispatch({
            type: "ADD_HISTORY_ITEM",
            payload: {
              author: currentUser,
              action: "edit_comment" as any,
              field: "comment",
              oldValue: oldContent,
              newValue: editContent,
              ticket: ticket,
            },
          });
        }
      }
      setEditingComment(null);
      setEditContent("");
    } catch (error) {
      // Handle error silently for now
    }
  };
  const handleDeleteComment = async (commentId: string) => {
    try {
      const commentToDelete = state.jiraState.comments.find(
        (c) => c.id === commentId
      );
      const currentUser = state.jiraState.users[0];

      dispatch({ type: "DELETE_COMMENT", payload: commentId });

      // Log comment deletion history
      if (commentToDelete && currentUser && ticket) {
        dispatch({
          type: "ADD_HISTORY_ITEM",
          payload: {
            author: currentUser,
            action: "delete_comment" as any,
            field: "comment",
            oldValue: commentToDelete.content,
            newValue: "",
            ticket: ticket,
          },
        });
      }
    } catch (error) {
      // Handle error silently for now
    }
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (files && ticket?.id) {
      // TODO: Implement file upload functionality with DataContext
      console.log("File upload functionality not yet implemented");
    }
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    try {
      // TODO: Implement attachment deletion with DataContext
      console.log("Attachment deletion not yet implemented");
    } catch (error) {
      // Handle error silently for now
    }
  };

  if (!ticket) return null;

  const handleAssigneeChange = (
    assignee: (typeof availableAssignees)[0] | null
  ) => {
    if (assignee) {
      // Convert the assignee object to match User type
      const user: User = {
        id: assignee.name.toLowerCase().replace(" ", "-"),
        name: assignee.name,
        email: `${assignee.name.toLowerCase().replace(" ", ".")}@example.com`,
        avatar: assignee.avatar,
        initials: assignee.initials,
        role: "member" as any,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setSelectedAssignee(user);
    } else {
      setSelectedAssignee(null);
    }
    setShowAssigneeDropdown(false);
  };

  const handleAddLabel = (label: string) => {
    if (label.trim() && !labels.includes(label.trim())) {
      const newLabels = [...labels, label.trim()];
      setLabels(newLabels);
      setNewLabel("");
      setShowLabelInput(false);
    }
  };

  const handleRemoveLabel = (labelToRemove: string) => {
    const newLabels = labels.filter((label) => label !== labelToRemove);
    setLabels(newLabels);
  };

  const handleDueDateChange = (date: Date | undefined) => {
    setDueDate(date);
    setShowCalendar(false);

    // Update the ticket with the new due date
    if (ticket) {
      const formattedDate = date
        ? new Date(
            Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
          ).toISOString()
        : undefined;

      const updatedTicket = {
        ...ticket,
        dueDate: formattedDate,
        updatedAt: new Date().toISOString(),
      };

      dispatch({
        type: "UPDATE_TICKET",
        payload: updatedTicket,
      });
    }
  };

  const renderTabContent = () => {
    console.log("renderTabContent called with activeTab:", activeTab);

    switch (activeTab) {
      case "Comments":
        return (
          <div>
            {/* Log Work Section */}
            <div className="mb-6 p-4 bg-gray-800 rounded-[3px] border border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-medium text-white">LOG WORK</h4>
                <Button
                  size="sm"
                  className="bg-[#659DF1] hover:bg-[#5A8DE8] text-white rounded-[3px] px-4 py-2"
                  onClick={() =>
                    dispatch({
                      type: "SET_MODAL_OPEN",
                      payload: { modal: "timeTracking", isOpen: true },
                    })
                  }
                >
                  <Clock className="w-4 h-4 mr-2" />
                  Log work
                </Button>
              </div>
              <div className="p-3 bg-gray-700 rounded-[3px] border border-gray-600">
                <p className="text-sm text-gray-300 mb-2">
                  Track time spent on this work item.
                </p>
                <div className="flex items-center space-x-2 text-xs text-gray-400">
                  <Clock className="w-3 h-3" />
                  <span>Record time spent and update estimates</span>
                </div>
              </div>
            </div>

            {/* Comment Input */}
            <div className="mb-6">
              <div className="flex items-start space-x-3">
                <Avatar className="w-8 h-8 rounded-[3px]">
                  <AvatarImage src="https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541" />
                  <AvatarFallback>JD</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <Textarea
                    placeholder="Add a comment..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="bg-gray-800 border-gray-700 text-white placeholder-gray-400 min-h-20 rounded-[3px]"
                  />
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-yellow-500 rounded-[3px]"
                      >
                        👍 Looks good!
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-orange-500 rounded-[3px]"
                      >
                        🧡 Need help?
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 rounded-[3px]"
                      >
                        🔴 This is blocked...
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-gray-400 rounded-[3px]"
                      >
                        ⚫ Can you clarify...?
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-green-500 rounded-[3px]"
                      >
                        ✅ This looks...
                      </Button>
                    </div>
                    <Button
                      onClick={handleAddComment}
                      disabled={!comment.trim()}
                      className="bg-[#659DF1] hover:bg-[#5A8DE8] text-white rounded-[3px]"
                    >
                      Comment
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Pro tip: press{" "}
                    <kbd className="bg-gray-700 px-1 rounded-[3px]">M</kbd> to
                    comment
                  </p>
                </div>
              </div>
            </div>

            {/* Comments List */}
            <div className="space-y-4">
              {comments.map((commentItem) => (
                <div
                  key={commentItem.id}
                  className="flex items-start space-x-3"
                >
                  <Avatar className="w-8 h-8 rounded-[3px]">
                    <AvatarImage
                      src={
                        commentItem.author.avatar ||
                        "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541"
                      }
                    />
                    <AvatarFallback>
                      {commentItem.author.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-medium text-white">
                        {commentItem.author.name}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(commentItem.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {editingComment === commentItem.id ? (
                      <div className="space-y-2">
                        <Textarea
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="bg-gray-800 border-gray-700 text-white rounded-[3px]"
                        />
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            onClick={() => handleSaveEdit(commentItem.id)}
                            className="bg-[#659DF1] hover:bg-[#5A8DE8] text-white rounded-[3px]"
                          >
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingComment(null)}
                            className="text-gray-400 hover:text-blue-200 rounded-[3px]"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="group">
                        <p className="text-gray-300 mb-2">
                          {commentItem.content}
                        </p>
                        <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              handleEditComment(
                                commentItem.id,
                                commentItem.content
                              )
                            }
                            className="text-gray-400 hover:text-blue-200 rounded-[3px] h-6 px-2"
                          >
                            <Edit className="w-3 h-3 mr-1" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteComment(commentItem.id)}
                            className="text-red-400 hover:text-red-300 rounded-[3px] h-6 px-2"
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Delete
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-gray-400 hover:text-blue-200 rounded-[3px] h-6 px-2"
                          >
                            <Reply className="w-3 h-3 mr-1" />
                            Reply
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case "History":
        return (
          <div className="space-y-4">
            {/* Log Work Section */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-medium text-gray-400">LOG WORK</h4>
                <Button
                  size="sm"
                  className="bg-[#659DF1] hover:bg-[#5A8DE8] text-white rounded-[3px]"
                  onClick={() =>
                    dispatch({
                      type: "SET_MODAL_OPEN",
                      payload: { modal: "timeTracking", isOpen: true },
                    })
                  }
                >
                  <Clock className="w-3 h-3 mr-1" />
                  Log work
                </Button>
              </div>
              <div className="p-3 bg-gray-800 rounded-[3px] border border-gray-700">
                <p className="text-sm text-gray-400 mb-2">
                  Track time spent on this work item.
                </p>
                <div className="flex items-center space-x-2 text-xs text-gray-500">
                  <Clock className="w-3 h-3" />
                  <span>Record time spent and update estimates</span>
                </div>
              </div>
            </div>

            {history.map((item) => (
              <div key={item.id} className="flex items-start space-x-3">
                <Avatar className="w-8 h-8 rounded-[3px]">
                  <AvatarImage
                    src={
                      item.author.avatar ||
                      "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541"
                    }
                  />
                  <AvatarFallback>{item.author.initials}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-medium text-white">
                      {item.author.name}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-gray-300 text-sm">
                    {item.action === "create" && "created this issue"}
                    {item.action === "update" && item.field && (
                      <>
                        changed{" "}
                        <span className="font-medium">{item.field}</span>
                        {item.oldValue && (
                          <>
                            {" "}
                            from{" "}
                            <span className="bg-red-900 px-1 rounded">
                              {item.oldValue}
                            </span>
                          </>
                        )}
                        {item.newValue && (
                          <>
                            {" "}
                            to{" "}
                            <span className="bg-green-900 px-1 rounded">
                              {item.newValue}
                            </span>
                          </>
                        )}
                      </>
                    )}
                    {item.action === "assign" && item.newValue && (
                      <>
                        assigned this to{" "}
                        <span className="font-medium">{item.newValue}</span>
                      </>
                    )}
                    {item.action === "comment" && "added a comment"}
                    {item.action === "attach_file" && item.newValue && (
                      <>
                        attached{" "}
                        <span className="font-medium">{item.newValue}</span>
                      </>
                    )}
                    {item.action === "remove_file" && item.oldValue && (
                      <>
                        removed attachment{" "}
                        <span className="font-medium">{item.oldValue}</span>
                      </>
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>
        );

      case "Work log":
        return (
          <div className="text-center py-8">
            <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-400">
              No work has been logged on this issue yet.
            </p>
            <Button className="mt-4 bg-[#659DF1] hover:bg-[#5A8DE8] text-white rounded-[3px]">
              Log work
            </Button>
          </div>
        );

      default:
        return (
          <div>
            {/* Show all activity */}
            <div className="space-y-6">
              {/* Log Work Section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-medium text-gray-400">
                    LOG WORK
                  </h4>
                  <Button
                    size="sm"
                    className="bg-[#659DF1] hover:bg-[#5A8DE8] text-white rounded-[3px]"
                    onClick={() =>
                      dispatch({
                        type: "SET_MODAL_OPEN",
                        payload: { modal: "timeTracking", isOpen: true },
                      })
                    }
                  >
                    <Clock className="w-3 h-3 mr-1" />
                    Log work
                  </Button>
                </div>
                <div className="p-4 bg-gray-800 rounded-[3px] border border-gray-700">
                  <p className="text-sm text-gray-400 mb-3">
                    Track time spent on this work item and update remaining
                    estimates.
                  </p>
                  <div className="flex items-center space-x-2 text-xs text-gray-500">
                    <Clock className="w-3 h-3" />
                    <span>Click "Log work" to record time spent</span>
                  </div>
                </div>
              </div>

              {/* Comments */}
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-3">
                  COMMENTS
                </h4>
                <div className="space-y-4">
                  {comments.slice(0, 2).map((commentItem) => (
                    <div
                      key={commentItem.id}
                      className="flex items-start space-x-3"
                    >
                      <Avatar className="w-6 h-6 rounded-[3px]">
                        <AvatarImage
                          src={
                            commentItem.author.avatar ||
                            "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541"
                          }
                        />
                        <AvatarFallback className="text-xs">
                          {commentItem.author.initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="text-sm font-medium text-white">
                            {commentItem.author.name}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(
                              commentItem.createdAt
                            ).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-300">
                          {commentItem.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* History */}
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-3">
                  HISTORY
                </h4>
                <div className="space-y-3">
                  {history.slice(-3).map((item) => (
                    <div key={item.id} className="flex items-start space-x-3">
                      <Avatar className="w-6 h-6 rounded-[3px]">
                        <AvatarImage
                          src={
                            item.author.avatar ||
                            "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541"
                          }
                        />
                        <AvatarFallback className="text-xs">
                          {item.author.initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="text-sm font-medium text-white">
                            {item.author.name}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-300">
                          {item.action === "create" && "created this issue"}
                          {item.action === "update" && item.field && (
                            <>
                              changed{" "}
                              <span className="font-medium">{item.field}</span>
                              {item.oldValue && <> from {item.oldValue}</>}
                              {item.newValue && <> to {item.newValue}</>}
                            </>
                          )}
                          {item.action === "assign" && item.newValue && (
                            <>assigned this to {item.newValue}</>
                          )}
                          {item.action === "comment" && "added a comment"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="max-w-6xl max-h-[90vh] overflow-hidden p-0 border-gray-700 rounded-[3px]"
        style={{ backgroundColor: "#2A2A2C" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-400 rounded-[3px]"
            >
              <span className="text-sm">Add epic</span>
            </Button>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-blue-600 rounded-[3px] flex items-center justify-center">
                <span className="text-xs font-bold text-white">T</span>
              </div>
              <span className="text-sm text-blue-400 font-mono">
                {ticket.id}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              className="text-gray-400 border-gray-600 hover:bg-gray-900 bg-transparent rounded-[3px]"
            >
              <Users className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-gray-400 border-gray-600 hover:bg-gray-900 bg-transparent rounded-[3px]"
            >
              <Eye className="w-4 h-4" />
              <span className="ml-1">3</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-gray-400 border-gray-600 hover:bg-gray-900 bg-transparent rounded-[3px]"
            >
              <Share className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-gray-400 border-gray-600 hover:bg-gray-900 bg-transparent rounded-[3px]"
            >
              <MoreHorizontal className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-gray-400 border-gray-600 hover:bg-gray-900 bg-transparent rounded-[3px]"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Main Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {/* Title and Status */}
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-semibold text-white">
                {ticket.title}
              </h1>
              <div className="flex items-center space-x-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      className={`${getStatusColor(
                        ticket.status
                      )} hover:opacity-80 rounded-[3px]`}
                    >
                      {getStatusText(ticket.status)}
                      <ChevronDown className="w-4 h-4 ml-2" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="bg-gray-800 border-gray-700">
                    <DropdownMenuItem
                      className="text-gray-300"
                      onClick={() => onStatusChange(ticket.id, "todo")}
                    >
                      To Do
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-gray-300"
                      onClick={() => onStatusChange(ticket.id, "in-progress")}
                    >
                      In Progress
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-gray-300"
                      onClick={() => onStatusChange(ticket.id, "testing")}
                    >
                      Testing
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-gray-300"
                      onClick={() => onStatusChange(ticket.id, "done")}
                    >
                      Done
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-400 rounded-[3px]"
                >
                  <Zap className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Description */}
            <div className="mb-6">
              <div className="flex items-center space-x-2 mb-3">
                <ChevronDown className="w-4 h-4 text-gray-400" />
                <h3 className="text-lg font-medium text-white">Description</h3>
              </div>
              <p className="text-gray-300 mb-4">
                Add Timestamps for each Task like in Tookan. It should be
                accessible from actions
              </p>

              {(ticket as any).hasImage && (
                <div className="mb-4">
                  <img
                    src={
                      (ticket as any).imageUrl ||
                      "/placeholder.svg?height=300&width=600&text=Task+Mockup"
                    }
                    alt="Task mockup"
                    className="rounded-[3px] border border-gray-700 max-w-full h-auto"
                  />
                </div>
              )}
            </div>

            {/* Attachments */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                  <h3 className="text-lg font-medium text-white">
                    Attachments
                  </h3>
                  <Badge
                    variant="secondary"
                    className="bg-gray-700 text-gray-300 rounded-[3px]"
                  >
                    {attachments.length}
                  </Badge>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-gray-400 rounded-[3px]"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-gray-400 rounded-[3px]"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileUpload}
                    accept="image/*,.pdf,.doc,.docx,.txt"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {attachments.map((attachment) => (
                  <Card
                    key={attachment.id}
                    className="bg-gray-800 border-gray-700 rounded-[3px] group"
                  >
                    <CardContent className="p-3">
                      <div className="relative">
                        <img
                          src={attachment.url || "/placeholder.svg"}
                          alt={attachment.name}
                          className="w-full h-20 object-cover rounded-[3px] mb-2"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-red-600 hover:bg-red-700 text-white rounded-[3px] h-6 w-6 p-0"
                          onClick={() => handleDeleteAttachment(attachment.id)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                      <p className="text-xs text-gray-400 truncate">
                        {attachment.name}
                      </p>
                      <div className="flex justify-between items-center">
                        <p className="text-xs text-gray-500">
                          {new Date(attachment.createdAt).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-gray-500">
                          {attachment.size}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Activity */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                  <h3 className="text-lg font-medium text-white">Activity</h3>
                </div>

                {/* Log Work Button */}
                <Button
                  className="bg-[#659DF1] hover:bg-[#5A8DE8] text-white rounded-[3px] flex items-center space-x-2 px-4 py-2"
                  onClick={() =>
                    dispatch({
                      type: "SET_MODAL_OPEN",
                      payload: { modal: "timeTracking", isOpen: true },
                    })
                  }
                >
                  <Clock className="w-4 h-4" />
                  <span>Log work</span>
                </Button>
              </div>

              {/* Activity Tabs */}
              <div className="flex items-center space-x-4 mb-4 border-b border-gray-700">
                {["All", "Comments", "Log Work", "History", "Work log"].map(
                  (tab) => (
                    <Button
                      key={tab}
                      variant="ghost"
                      size="sm"
                      className={`pb-2 rounded-[3px] ${
                        activeTab === tab
                          ? "text-blue-400 border-b-2 border-blue-400"
                          : "text-gray-400 hover:text-blue-200 hover:bg-gray-900"
                      }`}
                      onClick={() => {
                        if (tab === "Log Work") {
                          dispatch({
                            type: "SET_MODAL_OPEN",
                            payload: { modal: "timeTracking", isOpen: true },
                          });
                        } else {
                          setActiveTab(tab);
                        }
                      }}
                    >
                      {tab === "Log Work" ? (
                        <div className="flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>Log Work</span>
                        </div>
                      ) : (
                        tab
                      )}
                    </Button>
                  )
                )}
              </div>

              {/* Tab Content */}
              {renderTabContent()}
            </div>
          </div>

          {/* Right Sidebar */}
          <div
            className="w-80 border-l border-gray-700 p-6 overflow-y-auto"
            style={{ backgroundColor: "#2A2A2C" }}
          >
            {/* Details */}
            <div className="mb-6">
              <div className="flex items-center space-x-2 mb-4">
                <ChevronDown className="w-4 h-4 text-gray-400" />
                <h3 className="text-lg font-medium text-white">Details</h3>
              </div>

              <div className="space-y-4">
                {/* Assignee */}
                <div>
                  <label className="text-sm text-gray-400 block mb-1">
                    Assignee
                  </label>
                  <DropdownMenu
                    open={showAssigneeDropdown}
                    onOpenChange={setShowAssigneeDropdown}
                  >
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        className="w-full justify-start p-2 h-auto text-left hover:bg-gray-900 rounded-[3px]"
                      >
                        {selectedAssignee ? (
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-6 h-6 rounded-[3px]">
                              <AvatarImage
                                src={
                                  selectedAssignee.avatar ||
                                  "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541"
                                }
                              />
                              <AvatarFallback>
                                {selectedAssignee.initials}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-white">
                              {selectedAssignee.name}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-2 text-gray-400">
                            <UserPlus className="w-4 h-4" />
                            <span>Assign to someone</span>
                          </div>
                        )}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="bg-gray-800 border-gray-700 w-64">
                      {availableAssignees.map((assignee) => (
                        <DropdownMenuItem
                          key={assignee.name}
                          className="text-gray-300 hover:bg-gray-800 cursor-pointer"
                          onClick={() => handleAssigneeChange(assignee)}
                        >
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-6 h-6 rounded-[3px]">
                              <AvatarImage
                                src={
                                  assignee.avatar ||
                                  "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541"
                                }
                              />
                              <AvatarFallback>
                                {assignee.initials}
                              </AvatarFallback>
                            </Avatar>
                            <span>{assignee.name}</span>
                          </div>
                        </DropdownMenuItem>
                      ))}
                      <DropdownMenuItem
                        className="text-gray-300 hover:bg-gray-800 cursor-pointer"
                        onClick={() => handleAssigneeChange(null)}
                      >
                        <div className="flex items-center space-x-2">
                          <div className="w-6 h-6 rounded-[3px] bg-gray-600 flex items-center justify-center">
                            <X className="w-3 h-3" />
                          </div>
                          <span>Unassigned</span>
                        </div>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* Labels */}
                <div>
                  <label className="text-sm text-gray-400 block mb-1">
                    Labels
                  </label>
                  <div className="space-y-2">
                    {labels.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {labels.map((label) => (
                          <Badge
                            key={label}
                            variant="secondary"
                            className="bg-blue-600 text-white rounded-[3px] group cursor-pointer"
                            onClick={() => handleRemoveLabel(label)}
                          >
                            {label}
                            <X className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </Badge>
                        ))}
                      </div>
                    )}

                    {showLabelInput ? (
                      <div className="flex space-x-2">
                        <Input
                          value={newLabel}
                          onChange={(e) => setNewLabel(e.target.value)}
                          placeholder="Enter label name"
                          className="bg-gray-800 border-gray-700 text-white rounded-[3px] text-sm"
                          onKeyPress={(e) => {
                            if (e.key === "Enter") {
                              handleAddLabel(newLabel);
                            }
                          }}
                          autoFocus
                        />
                        <Button
                          size="sm"
                          onClick={() => handleAddLabel(newLabel)}
                          className="bg-[#659DF1] hover:bg-[#5A8DE8] text-white rounded-[3px]"
                        >
                          Add
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setShowLabelInput(false);
                            setNewLabel("");
                          }}
                          className="text-gray-400 hover:text-blue-200 rounded-[3px]"
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-gray-400 p-0 h-auto rounded-[3px] hover:text-blue-200"
                          >
                            <Tag className="w-4 h-4 mr-1" />
                            Add labels
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="bg-gray-800 border-gray-700 w-48">
                          {predefinedLabels
                            .filter((label) => !labels.includes(label))
                            .map((label) => (
                              <DropdownMenuItem
                                key={label}
                                className="text-gray-300 hover:bg-gray-800 cursor-pointer"
                                onClick={() => handleAddLabel(label)}
                              >
                                {label}
                              </DropdownMenuItem>
                            ))}
                          <DropdownMenuItem
                            className="text-blue-400 hover:bg-gray-800 cursor-pointer border-t border-gray-700"
                            onClick={() => setShowLabelInput(true)}
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Create new label
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </div>

                {/* Parent */}
                <div>
                  <label className="text-sm text-gray-400 block mb-1">
                    Parent
                  </label>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-gray-400 p-0 h-auto rounded-[3px] hover:text-blue-200"
                  >
                    Add parent
                  </Button>
                </div>

                {/* Sprint */}
                <div>
                  <label className="text-sm text-gray-400 block mb-1">
                    Sprint
                  </label>
                  <span className="text-blue-400">TLC Sprint 1</span>
                </div>

                {/* Log Work */}
                <div>
                  <label className="text-sm text-gray-400 block mb-1">
                    Time Tracking
                  </label>
                  <Button
                    size="sm"
                    className="w-full bg-[#659DF1] hover:bg-[#5A8DE8] text-white rounded-[3px]"
                    onClick={() =>
                      dispatch({
                        type: "SET_MODAL_OPEN",
                        payload: { modal: "timeTracking", isOpen: true },
                      })
                    }
                  >
                    <Clock className="w-3 h-3 mr-2" />
                    Log work
                  </Button>
                </div>

                {/* Due Date */}
                <div>
                  <label className="text-sm text-gray-400 block mb-1">
                    Due By
                  </label>
                  <Popover open={showCalendar} onOpenChange={setShowCalendar}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        className={`w-full justify-start p-2 h-auto text-left hover:bg-gray-900 rounded-[3px] ${
                          dueDate ? "text-white" : "text-gray-400"
                        }`}
                      >
                        <CalendarIcon className="w-4 h-4 mr-2" />
                        {dueDate ? format(dueDate, "PPP") : "Add date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-auto p-0 bg-gray-800 border-gray-700"
                      align="start"
                    >
                      <Calendar
                        mode="single"
                        selected={dueDate}
                        onSelect={handleDueDateChange}
                        initialFocus
                        className="bg-gray-800 text-white"
                      />
                      {dueDate && (
                        <div className="p-2 border-t border-gray-700">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDueDateChange(undefined)}
                            className="w-full text-gray-400 hover:text-gray-300 hover:bg-gray-800 rounded-[3px] text-xs h-7"
                          >
                            <X className="w-4 h-4 mr-2" />
                            Clear date
                          </Button>
                        </div>
                      )}
                    </PopoverContent>
                  </Popover>
                </div>

                <Separator className="bg-gray-700" />

                {/* Development section remains the same */}
                <div>
                  <label className="text-sm text-gray-400 block mb-2">
                    Development
                  </label>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <GitBranch className="w-4 h-4 text-blue-400" />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-blue-400 p-0 h-auto rounded-[3px] hover:text-blue-200"
                      >
                        Create branch
                      </Button>
                      <ChevronDown className="w-4 h-4 text-gray-400" />
                    </div>
                    <div className="flex items-center space-x-2">
                      <GitCommit className="w-4 h-4 text-blue-400" />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-blue-400 p-0 h-auto rounded-[3px] hover:text-blue-200"
                      >
                        Create commit
                      </Button>
                      <ChevronDown className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                </div>

                <Separator className="bg-gray-700" />

                {/* Reporter */}
                <div>
                  <label className="text-sm text-gray-400 block mb-1">
                    Reporter
                  </label>
                  <div className="flex items-center space-x-2">
                    <Avatar className="w-6 h-6 rounded-[3px]">
                      <AvatarImage src="https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541" />
                      <AvatarFallback>SU</AvatarFallback>
                    </Avatar>
                    <span className="text-white">Sindhu Uppuluri</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Automation */}
            <div className="mb-6">
              <div className="flex items-center space-x-2 mb-4">
                <ChevronDown className="w-4 h-4 text-gray-400" />
                <h3 className="text-lg font-medium text-white">Automation</h3>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Recent rule runs</p>
                  <p className="text-xs text-gray-500">
                    Refresh to see recent runs.
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-400 rounded-[3px] hover:text-blue-200"
                >
                  <Refresh className="w-4 h-4" />
                  Refresh
                </Button>
              </div>
            </div>

            {/* Timestamps */}
            <div className="text-xs text-gray-500 space-y-1">
              <p>Created March 18, 2025 at 2:13 PM</p>
              <p>Updated July 11, 2025 at 1:07 PM</p>
            </div>
          </div>
        </div>
      </DialogContent>

      {/* Time Tracking Modal */}
      <TimeTrackingModal
        isOpen={showTimeTrackingModal}
        onClose={() =>
          dispatch({
            type: "SET_MODAL_OPEN",
            payload: { modal: "timeTracking", isOpen: false },
          })
        }
        onSave={(timeSpent, timeRemaining, dateStarted, workDescription) => {
          // Handle time logging
          console.log("Time logged:", {
            timeSpent,
            timeRemaining,
            dateStarted,
            workDescription,
          });
          dispatch({
            type: "SET_MODAL_OPEN",
            payload: { modal: "timeTracking", isOpen: false },
          });
        }}
        ticketTitle={ticket?.title}
      />
    </Dialog>
  );
}
