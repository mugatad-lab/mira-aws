"use client";

import React, { useState, useRef, useEffect } from "react";
import { X, MoreHorizontal, Mail, MessageSquare, Boxes } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type Project, type User, UserRole } from "@/hooks/types";
import { generateNextId } from "@/lib/utils/id";
import { useAppState } from "@/hooks/use-app-state";

interface AddPeopleModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
}

interface SelectedUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  initials?: string;
}

export default function AddPeopleModal({
  isOpen,
  onClose,
  project,
}: AddPeopleModalProps) {
  const { state, dispatch } = useAppState();
  const [input, setInput] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<SelectedUser[]>([]);
  const [role, setRole] = useState<"Member" | "Admin" | "Viewer">("Member");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUsers.length === 0) return;

    try {
      setIsSubmitting(true);

      const now = new Date().toISOString();
      const makeInitials = (fullName: string) => {
        const parts = fullName.trim().split(/\s+/);
        if (parts.length === 0) return "U";
        if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
        return (
          parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
        ).toUpperCase();
      };
      const mapRole = (r: "Member" | "Admin" | "Viewer") =>
        r === "Admin"
          ? UserRole.Admin
          : r === "Viewer"
          ? UserRole.Viewer
          : UserRole.Member;

      // Process each selected user
      for (const selectedUser of selectedUsers) {
        // Check if user already exists in global users or project members
        const existingGlobalUser = state.jiraState.users.find(
          (u) =>
            u.email.toLowerCase() === selectedUser.email.toLowerCase() ||
            u.name.toLowerCase() === selectedUser.name.toLowerCase()
        );

        const existingProjectMember = project.members.find(
          (m) =>
            m.email.toLowerCase() === selectedUser.email.toLowerCase() ||
            m.name.toLowerCase() === selectedUser.name.toLowerCase()
        );

        if (existingGlobalUser) {
          // Use existing global user
          const member: User = {
            ...existingGlobalUser,
            role: mapRole(role),
            updatedAt: now,
          };
          dispatch({
            type: "ADD_MEMBER_TO_PROJECT",
            payload: { projectId: project.id, member },
          });
        } else if (existingProjectMember) {
          // Update existing project member's role
          const member: User = {
            ...existingProjectMember,
            role: mapRole(role),
            updatedAt: now,
          };
          dispatch({
            type: "ADD_MEMBER_TO_PROJECT",
            payload: { projectId: project.id, member },
          });
        } else {
          // Create new user
          const existingUserIds = (state.jiraState.users || []).map((u) =>
            String(u.id)
          );
          const existingMemberIds = (state.jiraState.projects || []).flatMap(
            (p) => (p.members || []).map((m) => String(m.id))
          );
          const nextUserId = generateNextId("USR", [
            ...existingUserIds,
            ...existingMemberIds,
          ]);

          const newUser: User = {
            id: nextUserId,
            name: selectedUser.name,
            display_name: selectedUser.name,
            email: selectedUser.email,
            avatar: selectedUser.avatar || "/placeholder-user.jpg",
            initials: selectedUser.initials || makeInitials(selectedUser.name),
            role: mapRole(role),
            isActive: true,
            createdAt: now,
            updatedAt: now,
          };

          // Add to global users array first
          dispatch({ type: "ADD_USER", payload: newUser });

          // Then add to project
          dispatch({
            type: "ADD_MEMBER_TO_PROJECT",
            payload: { projectId: project.id, member: newUser },
          });
        }
      }

      // Reset form and close modal
      setInput("");
      setSelectedUsers([]);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const users: User[] = state.jiraState.users || [];
  const query = input.trim().toLowerCase();
  const filteredUsers = query
    ? users.filter((u) => {
        // Filter by search query
        const matchesQuery =
          u.name.toLowerCase().includes(query) ||
          u.email.toLowerCase().includes(query);
        // Exclude users who are already members of the project
        const isAlreadyMember = project.members.some(
          (m) => m.id === u.id || m.email === u.email
        );
        // Exclude users who are already selected
        const isAlreadySelected = selectedUsers.some(
          (su) => su.id === u.id || su.email === u.email
        );
        return matchesQuery && !isAlreadyMember && !isAlreadySelected;
      })
    : users.filter((u) => {
        // When no query, show all users who are not already members or selected
        const isAlreadyMember = project.members.some(
          (m) => m.id === u.id || m.email === u.email
        );
        const isAlreadySelected = selectedUsers.some(
          (su) => su.id === u.id || su.email === u.email
        );
        return !isAlreadyMember && !isAlreadySelected;
      });

  // Add user to selection
  const addUserToSelection = (user: User) => {
    const newSelectedUser: SelectedUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      initials: user.initials,
    };
    setSelectedUsers((prev) => [...prev, newSelectedUser]);
    setInput("");
  };

  // Remove user from selection
  const removeUserFromSelection = (userId: string) => {
    setSelectedUsers((prev) => prev.filter((user) => user.id !== userId));
  };

  // Add user from input (when user types and presses enter)
  const addUserFromInput = () => {
    if (!input.trim()) return;

    const hasAt = input.includes("@");
    const email = hasAt ? input.trim() : "";
    const name = hasAt ? input.split("@")[0] : input.trim();
    const finalEmail =
      email || `${name.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@example.com`;

    const makeInitials = (fullName: string) => {
      const parts = fullName.trim().split(/\s+/);
      if (parts.length === 0) return "U";
      if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
      return (
        parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
      ).toUpperCase();
    };

    const newSelectedUser: SelectedUser = {
      id: `temp-${Date.now()}-${Math.random()}`,
      name,
      email: finalEmail,
      avatar: "/placeholder-user.jpg",
      initials: makeInitials(name),
    };

    setSelectedUsers((prev) => [...prev, newSelectedUser]);
    setInput("");
  };

  // Handle input key press
  const handleInputKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addUserFromInput();
    } else if (
      e.key === "Backspace" &&
      input === "" &&
      selectedUsers.length > 0
    ) {
      // Remove last selected user when backspace is pressed on empty input
      removeUserFromSelection(selectedUsers[selectedUsers.length - 1].id);
    }
  };

  const handleSelectExistingUser = (user: User) => {
    addUserToSelection(user);
  };

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setInput("");
      setSelectedUsers([]);
      setIsInputFocused(false);
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md p-0 overflow-visible bg-white">
        <DialogHeader className="p-6 pb-2">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-medium">
              Add people to {project.name}
            </DialogTitle>
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="h-8 w-8"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 pt-2" autoComplete="off">
          <div className="space-y-4">
            <div className="relative">
              <label
                htmlFor="emails"
                className="block text-sm font-medium mb-1"
              >
                Names or emails <span className="text-red-500">*</span>
              </label>

              {/* Multi-select container */}
              <div
                className="min-h-[40px] w-full border border-gray-300 rounded-md px-3 py-2 bg-white flex flex-wrap items-center gap-2 cursor-text"
                onClick={() => inputRef.current?.focus()}
              >
                {/* Selected users as tags */}
                {selectedUsers.map((user) => (
                  <Badge
                    key={user.id}
                    variant="secondary"
                    className="flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 border-blue-200"
                  >
                    <Avatar className="h-4 w-4">
                      <AvatarFallback className="text-xs">
                        {user.initials || user.name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs">{user.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeUserFromSelection(user.id);
                      }}
                      className="ml-1 hover:bg-blue-200 rounded-full p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}

                {/* Input field */}
                <Input
                  ref={inputRef}
                  id="emails"
                  placeholder={
                    selectedUsers.length === 0
                      ? "e.g., Maria, maria@company.com"
                      : "Add more people..."
                  }
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onFocus={() => setIsInputFocused(true)}
                  onBlur={() => setTimeout(() => setIsInputFocused(false), 150)}
                  onKeyDown={handleInputKeyPress}
                  className="flex-1 min-w-[200px] border-0 p-0 focus:ring-0 focus:outline-none"
                  required={selectedUsers.length === 0}
                />
              </div>

              {/* Dropdown for existing users */}
              {isInputFocused && filteredUsers.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 z-50 bg-white border rounded-md shadow-lg max-h-64 overflow-y-auto">
                  {filteredUsers.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSelectExistingUser(user)}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center gap-3"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>
                          {user.initials || user.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-gray-900">
                          {user.name}
                        </span>
                        <span className="text-xs text-gray-500">
                          {user.email}
                        </span>
                      </div>
                    </button>
                  ))}
                  {/* Spacer to ensure last item is fully scrollable into view */}
                  <div className="h-4" />
                </div>
              )}
            </div>

            {/* <div>
              <p className="text-sm mb-2">or add from</p>
              <div className="flex gap-3">
                <Button type="button" variant="outline" className="flex items-center gap-2 flex-1 justify-start">
                  <Mail className="h-4 w-4 text-red-500" />
                  Google
                </Button>
                <Button type="button" variant="outline" className="flex items-center gap-2 flex-1 justify-start">
                  <MessageSquare className="h-4 w-4 text-green-500" />
                  Slack
                </Button>
                <Button type="button" variant="outline" className="flex items-center gap-2 flex-1 justify-start">
                  <Boxes className="h-4 w-4 text-blue-500" />
                  Microsoft
                </Button>
              </div>
            </div> */}

            <div className="flex items-center gap-2">
              <label
                htmlFor="role"
                className="block text-sm font-medium whitespace-nowrap"
              >
                Role <span className="text-red-500">*</span>
              </label>
            </div>

            <Select value={role} onValueChange={(val: any) => setRole(val)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Member">Member</SelectItem>
                <SelectItem value="Admin">Admin</SelectItem>
                <SelectItem value="Viewer">Viewer</SelectItem>
              </SelectContent>
            </Select>

            <div className="text-sm text-gray-500 mt-2">
              This site is protected by reCAPTCHA and the Google{" "}
              <a href="#" className="text-blue-500">
                Privacy Policy
              </a>{" "}
              and{" "}
              <a href="#" className="text-blue-500">
                Terms of Service
              </a>{" "}
              apply.
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-blue-600 text-white hover:bg-blue-700"
                disabled={isSubmitting || selectedUsers.length === 0}
              >
                {isSubmitting
                  ? "Adding..."
                  : `Add ${selectedUsers.length} ${
                      selectedUsers.length === 1 ? "person" : "people"
                    }`}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
