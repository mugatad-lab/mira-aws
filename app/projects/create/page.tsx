"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Plus, Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAppState } from "@/hooks/use-app-state";
import { useCreateProjectMutation } from "@/hooks/apis/projects";

export default function CreateProjectPage() {
  const router = useRouter();
  const { state, dispatch } = useAppState();
  const searchParams = useSearchParams();
  const template = searchParams.get("template") || "blank";
  const templateType = searchParams.get("type") || "made-for-you";

  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [keyError, setKeyError] = useState<string | null>(null);

  // API mutation for creating projects
  const createProjectMutation = useCreateProjectMutation();

  // Validation functions
  const validateProjectName = (projectName: string): string | null => {
    if (!projectName.trim()) return null;

    const existingProject = state.jiraState.projects.find(
      (project) =>
        project.name.toLowerCase() === projectName.trim().toLowerCase()
    );

    return existingProject ? "A project with that name already exists" : null;
  };

  const validateProjectKey = (projectKey: string): string | null => {
    if (!projectKey.trim()) return null;

    const existingProject = state.jiraState.projects.find(
      (project) => project.key.toLowerCase() === projectKey.trim().toLowerCase()
    );

    return existingProject ? "A project with that key already exists" : null;
  };

  // Handle name change with validation
  const handleNameChange = (value: string) => {
    setName(value);
    setNameError(null); // Clear error when user starts typing

    // Validate name after a short delay
    setTimeout(() => {
      const error = validateProjectName(value);
      setNameError(error);
    }, 300);
  };

  // Handle key change with validation
  const handleKeyChange = (value: string) => {
    const upperValue = value.toUpperCase();
    setKey(upperValue);
    setKeyError(null); // Clear error when user starts typing

    // Validate key after a short delay
    setTimeout(() => {
      const error = validateProjectKey(upperValue);
      setKeyError(error);
    }, 300);
  };

  // Generate a key based on the project name
  useEffect(() => {
    if (name) {
      // Create a key from the first letter of each word and convert to uppercase
      const generatedKey = name
        .split(" ")
        .map((word) => word.charAt(0))
        .join("")
        .toUpperCase();
      setKey(generatedKey);

      // Also validate the generated key
      setTimeout(() => {
        const error = validateProjectKey(generatedKey);
        setKeyError(error);
      }, 300);
    }
  }, [name]);

  // Redirect after successful creation
  useEffect(() => {
    // no-op here; we redirect after dispatch in submit
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Run final validation
    const finalNameError = validateProjectName(name);
    const finalKeyError = validateProjectKey(key);

    setNameError(finalNameError);
    setKeyError(finalKeyError);

    // Prevent submission if there are validation errors
    if (finalNameError || finalKeyError) {
      setError("Please fix the errors above before continuing.");
      return;
    }

    try {
      setError(null);

      // Get the lead user ID (first user for now)
      const leadUser = state.jiraState.users[0];
      // Handle both string and number IDs
      const leadId = leadUser
        ? typeof leadUser.id === "number"
          ? leadUser.id
          : parseInt(String(leadUser.id).replace(/\D/g, "")) || 1
        : 1;

      // Call the API to create the project
      const createdProject = await createProjectMutation.mutateAsync({
        name,
        key,
        description: description || undefined,
        leadId,
        memberIds: [leadId], // Add lead as initial member
      });

      // Also dispatch to local state for immediate UI update
      dispatch({
        type: "ADD_PROJECT",
        payload: createdProject,
      });

      // Navigate to the newly created project's page
      router.push(`/projects/${createdProject.id}`);
    } catch (e: any) {
      console.error("Failed to create project:", e);
      setError(
        e?.response?.data?.detail || e?.message || "Failed to create project"
      );
    }
  };

  return (
    <div className="h-screen w-full flex">
      {/* Left content */}
      <div className="w-1/2 bg-primary-50 p-10 flex flex-col">
        <Link
          href="/projects/templates"
          className="flex items-center text-primary-400 mb-10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to templates
        </Link>
        <div className="my-auto">
          <h1 className="text-3xl font-semibold mb-6">
            Create your first project
          </h1>
          <p className="text-lg text-gray-700 mb-4">
            A project is your team's space to organize insights, prioritize
            ideas, and create product roadmaps.
          </p>

          <div className="bg-white rounded-lg p-6 mt-10">
            <h2 className="text-lg font-medium mb-2">Selected template</h2>
            <div className="flex items-center">
              <div className="w-10 h-10 rounded-md bg-primary-100 text-primary-500 flex items-center justify-center mr-3">
                {template === "blank" ? "B" : template.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-medium">
                  {template === "blank"
                    ? "Build from scratch"
                    : template === "scrum"
                    ? "Scrum"
                    : template === "kanban"
                    ? "Kanban"
                    : template
                        .split("-")
                        .map(
                          (word) => word.charAt(0).toUpperCase() + word.slice(1)
                        )
                        .join(" ")}
                </p>
                <p className="text-sm text-gray-500">
                  {templateType
                    .split("-")
                    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(" ")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right form */}
      <div className="w-1/2 p-10 overflow-auto">
        <div className="max-w-md mx-auto">
          <h2 className="text-xl font-semibold mb-6">Project details</h2>

          <form onSubmit={handleSubmit}>
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium">
                  Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="My discovery project"
                  required
                  className={
                    nameError
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                      : ""
                  }
                />
                {nameError && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <span className="w-4 h-4 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-red-600 text-xs font-bold">!</span>
                    </span>
                    {nameError}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="key" className="text-sm font-medium">
                  Project key <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="key"
                  value={key}
                  onChange={(e) => handleKeyChange(e.target.value)}
                  placeholder="MDP"
                  required
                  maxLength={10}
                  className={`uppercase ${
                    keyError
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                      : ""
                  }`}
                />
                {keyError && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <span className="w-4 h-4 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-red-600 text-xs font-bold">!</span>
                    </span>
                    {keyError}
                  </p>
                )}
                <p className="text-xs text-gray-500">
                  Choose a prefix for your project's idea key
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
                />
              </div>

              {error && (
                <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
                  {JSON.stringify(error)}
                </div>
              )}

              <div className="pt-4">
                <Button
                  type="submit"
                  className="w-full bg-blue-600 text-white hover:bg-blue-700 px-6 py-2 h-10 font-medium rounded-md shadow-sm transition-all duration-200 hover:shadow-md flex items-center justify-center gap-1.5"
                  disabled={
                    createProjectMutation.isPending ||
                    !name ||
                    !key ||
                    nameError !== null ||
                    keyError !== null
                  }
                >
                  {createProjectMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating project...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Create project
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
