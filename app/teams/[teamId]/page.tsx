"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MoreHorizontal,
  Plus,
  AlertTriangle,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppState } from "@/hooks/use-app-state";
import { AddPeopleModal } from "@/components/teams/add-people-modal";

interface TeamDetailPageProps {
  params: Promise<{
    teamId: string;
  }>;
}

export default function TeamDetailPage({ params }: TeamDetailPageProps) {
  const router = useRouter();
  const { state, dispatch } = useAppState();
  const [isAddPeopleModalOpen, setIsAddPeopleModalOpen] = useState(false);
  const [isDeleteConfirmed, setIsDeleteConfirmed] = useState(false);

  // Get delete modal state from global state
  const isDeleteModalOpen = state.uiState.modals.deleteTeam;
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");

  // Unwrap params using React.use()
  const { teamId } = React.use(params);

  // Find the team by ID
  const team = state.jiraState.teams.find((t) => +t.id === +teamId);

  if (!team) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">
            Team not found
          </h1>
          <p className="text-gray-600 mb-4">
            The team you're looking for doesn't exist.
          </p>
          <Button onClick={() => router.push("/teams")}>Back to Teams</Button>
        </div>
      </div>
    );
  }

  const teamMembers = team.members || [];
  const agents = []; // Placeholder for agents

  const handleAddPeople = (peopleData: {
    emails: string[];
    project: string;
    source?: "manual" | "google" | "slack" | "microsoft";
  }) => {
    // Handle the add people result - this can be expanded if needed
    console.log("People added:", peopleData);
  };

  const handleDeleteTeam = () => {
    dispatch({
      type: "SET_MODAL_OPEN",
      payload: { modal: "deleteTeam", isOpen: true },
    });
  };

  const handleConfirmDelete = () => {
    if (isDeleteConfirmed) {
      dispatch({
        type: "DELETE_TEAM",
        payload: teamId,
      });
      router.push("/teams");
    }
  };

  const handleCancelDelete = () => {
    dispatch({
      type: "SET_MODAL_OPEN",
      payload: { modal: "deleteTeam", isOpen: false },
    });
    setIsDeleteConfirmed(false);
  };

  const handleEditName = () => {
    setEditedName(team?.name || "");
    setIsEditingName(true);
  };

  const handleSaveName = () => {
    if (editedName.trim() && editedName.trim() !== team?.name) {
      dispatch({
        type: "UPDATE_TEAM",
        payload: {
          ...team,
          name: editedName.trim(),
          updatedAt: new Date().toISOString(),
        },
      });
    }
    setIsEditingName(false);
  };

  const handleCancelEdit = () => {
    setIsEditingName(false);
    setEditedName("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSaveName();
    } else if (e.key === "Escape") {
      handleCancelEdit();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with yellow banner */}
      <div className="w-full bg-gradient-to-r from-yellow-200 to-yellow-300 h-32"></div>

      {/* Content container */}
      <div className="max-w-7xl mx-auto px-6 -mt-8">
        {/* Team header */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push("/teams")}
                className="p-2"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-blue-600"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M16 4c0-1.11.89-2 2-2s2 .89 2 2-.89 2-2 2-2-.89-2-2zM4 18v-4h3v4h2v-7.5c0-.83.67-1.5 1.5-1.5S12 9.67 12 10.5V18h2v-4h3v4h2V10.5c0-2.21-1.79-4-4-4H8.5c-2.21 0-4 1.79-4 4V18H4z" />
                </svg>
              </div>
              {isEditingName ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    onKeyDown={handleKeyPress}
                    className="text-xl font-semibold text-gray-900 border-blue-500 focus:border-blue-600 bg-white"
                    autoFocus
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleSaveName}
                    className="h-8 w-8 p-0 hover:bg-gray-100"
                  >
                    <Check className="w-4 h-4 text-green-600" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleCancelEdit}
                    className="h-8 w-8 p-0 hover:bg-gray-100"
                  >
                    <X className="w-4 h-4 text-gray-600" />
                  </Button>
                </div>
              ) : (
                <h1
                  className="text-xl font-semibold text-gray-900 cursor-pointer hover:text-blue-600 transition-colors"
                  onClick={handleEditName}
                >
                  {team.name}
                </h1>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => setIsAddPeopleModalOpen(true)}>
                Add people
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {/* <DropdownMenuItem>
                    Team settings
                  </DropdownMenuItem> */}
                  <DropdownMenuItem
                    onClick={handleDeleteTeam}
                    className="text-red-600 focus:text-red-600"
                  >
                    Delete team
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Main content grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column */}
          <div className="lg:col-span-2 space-y-6">
            {/* About section */}
            {/* <div className="bg-white rounded-lg shadow-sm border p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">About</h2>
              <div className="space-y-4">
                <p className="text-gray-600">
                  Your CEO steps into the elevator. "What's your team working on?"
                </p>
                <Textarea
                  value={aboutText}
                  onChange={(e) => setAboutText(e.target.value)}
                  className="min-h-[80px] resize-none"
                  placeholder="Write your answer here."
                />
              </div>
            </div> */}

            {/* Team links section */}
            {/* <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Team links</h2>
                <Button variant="ghost" size="sm">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Button variant="ghost" size="sm" className="text-gray-600">
                    <Plus className="w-4 h-4 mr-2" />
                    Add project
                  </Button>
                  <div className="flex items-center gap-1">
                    <div className="w-4 h-4 bg-blue-500 rounded-sm"></div>
                    <span className="text-sm text-gray-600">Jira</span>
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="text-gray-600 w-full justify-start">
                  <Plus className="w-4 h-4 mr-2" />
                  Add any web link
                </Button>
              </div>
            </div> */}
          </div>

          {/* Right column */}
          <div className="space-y-6">
            {/* Members section */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Members
                  </h2>
                  <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                    {teamMembers.length}
                  </span>
                  {/* <div className="w-4 h-4 bg-gray-300 rounded-full flex items-center justify-center">
                    <span className="text-gray-600 text-xs">i</span>
                  </div> */}
                </div>
                <Button
                  onClick={() => setIsAddPeopleModalOpen(true)}
                  variant="ghost"
                  size="sm"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="space-y-3">
                {teamMembers.map((member) => (
                  <div key={member.id} className="flex items-center gap-3">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="bg-blue-500 text-white text-xs font-semibold">
                        {member.initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm text-gray-900">{member.name}</span>
                  </div>
                ))}
                {teamMembers.length === 0 && (
                  <p className="text-sm text-gray-500">No members added yet</p>
                )}
              </div>
            </div>

            {/* Agents section */}
            {/* <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-gray-900">Agents</h2>
                  <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                    {agents.length}
                  </span>
                </div>
              </div>
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <div className="relative">
                    <div className="w-8 h-8 bg-orange-400 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    </div>
                    <div className="absolute -top-1 -right-1 w-3 h-3">
                      <svg className="w-full h-full text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div> */}
          </div>
        </div>

        {/* Team activity section */}
        {/* <div className="mt-6 bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Team activity</h2>
          <div className="space-y-4"> */}
        {/* Activity items */}
        {/* <div className="flex items-start gap-3">
              <div className="w-5 h-5 bg-blue-500 rounded flex items-center justify-center mt-0.5">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                </svg>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-gray-900">test task for story</span>
                  <span className="text-sm text-gray-500">Cryptocurrency Payment Gateway</span>
                </div>
                <p className="text-sm text-gray-500">You created this on 8 August 2025</p>
              </div>
            </div> */}

        {/* <div className="flex items-start gap-3">
              <div className="w-5 h-5 bg-green-500 rounded flex items-center justify-center mt-0.5">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-gray-900">test story</span>
                  <span className="text-sm text-gray-500">Cryptocurrency Payment Gateway</span>
                </div>
                <p className="text-sm text-gray-500">You created this on 8 August 2025</p>
              </div>
            </div> */}

        {/* <div className="flex items-start gap-3">
              <div className="w-5 h-5 bg-yellow-500 rounded flex items-center justify-center mt-0.5">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-gray-900">Explore VR travel features</span>
                  <span className="text-sm text-gray-500">My discovery project</span>
                </div>
                <p className="text-sm text-gray-500">You created this on 7 August 2025</p>
              </div>
            </div> */}

        {/* <div className="flex items-start gap-3">
              <div className="w-5 h-5 bg-yellow-500 rounded flex items-center justify-center mt-0.5">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-gray-900">Refactor user profile data</span>
                  <span className="text-sm text-gray-500">My discovery project</span>
                </div>
                <p className="text-sm text-gray-500">You created this on 7 August 2025</p>
              </div>
            </div> */}

        {/* <div className="flex items-start gap-3">
              <div className="w-5 h-5 bg-yellow-500 rounded flex items-center justify-center mt-0.5">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-gray-900">Improve waiting list experience</span>
                  <span className="text-sm text-gray-500">My discovery project</span>
                </div>
                <p className="text-sm text-gray-500">You created this on 7 August 2025</p>
              </div>
            </div> */}
        {/* </div> */}

        {/* <div className="mt-6 pt-4 border-t">
            <Button variant="ghost" className="text-blue-600 hover:text-blue-700">
              Show more
            </Button>
          </div> */}
        {/* </div> */}
      </div>

      {/* Add People Modal */}
      {isAddPeopleModalOpen && (
        <AddPeopleModal
          open={isAddPeopleModalOpen}
          onOpenChange={setIsAddPeopleModalOpen}
          onAddPeople={handleAddPeople}
          teamId={teamId}
        />
      )}

      {/* Delete Team Modal */}
      <Dialog
        open={isDeleteModalOpen}
        onOpenChange={(isOpen) =>
          dispatch({
            type: "SET_MODAL_OPEN",
            payload: { modal: "deleteTeam", isOpen },
          })
        }
      >
        <DialogContent className="bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              Delete the '{team?.name}' team?
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              All information and references to this team will be removed, and
              you will no longer be able to access, mention, or assign work to
              this team.
            </p>

            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-900">
                Here's what might be impacted:
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                  Work items
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                  Alerts
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                  Goals
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                  Integrations
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                  Projects
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                  Schedules
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                  On-call settings
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                  Components
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                  Automations
                </div>
              </div>
            </div>

            <div className="border-t border-b py-3">
              <Button
                variant="link"
                className="h-auto p-0 text-blue-600 text-sm"
              >
                Read more about deleting a team
              </Button>
            </div>

            <div className="flex items-start space-x-2">
              <Checkbox
                id="delete-confirm"
                checked={isDeleteConfirmed}
                onCheckedChange={(checked) =>
                  setIsDeleteConfirmed(checked === true)
                }
              />
              <label
                htmlFor="delete-confirm"
                className="text-sm text-gray-600 leading-5"
              >
                I understand that deleting this team is permanent and cannot be
                undone.
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={handleCancelDelete}>
                Cancel
              </Button>
              <Button
                onClick={handleConfirmDelete}
                disabled={!isDeleteConfirmed}
                className="bg-red-600 hover:bg-red-700 disabled:bg-gray-300"
              >
                Delete team
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
