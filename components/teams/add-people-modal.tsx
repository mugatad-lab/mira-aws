import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, MoreHorizontal } from "lucide-react";
import { useAppState } from "@/hooks/use-app-state";
import { UserRole } from "@/hooks/types";

interface AddPeopleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddPeople: (peopleData: {
    emails: string[];
    project: string;
    source?: "manual" | "google" | "slack" | "microsoft";
  }) => void;
  teamId?: string;
}

export function AddPeopleModal({
  open,
  onOpenChange,
  onAddPeople,
  teamId = "",
}: AddPeopleModalProps) {
  const { state, dispatch } = useAppState();
  const { users, teams } = state.jiraState;

  const [selectedUsers, setSelectedUsers] = useState<any[]>([]);
  const [currentInput, setCurrentInput] = useState("");
  const [selectedTeam, setSelectedTeam] = useState("");
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [filteredUsers, setFilteredUsers] = useState(users);

  // Set selected team when teamId prop is provided
  useEffect(() => {
    if (teamId) {
      setSelectedTeam(teamId);
    }
  }, [teamId]);

  // Reset form state when modal opens/closes
  useEffect(() => {
    if (!open) {
      // Reset all form state when modal closes
      setSelectedUsers([]);
      setCurrentInput("");
      setShowUserDropdown(false);
      if (!teamId) {
        setSelectedTeam("");
      }
    }
  }, [open, teamId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((selectedUsers.length > 0 || currentInput.trim()) && selectedTeam) {
      // Get current team to check existing members
      const currentTeam = teams.find((team) => team.id === selectedTeam);
      const existingMemberEmails =
        currentTeam?.members?.map((member) => member.email.toLowerCase()) || [];

      // Combine selected users and current input
      const allUsersToAdd = [...selectedUsers];
      if (currentInput.trim()) {
        // Add current input as a new user
        allUsersToAdd.push({
          email: currentInput.trim(),
          name: currentInput.split("@")[0] || currentInput,
          isNewUser: true,
        });
      }

      // Process each user
      allUsersToAdd.forEach((userToAdd) => {
        const email = userToAdd.email;

        // Skip if user is already a team member
        if (existingMemberEmails.includes(email.toLowerCase())) {
          console.log(
            `User with email ${email} is already a member of this team`
          );
          return;
        }

        if (userToAdd.isNewUser) {
          // Create new user and add to team
          const newUser = {
            id: `USR-${users.length + 1}`,
            name: userToAdd.name,
            email: email,
            display_name: userToAdd.name,
            avatar: "",
            initials: userToAdd.name.substring(0, 2).toUpperCase(),
            role: UserRole.Member,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          // First add the user to the system
          dispatch({
            type: "ADD_USER",
            payload: newUser,
          });

          // Then add them to the team
          dispatch({
            type: "ADD_MEMBER_TO_TEAM",
            payload: {
              teamId: selectedTeam,
              member: newUser,
            },
          });
        } else {
          // Add existing user to team
          dispatch({
            type: "ADD_MEMBER_TO_TEAM",
            payload: {
              teamId: selectedTeam,
              member: userToAdd,
            },
          });
        }
      });

      // Still call the callback for backward compatibility
      const emailList = allUsersToAdd.map((user) => user.email);
      onAddPeople({
        emails: emailList,
        project: selectedTeam,
        source: "manual",
      });

      // Reset form
      setSelectedUsers([]);
      setCurrentInput("");
      setSelectedTeam("");
      onOpenChange(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCurrentInput(value);

    // Filter users based on current input for auto-completion
    if (value.trim()) {
      const filtered = users.filter(
        (user) =>
          (user.name.toLowerCase().includes(value.toLowerCase()) ||
            user.email.toLowerCase().includes(value.toLowerCase())) &&
          !selectedUsers.some((selected) => selected.id === user.id)
      );
      setFilteredUsers(filtered);
      setShowUserDropdown(filtered.length > 0);
    } else {
      setFilteredUsers(users);
      setShowUserDropdown(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      if (currentInput.trim()) {
        // Add as new user if not already selected
        if (!selectedUsers.some((user) => user.email === currentInput.trim())) {
          setSelectedUsers([
            ...selectedUsers,
            {
              email: currentInput.trim(),
              name: currentInput.split("@")[0] || currentInput.trim(),
              isNewUser: true,
            },
          ]);
        }
        setCurrentInput("");
        setShowUserDropdown(false);
      }
    } else if (
      e.key === "Backspace" &&
      !currentInput &&
      selectedUsers.length > 0
    ) {
      // Remove last selected user if backspace is pressed on empty input
      setSelectedUsers(selectedUsers.slice(0, -1));
    }
  };

  const handleUserSelect = (user: any) => {
    // Add user to selected users if not already selected
    if (!selectedUsers.some((selected) => selected.id === user.id)) {
      setSelectedUsers([...selectedUsers, { ...user, isNewUser: false }]);
    }
    setCurrentInput("");
    setShowUserDropdown(false);
  };

  const removeSelectedUser = (userToRemove: any) => {
    setSelectedUsers(
      selectedUsers.filter((user) =>
        user.isNewUser
          ? user.email !== userToRemove.email
          : user.id !== userToRemove.id
      )
    );
  };
  console.log({ selectedTeam, teams });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-white">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <DialogTitle className="text-lg font-medium">Add people</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Names or emails */}
          <div className="space-y-2 relative">
            <Label
              htmlFor="emails"
              className="text-sm font-medium text-gray-700"
            >
              Names or emails <span className="text-red-500">*</span>
            </Label>

            {/* Bubble container */}
            <div className="min-h-[40px] border border-gray-300 rounded-md p-2 bg-white flex flex-wrap gap-2 items-center focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
              {/* Selected user bubbles */}
              {selectedUsers.map((user, index) => (
                <div
                  key={user.isNewUser ? `new-${user.email}` : user.id}
                  className="flex items-center gap-1 bg-gray-100 rounded-full px-2 py-1 text-sm"
                >
                  {!user.isNewUser && (
                    <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                      {user.initials}
                    </div>
                  )}
                  <span className="text-gray-700">
                    {user.isNewUser ? user.email : user.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeSelectedUser(user)}
                    className="w-4 h-4 rounded-full bg-gray-400 hover:bg-gray-600 text-white flex items-center justify-center text-xs"
                  >
                    ×
                  </button>
                </div>
              ))}

              {/* Input field */}
              <input
                type="text"
                value={currentInput}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onFocus={() =>
                  currentInput.trim() &&
                  setShowUserDropdown(filteredUsers.length > 0)
                }
                onBlur={() => setTimeout(() => setShowUserDropdown(false), 150)}
                placeholder={
                  selectedUsers.length === 0
                    ? "e.g., Maria, maria@company.com"
                    : "Add more..."
                }
                className="flex-1 min-w-[120px] border-none outline-none bg-transparent"
              />
            </div>

            {/* User dropdown for auto-completion */}
            {showUserDropdown && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-40 overflow-y-auto">
                {filteredUsers.slice(0, 5).map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => handleUserSelect(user)}
                    className="w-full text-left px-3 py-2 hover:bg-gray-100 flex items-center gap-2"
                  >
                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                      {user.initials}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium">{user.name}</div>
                      <div className="text-xs text-gray-500">{user.email}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          {/* Integration options 
          <div className="space-y-3">
            <Label className="text-sm text-gray-600">
              or add from
            </Label>
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="flex items-center gap-2 px-4 py-2"
                onClick={() => handleIntegrationClick('google')}
              >
                <div className="w-4 h-4 rounded-full bg-white flex items-center justify-center">
                  <svg className="w-3 h-3" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                </div>
                Google
              </Button>
              
              <Button
                type="button"
                variant="outline"
                className="flex items-center gap-2 px-4 py-2"
                onClick={() => handleIntegrationClick('slack')}
              >
                <div className="w-4 h-4 flex items-center justify-center">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.522 2.521 2.528 2.528 0 0 1-2.522-2.521V2.522A2.528 2.528 0 0 1 15.166 0a2.528 2.528 0 0 1 2.522 2.522v6.312zM15.166 18.956a2.528 2.528 0 0 1 2.522 2.522A2.528 2.528 0 0 1 15.166 24a2.528 2.528 0 0 1-2.522-2.522v-2.522h2.522zM15.166 17.688a2.528 2.528 0 0 1-2.522-2.523 2.528 2.528 0 0 1 2.522-2.52h6.312A2.528 2.528 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.312z" fill="#E01E5A"/>
                  </svg>
                </div>
                Slack
              </Button>
              
              <Button
                type="button"
                variant="outline"
                className="flex items-center gap-2 px-4 py-2"
                onClick={() => handleIntegrationClick('microsoft')}
              >
                <div className="w-4 h-4 flex items-center justify-center">
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#F25022" d="M1 1h10v10H1z"/>
                    <path fill="#00A4EF" d="M13 1h10v10H13z"/>
                    <path fill="#7FBA00" d="M1 13h10v10H1z"/>
                    <path fill="#FFB900" d="M13 13h10v10H13z"/>
                  </svg>
                </div>
                Microsoft
              </Button>
            </div>
          </div>*/}
          {!teamId && (
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">
                Select which team they&apos;ll be added to
              </Label>
              <Select value={selectedTeam} onValueChange={setSelectedTeam}>
                <SelectTrigger className="w-full">
                  {selectedTeam ? (
                    teams.find((team) => +team.id === +selectedTeam)?.name
                  ) : (
                    <SelectValue placeholder="Select a team" />
                  )}
                </SelectTrigger>
                <SelectContent>
                  {teams.map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {/* reCAPTCHA notice */}
          <div className="text-xs text-gray-500">
            This site is protected by reCAPTCHA and the Google{" "}
            <a href="#" className="text-blue-600 hover:underline">
              Privacy Policy
            </a>{" "}
            and{" "}
            <a href="#" className="text-blue-600 hover:underline">
              Terms of Service
            </a>{" "}
            apply.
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
              disabled={
                (selectedUsers.length === 0 && !currentInput.trim()) ||
                !selectedTeam
              }
            >
              Add
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
