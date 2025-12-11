import { useState, useRef, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { X, Users, Mail } from "lucide-react";
import { useAppState } from "@/hooks/use-app-state";
import { User, UserRole } from "@/hooks/types";

interface CreateTeamModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateTeamModal({ open, onOpenChange }: CreateTeamModalProps) {
  const { state, dispatch } = useAppState();
  const { users } = state.jiraState;

  const [teamName, setTeamName] = useState("");
  const [members, setMembers] = useState<User[]>([]);
  const [allowAnyoneToJoin, setAllowAnyoneToJoin] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (teamName.trim() && members.length > 0) {
      // Dispatch CREATE_TEAM action directly with selected User objects
      dispatch({
        type: "CREATE_TEAM",
        payload: {
          name: teamName.trim(),
          description: ``,
          members: members,
        },
      });

      // Reset form
      setTeamName("");
      setMembers([]);
      setAllowAnyoneToJoin(false);
      setSearchQuery("");
      setShowDropdown(false);
      setHighlightedIndex(-1);
      onOpenChange(false);
    }
  };

  const removeMember = (memberIdToRemove: string) => {
    setMembers(members.filter((member) => member.id !== memberIdToRemove));
  };

  const addMember = (user: User) => {
    if (!members.find((member) => member.id === user.id)) {
      setMembers([...members, user]);
      setSearchQuery("");
      setShowDropdown(false);
      setHighlightedIndex(-1);
      inputRef.current?.focus();
    }
  };

  // Filter available users based on search query
  const filteredUsers = users.filter(
    (user) =>
      !members.find((m) => m.id === user.id) &&
      (user.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Check if search query looks like an email for new user creation
  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const canCreateNewUser =
    searchQuery.trim() &&
    isValidEmail(searchQuery.trim()) &&
    !users.find(
      (user) => user.email.toLowerCase() === searchQuery.toLowerCase().trim()
    ) &&
    !members.find(
      (member) =>
        member.email.toLowerCase() === searchQuery.toLowerCase().trim()
    );

  // Create new user from email
  const createNewUser = () => {
    if (!canCreateNewUser) return;

    const email = searchQuery.trim().toLowerCase();
    const namePart = email.split("@")[0];
    const name = namePart.charAt(0).toUpperCase() + namePart.slice(1);

    const newUser: User = {
      id: `USR-${users.length + 1}`,
      name: name,
      display_name: name,
      email: email,
      avatar: "", // Will be set to default
      initials: name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
      role: UserRole.Member,
      isActive: true,
      createdAt: Date.now().toString(),
      updatedAt: Date.now().toString(),
    };

    // Add user to global state
    dispatch({ type: "ADD_USER", payload: newUser });

    // Add to current selection
    addMember(newUser);
  };

  // Handle input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    setShowDropdown(value.length > 0);
    setHighlightedIndex(-1);
  };

  // Handle input focus - only show dropdown if there's actual search content
  const handleInputFocus = () => {
    if (searchQuery.trim().length > 0 && !showDropdown) {
      setShowDropdown(true);
    }
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown) return;

    const allOptions = [
      ...filteredUsers,
      ...(canCreateNewUser ? ["create-new"] : []),
    ];

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < allOptions.length - 1 ? prev + 1 : 0
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : allOptions.length - 1
        );
        break;
      case "Enter":
        e.preventDefault();
        if (highlightedIndex >= 0) {
          if (highlightedIndex < filteredUsers.length) {
            addMember(filteredUsers[highlightedIndex]);
          } else if (canCreateNewUser) {
            createNewUser();
          }
        }
        break;
      case "Escape":
        e.preventDefault();
        setShowDropdown(false);
        setHighlightedIndex(-1);
        break;
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
        setHighlightedIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-medium">
            <Users className="w-5 h-5" />
            Create team
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="text-sm text-gray-600">
            Required fields are marked with an asterisk{" "}
            <span className="text-red-500">*</span>
          </div>

          {/* Team Name */}
          <div className="space-y-2">
            <Label
              htmlFor="team-name"
              className="text-sm font-medium text-gray-700"
            >
              Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="team-name"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="w-full"
              required
            />
          </div>

          {/* Add Team Members */}
          <div className="space-y-2 relative">
            <Label className="text-sm font-medium text-gray-700">
              Add team members <span className="text-red-500">*</span>
            </Label>

            {/* Multi-select input with tags */}
            <div className="min-h-[40px] border rounded-md p-2 flex flex-wrap gap-2 items-center bg-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
              {members.map((member, index) => (
                <div
                  key={index}
                  className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-sm"
                >
                  <div className="w-4 h-4 bg-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-semibold">
                      {member.initials}
                    </span>
                  </div>
                  <span>{member.name}</span>
                  <button
                    type="button"
                    onClick={() => removeMember(member.id)}
                    className="ml-1 text-blue-600 hover:text-blue-800"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}

              {/* Search input */}
              <Input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={handleInputChange}
                onFocus={handleInputFocus}
                onKeyDown={handleKeyDown}
                placeholder={
                  members.length === 0
                    ? "Enter name or email address"
                    : "Enter more"
                }
                className="border-0 shadow-none focus-visible:ring-0 p-0 h-auto min-w-[120px] flex-1"
              />
            </div>

            {/* Dropdown for search results */}
            {showDropdown && (
              <div
                ref={dropdownRef}
                className="absolute top-full left-0 right-0 z-50 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto mt-1"
              >
                {/* Existing users */}
                {filteredUsers.map((user, index) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => addMember(user)}
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-100 flex items-center gap-2 ${
                      highlightedIndex === index ? "bg-gray-100" : ""
                    }`}
                  >
                    <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-semibold">
                        {user.initials}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="font-medium">{user.name}</div>
                      <div className="text-xs text-gray-500">{user.email}</div>
                    </div>
                  </button>
                ))}

                {/* Create new user option */}
                {canCreateNewUser && (
                  <button
                    type="button"
                    onClick={createNewUser}
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-100 flex items-center gap-2 border-t ${
                      highlightedIndex === filteredUsers.length
                        ? "bg-gray-100"
                        : ""
                    }`}
                  >
                    <div className="w-6 h-6 bg-gray-400 rounded-full flex items-center justify-center">
                      <Mail className="w-3 h-3 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium">Select an email address</div>
                      <div className="text-xs text-gray-500">
                        {searchQuery.trim()}
                      </div>
                    </div>
                  </button>
                )}

                {/* No results */}
                {filteredUsers.length === 0 &&
                  !canCreateNewUser &&
                  searchQuery.trim() && (
                    <div className="px-3 py-2 text-sm text-gray-500">
                      No users found matching "{searchQuery}"
                    </div>
                  )}
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700"
              disabled={!teamName.trim() || members.length === 0}
            >
              Create
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
