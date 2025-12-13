"use client";

import { useState, useEffect, useMemo, use } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppState } from "@/hooks/use-app-state";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface PageProps {
  params: {
    id: string;
  };
}

export default function ProjectSettingsPage({ params }: PageProps) {
  const router = useRouter();
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  const { state, dispatch } = useAppState();
  const project =
    state.jiraState.projects.find((p) => p.id === projectId) ||
    state.uiState.currentProject;
  const isLoading = state.uiState.loading.projects;
  const error = state.uiState.errors.projects;
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [key, setKey] = useState("");
  const [category, setCategory] = useState("");
  const [isFormInitialized, setIsFormInitialized] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Icon modal state
  const [iconModalOpen, setIconModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const presetColors = [
    "#2563eb",
    "#ef4444",
    "#10b981",
    "#f59e0b",
    "#8b5cf6",
    "#0ea5e9",
  ];
  const generateSolidIcon = (color: string) =>
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><rect width='100%' height='100%' fill='${color}'/></svg>`
    );

  // Initialize form with project data when loaded - only once
  useEffect(() => {
    if (project && !isFormInitialized) {
      setName(project.name);
      setDescription(project.description || "");
      setKey(project.key || "");
      setCategory(project.category || "");
      setPreviewUrl(project.iconUrl || null);
      setIsFormInitialized(true);
    }
  }, [project, isFormInitialized]);

  // Determine if there are unsaved changes
  const isDirty = useMemo(() => {
    if (!project || !isFormInitialized) return false;
    const iconChanged = (previewUrl || null) !== (project.iconUrl || null);
    const nameChanged = name !== (project.name || "");
    const descChanged = (description || "") !== (project.description || "");
    const categoryChanged = category !== (project.category || "");
    return iconChanged || nameChanged || descChanged || categoryChanged;
  }, [project, name, description, previewUrl, category, isFormInitialized]);

  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    try {
      setIsUpdating(true);

      // Combine all changes into a single update
      const updatedProject = {
        ...project,
        name,
        description,
        category,
        iconUrl: previewUrl || undefined,
      };

      // Call the API via dispatch (await to catch errors)
      await dispatch({ type: "UPDATE_PROJECT", payload: updatedProject });

      // Toast success only after API call succeeds
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: `toast-${Date.now()}`,
          title: "Saved",
          description: "Project settings have been updated.",
          open: true,
        },
      });
    } catch (error) {
      console.error("Failed to update project:", error);
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: `toast-${Date.now()}`,
          title: "Failed to save",
          description: "Please try again.",
          variant: "destructive",
          open: true,
        },
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteProject = async () => {
    try {
      setIsDeleting(true);
      await dispatch({ type: "DELETE_PROJECT", payload: projectId });
      setIsDeleteDialogOpen(false);
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: `toast-${Date.now()}`,
          title: "Project deleted",
          description: "The project has been moved to trash.",
          open: true,
        },
      });
      router.push("/projects/manage");
    } catch (error) {
      console.error("Failed to delete project:", error);
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: `toast-${Date.now()}`,
          title: "Failed to delete",
          description: "Could not delete the project. Please try again.",
          variant: "destructive",
          open: true,
        },
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const onSelectFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const confirmIconSelection = () => {
    // Optimistically set current project's icon so avatar updates immediately; actual save occurs on Save Changes
    if (project) {
      dispatch({
        type: "UPDATE_PROJECT",
        payload: { ...project, iconUrl: previewUrl || null } as any,
      });
    }
    setIconModalOpen(false);
  };

  if (isLoading) {
    return <div className="p-8 text-center">Loading project details...</div>;
  }

  if (error || !project) {
    return (
      <div className="p-8 text-center text-red-500">Error loading project</div>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Details</h1>
        <div className="flex-shrink-0">
          <TooltipProvider delayDuration={0}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="w-10 h-10 rounded-full cursor-not-allowed opacity-60"
                  onClick={(e) => e.preventDefault()}
                >
                  ⋯
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>This feature is not yet implemented</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      <div className="space-y-8">
        <div className="flex gap-8">
          <div className="flex-1">
            {/* Project Avatar */}
            <div className="mb-8">
              <div className="w-40 h-40 bg-blue-600 rounded flex items-center justify-center overflow-hidden mx-auto">
                {project.iconUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={project.iconUrl}
                    alt={project.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-5xl text-white font-semibold">
                    {project.key.substring(0, 1)}
                  </span>
                )}
              </div>
              <div className="flex justify-center">
                <TooltipProvider delayDuration={0}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3 cursor-not-allowed opacity-60"
                        onClick={(e) => e.preventDefault()}
                      >
                        Change icon
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <p>This feature is not yet implemented</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>

            <div className="text-sm text-gray-600 mb-1">
              Required fields are marked with an asterisk{" "}
              <span className="text-red-500">*</span>
            </div>

            <form onSubmit={handleUpdateProject} className="space-y-6">
              <div className="space-y-2">
                <Label
                  htmlFor="name"
                  className="text-sm font-medium flex items-center"
                >
                  Name <span className="text-red-500 ml-1">*</span>
                </Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Project name"
                  required
                  className="border-gray-300"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="key"
                  className="text-sm font-medium flex items-center"
                >
                  Project key <span className="text-red-500 ml-1">*</span>
                </Label>
                <Input
                  id="key"
                  value={key}
                  disabled
                  className="bg-gray-50 text-gray-500 border-gray-300"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category" className="text-sm font-medium">
                  Category
                </Label>
                <Select
                  value={
                    isFormInitialized
                      ? category || "none"
                      : project?.category || "none"
                  }
                  onValueChange={(val) =>
                    setCategory(val === "none" ? "" : val)
                  }
                >
                  <SelectTrigger className="border-gray-300">
                    <SelectValue placeholder="Choose a category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="software">Software</SelectItem>
                    <SelectItem value="business">Business</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="lead"
                  className="text-sm font-medium flex items-center"
                >
                  Project lead
                </Label>
                <div className="flex items-center p-2 border rounded border-gray-300">
                  <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white font-medium">
                    J
                  </div>
                  <span className="ml-2">Jordan</span>
                </div>
                <p className="text-xs text-gray-500">
                  Make sure your project lead has access to work items in the
                  project.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-medium">
                  Description
                </Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this project about?"
                  rows={4}
                  className="border-gray-300"
                />
              </div>

              <div className="pt-4">
                <Button
                  type="submit"
                  disabled={isUpdating || !isDirty}
                  className="bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Save changes
                </Button>
              </div>
            </form>
          </div>
        </div>

        <div className="bg-red-50 border border-red-100 p-4 rounded-md">
          <h3 className="text-lg font-medium text-red-800 mb-2">
            Move this project to trash
          </h3>
          <p className="text-sm text-gray-700 mb-4">
            This project can be recovered from trash for up to 60 days before
            permanent deletion.
          </p>
          <Button
            variant="destructive"
            onClick={() => setIsDeleteDialogOpen(true)}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Move to trash
          </Button>
        </div>
      </div>

      {/* Delete dialog */}
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent className="max-w-md bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-semibold">
              Move to trash?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex items-start">
                <div className="shrink-0 mr-4 text-red-600">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
                    <path d="M12 9v4"></path>
                    <path d="M12 17h.01"></path>
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="mb-4 text-gray-700">
                    The project along with its work items, Mira components,
                    attachments, and versions will be available in the trash for
                    60 days after which it will be permanently deleted.
                  </p>
                  <p className="mb-4 text-gray-700">
                    Only Mira admins can restore the project from the trash.
                  </p>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <button
            className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
            onClick={() => setIsDeleteDialogOpen(false)}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M6 6L18 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <AlertDialogFooter>
            <div className="flex justify-end gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => setIsDeleteDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700 text-white"
                onClick={handleDeleteProject}
                disabled={isDeleting}
              >
                {isDeleting ? "Moving..." : "Move"}
              </Button>
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Change Icon Modal */}
      <Dialog open={iconModalOpen} onOpenChange={setIconModalOpen}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Choose an icon</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center">
            <div
              className={`w-48 h-48 rounded-full border-2 border-dashed ${
                isDragging ? "border-blue-500 bg-blue-50" : "border-gray-300"
              } flex items-center justify-center overflow-hidden mb-4`}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "copy";
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) onSelectFile(file);
              }}
            >
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-gray-500 text-center px-6">
                  Drag and drop your images here
                </div>
              )}
            </div>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              id="project-icon-input"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onSelectFile(file);
              }}
            />
            <Button
              variant="outline"
              onClick={() =>
                document.getElementById("project-icon-input")?.click()
              }
              type="button"
            >
              Upload a photo
            </Button>

            {/* Preset solid color icons */}
            <div className="mt-4 w-full">
              <div className="flex items-center gap-3 justify-center">
                {presetColors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="w-10 h-10 rounded-full border"
                    style={{ backgroundColor: c, borderColor: "#e5e7eb" }}
                    onClick={() => setPreviewUrl(generateSolidIcon(c))}
                    aria-label={`Choose ${c}`}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 w-full">
              <Button variant="outline" onClick={() => setIconModalOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={confirmIconSelection}
                className="bg-blue-600 text-white hover:bg-blue-700"
              >
                Select
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
