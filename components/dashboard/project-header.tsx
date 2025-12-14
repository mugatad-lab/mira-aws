"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useAppState } from "@/hooks/use-app-state";
import {
  Maximize2,
  Share,
  Archive,
  MoreHorizontal,
  ChevronRight,
  Plus,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState } from "react";

interface ProjectHeaderProps {
  activeTab?:
    | "summary"
    | "allwork"
    | "backlog"
    | "board"
    | "code"
    | "timeline"
    | "pages"
    | "forms"
    | "calendar"
    | "list"
    | "archived";
  projectName?: string;
}

export default function ProjectHeader({
  activeTab = "board",
  projectName = "TLC-Version 2",
}: ProjectHeaderProps) {
  const { state, dispatch } = useAppState();
  const projectId =
    state.uiState.currentProject?.id ||
    state.jiraState.projects[0]?.id ||
    "PRJ-1";
  const customTabs = state.uiState.customNavTabs?.[projectId] || [];
  const [selectedPlusItem, setSelectedPlusItem] =
    useState<"archived">("archived");
  const [menuOpen, setMenuOpen] = useState(false);
  const showArchivedOption = !customTabs.includes("Archived work items");

  // Find the board for this project
  const projectBoard = state.jiraState.boards.find(
    (board) => board.projectId === projectId
  );
  const boardId = projectBoard?.id;
  return (
    <div className="border-b border-border-primary bg-white px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Breadcrumb and Project Info */}
        <div className="flex items-center space-x-2">
          <span className="text-sm text-text-secondary">Projects</span>
          <ChevronRight className="w-4 h-4 text-text-tertiary" />
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-primary-400 rounded-sm flex items-center justify-center">
              <span className="text-white font-bold text-xs">
                {projectName.charAt(0).toUpperCase()}
              </span>
            </div>
            <h1 className="text-lg font-semibold text-text-primary">
              {projectName}
            </h1>
            {/* <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 rounded-sm hover:bg-neutral-50 hover:text-primary-400"
            >
              <MoreHorizontal className="w-4 h-4" />
            </Button> */}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 rounded-sm hover:bg-neutral-50 hover:text-primary-400"
          >
            <Maximize2 className="w-4 h-4" />
          </Button> */}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-3 rounded-sm hover:bg-neutral-50 hover:text-primary-400 flex items-center gap-2"
            onClick={() => {
              const currentProject = state.jiraState.projects.find(
                (p) => p.id === projectId
              );
              if (currentProject) {
                dispatch({
                  type: "SET_ADD_PEOPLE_PROJECT",
                  payload: currentProject,
                });
                dispatch({
                  type: "SET_MODAL_OPEN",
                  payload: { modal: "addPeople", isOpen: true },
                });
              }
            }}
          >
            <Share className="w-4 h-4" />
            <span className="text-sm font-medium">Share</span>
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center space-x-6 mt-4 border-b border-border-primary">
        <Link href={`/projects/${projectId}/summary`}>
          <Button
            variant="ghost"
            className={`${
              activeTab === "summary"
                ? "text-primary-400 border-b-2 border-primary-400"
                : "text-text-secondary"
            } hover:text-primary-400 hover:bg-neutral-50 rounded-sm pb-3 px-2 text-sm font-medium`}
          >
            Summary
          </Button>
        </Link>
        <Link href={`/projects/${projectId}/backlog`}>
          <Button
            variant="ghost"
            className={`${
              activeTab === "backlog"
                ? "text-primary-400 border-b-2 border-primary-400"
                : "text-text-secondary"
            } hover:text-primary-400 hover:bg-neutral-50 rounded-sm pb-3 px-2 text-sm font-medium`}
          >
            Backlog
          </Button>
        </Link>
        <Link href={`/projects/${projectId}/board`}>
          <Button
            variant="ghost"
            className={`${
              activeTab === "board"
                ? "text-primary-400 border-b-2 border-primary-400"
                : "text-text-secondary"
            } hover:text-primary-400 hover:bg-neutral-50 rounded-sm pb-3 px-2 text-sm font-medium`}
          >
            Board
          </Button>
        </Link>
        {/* <Link href={`/projects/${projectId}/pages`}>
        <Button
          variant="ghost"
          className={`${
            activeTab === 'pages'
              ? 'text-primary-400 border-b-2 border-primary-400'
              : 'text-text-secondary'
          } hover:text-primary-400 hover:bg-neutral-50 rounded-sm pb-3 px-2 text-sm font-medium`}
        >
          Pages
        </Button>
        </Link> */}
        <Link href={`/projects/${projectId}/calendar`}>
          <Button
            variant="ghost"
            className={`${
              activeTab === "calendar"
                ? "text-primary-400 border-b-2 border-primary-400"
                : "text-text-secondary"
            } hover:text-primary-400 hover:bg-neutral-50 rounded-sm pb-3 px-2 text-sm font-medium`}
          >
            Calendar
          </Button>
        </Link>
        {/* <Button
          variant="ghost"
          className="text-text-secondary hover:text-primary-400 hover:bg-neutral-50 rounded-sm pb-3 px-2 text-sm font-medium"
        >
          Code
        </Button> */}

        {/* Timeline button - links to board timeline if board exists */}
        {boardId && (
          <Link href={`/projects/${projectId}/board/${boardId}/timeline`}>
            <Button
              variant="ghost"
              className={`${
                activeTab === "timeline"
                  ? "text-primary-400 border-b-2 border-primary-400"
                  : "text-text-secondary"
              } hover:text-primary-400 hover:bg-neutral-50 rounded-sm pb-3 px-2 text-sm font-medium`}
            >
              Timeline
            </Button>
          </Link>
        )}

        {/* Pages button commented out for now because it's not used in the prompts */}
        {/* <Button
          variant="ghost"
          className="text-text-secondary hover:text-primary-400 hover:bg-neutral-50 rounded-sm pb-3 px-2 text-sm font-medium"
        >
          Pages
        </Button> */}
        <Link href={`/projects/${projectId}/forms`}>
          <Button
            variant="ghost"
            className={`${
              activeTab === "forms"
                ? "text-primary-400 border-b-2 border-primary-400"
                : "text-text-secondary"
            } hover:text-primary-400 hover:bg-neutral-50 rounded-sm pb-3 px-2 text-sm font-medium`}
          >
            Forms
          </Button>
        </Link>

        {customTabs.includes("Archived work items") && (
          <Link href={`/projects/${projectId}/archived`}>
            <Button
              variant="ghost"
              className={`${
                activeTab === "archived"
                  ? "text-primary-400 border-b-2 border-primary-400"
                  : "text-text-secondary"
              } hover:text-primary-400 hover:bg-neutral-50 rounded-sm pb-3 px-2 text-sm font-medium`}
            >
              Archived work items
            </Button>
          </Link>
        )}
        <Link href={`/projects/${projectId}/all-work`}>
          <Button
            variant="ghost"
            className={`${
              activeTab === "allwork"
                ? "text-primary-400 border-b-2 border-primary-400"
                : "text-text-secondary"
            } hover:text-primary-400 hover:bg-neutral-50 rounded-sm pb-3 px-2 text-sm font-medium`}
          >
            All work
          </Button>
        </Link>

        {/* Plus dropdown: only show when Archived work items tab is not present */}
        {showArchivedOption && (
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="text-text-secondary hover:text-primary-400 hover:bg-neutral-50 rounded-sm pb-3 px-2 text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="p-0 w-[560px] bg-white shadow-xl rounded-md overflow-hidden">
              <div className="flex">
                {/* Left menu list (only Archived work items) */}
                <div className="w-60 py-2 border-r border-border-primary">
                  <DropdownMenuItem
                    onSelect={(e) => {
                      e.preventDefault();
                      setSelectedPlusItem("archived");
                    }}
                    className={`cursor-pointer flex items-center gap-3 px-5 py-3 ${
                      selectedPlusItem === "archived"
                        ? "bg-blue-50 text-blue-600"
                        : ""
                    }`}
                  >
                    <Archive className="w-4 h-4" /> Archived work items
                  </DropdownMenuItem>
                </div>
                {/* Right preview pane (Archived work items) */}
                <div className="flex-1 p-6 bg-[#F4F5F7]">
                  <div className="space-y-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/form-image.svg"
                      alt="preview"
                      className="w-full rounded-md border"
                    />
                    <div className="text-2xl font-semibold">
                      Archived work items
                    </div>
                    <div className="text-sm text-gray-600">
                      Browse all archived work across this project in a simple
                      table.
                    </div>
                    <Button
                      onClick={() => {
                        dispatch({
                          type: "ADD_NAV_TAB",
                          payload: { projectId, label: "Archived work items" },
                        });
                        setMenuOpen(false);
                      }}
                      className="bg-blue-600 text-white hover:bg-blue-700"
                    >
                      Add to navigation
                    </Button>
                  </div>
                </div>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
}
