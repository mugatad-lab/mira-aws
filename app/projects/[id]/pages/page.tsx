'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { use } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import RichTextEditor from '@/components/ui/rich-text-editor';
import { useAppState } from '@/hooks/use-app-state';
import { Page, PageStatus } from '@/hooks/types';
import {
  FileText,
  Users,
  BookOpen,
  Lightbulb,
  Target,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Edit,
  ExternalLink,
  Plus,
} from 'lucide-react';
// import { formatDistanceToNow } from 'date-fns';

interface PagesPageProps {
  params: { id: string };
}

export default function PagesPage({ params }: PagesPageProps) {
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;

  const { state, dispatch } = useAppState();
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [editingPage, setEditingPage] = useState<Page | null>(null);
  const [isProjectPagesCollapsed, setIsProjectPagesCollapsed] = useState(false);
  const [viewingPage, setViewingPage] = useState<Page | null>(null);
  const [isViewMode, setIsViewMode] = useState(false);
  const [parentPage, setParentPage] = useState<Page | null>(null);
  const [collapsedPages, setCollapsedPages] = useState<Set<string>>(new Set());
  const [optimisticPages, setOptimisticPages] = useState<Page[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [pageToDelete, setPageToDelete] = useState<string | null>(null);

  // Get current project
  const project = state.jiraState.projects.find((p) => p.id === projectId);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      setIsEditorOpen(false);
      setSelectedTemplate(null);
      setEditingPage(null);
      setParentPage(null);
      setIsViewMode(false);
      setOptimisticPages([]);
      setIsLoading(false);
      setShowDeleteDialog(false);
      setPageToDelete(null);
    };
  }, []);

  // Get pages for current project (including optimistic updates)
  const projectPages = useMemo(() => {
    const allPages = [...state.jiraState.pages, ...optimisticPages].filter(
      (page) => page.projectId === projectId
    );

    // Organize pages hierarchically
    const organizePages = (pages: Page[]): Page[] => {
      const rootPages = pages.filter((page) => !page.parent);
      const childPages = pages.filter((page) => page.parent);

      const addChildren = (page: Page): Page => {
        const children = childPages.filter(
          (child) => child.parent?.id === page.id
        );
        return {
          ...page,
          children: children
            .map(addChildren)
            .sort(
              (a, b) =>
                new Date(b.updatedAt).getTime() -
                new Date(a.updatedAt).getTime()
            ),
        };
      };

      return rootPages
        .map(addChildren)
        .sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
    };

    return organizePages(allPages);
  }, [state.jiraState.pages, optimisticPages, projectId]);

  const templates = [
    {
      id: 'blank',
      title: 'Blank page',
      description: 'Start a page from scratch.',
      icon: FileText,
      color: 'bg-blue-500',
    },
    // {
    //   id: 'meeting-notes',
    //   title: 'Meeting notes',
    //   description: 'Document meeting discussions and action items.',
    //   icon: Users,
    //   color: 'bg-green-500',
    // },
    // {
    //   id: 'project-home',
    //   title: 'Project home',
    //   description: 'Create a project overview and status page.',
    //   icon: BookOpen,
    //   color: 'bg-purple-500',
    // },
    // {
    //   id: 'retrospective',
    //   title: 'Retrospective',
    //   description: 'Record important project decisions and outcomes.',
    //   icon: Lightbulb,
    //   color: 'bg-orange-500',
    // },
    // {
    //   id: 'requirements',
    //   title: 'Product requirements',
    //   description:
    //     'Define, track and scope requirements for your product or feature.',
    //   icon: Target,
    //   color: 'bg-red-500',
    // },
    // {
    //   id: 'documentation',
    //   title: 'Documentation',
    //   description: 'Create technical documentation and guides.',
    //   icon: CheckSquare,
    //   color: 'bg-indigo-500',
    // },
  ];

  const handleCreatePage = (templateId: string) => {
    setSelectedTemplate(templateId);
    setEditingPage(null); // Ensure we're creating a new page, not editing existing
    setIsViewMode(false);
    setParentPage(null); // Clear any parent page
    setIsEditorOpen(true);
  };

  // Calculate the depth of a page in the hierarchy
  const calculatePageDepth = (page: Page): number => {
    let depth = 0;
    let currentPage = page;
    
    while (currentPage.parent) {
      depth++;
      // Find the parent page in the current pages list
      const parentPage = [...state.jiraState.pages, ...optimisticPages].find(
        (p) => p.id === currentPage.parent?.id
      );
      if (!parentPage) break;
      currentPage = parentPage;
    }
    
    return depth;
  };

  const handleCreateChildPage = (parent: Page) => {
    const parentDepth = calculatePageDepth(parent);
    
    // Limit nesting to 2 levels (0: root, 1: level 1, 2: level 2)
    // So we only allow creating children if parent is at depth 0 or 1
    if (parentDepth >= 1) {
      alert('Pages can only be nested up to 2 levels deep.');
      return;
    }
    
    setSelectedTemplate('blank');
    setEditingPage(null);
    setIsViewMode(false);
    setParentPage(parent);
    setIsEditorOpen(true);
  };

  const togglePageCollapse = (pageId: string) => {
    setCollapsedPages((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(pageId)) {
        newSet.delete(pageId);
      } else {
        newSet.add(pageId);
      }
      return newSet;
    });
  };

  const handleEditPage = (page: Page) => {
    setEditingPage(page);
    setSelectedTemplate(page.template || 'blank');
    setIsViewMode(false);
    setIsEditorOpen(true);
  };

  const handleViewPage = (page: Page) => {
    setEditingPage(page);
    setIsViewMode(true);
    setIsEditorOpen(true);
  };

  const handleDeletePage = (pageId: string) => {
    setPageToDelete(pageId);
    setShowDeleteDialog(true);
  };

  const confirmDeletePage = () => {
    if (pageToDelete) {
      dispatch({
        type: 'DELETE_PAGE',
        payload: pageToDelete,
      });
      // Close the editor modal and reset all editing states
      setViewingPage(null);
      setIsEditorOpen(false);
      setEditingPage(null);
      setSelectedTemplate(null);
      setParentPage(null);
      setIsViewMode(false);
    }
    setShowDeleteDialog(false);
    setPageToDelete(null);
  };

  const cancelDeletePage = () => {
    setShowDeleteDialog(false);
    setPageToDelete(null);
  };

  const handleSavePage = useCallback(
    async (
      content: string,
      title: string,
      action: 'draft' | 'publish' = 'draft',
      hasChanges: boolean = true
    ) => {
      if (!project) {
        console.error('No project found');
        return;
      }

      const currentUser = state.jiraState.users[0]; // Get current user
      if (!currentUser) {
        console.error('No current user found');
        return;
      }

      const template = templates.find((t) => t.id === selectedTemplate);
      const status =
        action === 'publish' ? PageStatus.Published : PageStatus.Draft;

      setIsLoading(true);

      try {
        if (editingPage) {
          // Update existing page if there are changes OR if action is publish (status change)
          if (hasChanges || action === 'publish') {
            const updatePayload = {
              ...editingPage,
              title: title || editingPage.title,
              content,
              status,
              lastEditedBy: currentUser,
            };

            dispatch({
              type: 'UPDATE_PAGE',
              payload: updatePayload,
            });

            // Update editing page reference for view mode
            if (action === 'publish') {
              setEditingPage({
                ...editingPage,
                ...updatePayload,
                lastEditedAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              });
            }
          }
        } else {
          // Create optimistic page for immediate UI feedback
          const now = new Date().toISOString();
          const optimisticId = `PAGE-${Date.now()}-${Math.random()
            .toString(36)
            .substr(2, 9)}`;

          const optimisticPage: Page = {
            id: optimisticId,
            title: title || 'Untitled Page',
            content,
            status,
            author: currentUser,
            projectId: project.id,
            parent: parentPage || undefined,
            template: template?.id,
            lastEditedBy: currentUser,
            lastEditedAt: now,
            isStarred: false,
            viewCount: 0,
            mentions: [],
            tags: template?.id ? [template.id] : [],
            createdAt: now,
            updatedAt: now,
          };

          // Add optimistic page immediately for better UX
          setOptimisticPages((prev) => [...prev, optimisticPage]);

          // Dispatch actual creation
          const newPageData = {
            title: title || 'Untitled Page',
            content,
            status,
            author: currentUser,
            project,
            template: template?.id,
            parent: parentPage || undefined,
          };

          dispatch({
            type: 'CREATE_PAGE',
            payload: newPageData,
          });

          // Remove optimistic page after a delay (assuming reducer has processed)
          setTimeout(() => {
            setOptimisticPages((prev) =>
              prev.filter((p) => p.id !== optimisticPage.id)
            );
          }, 100);

          // Set editing page for view mode
          if (action === 'publish') {
            setEditingPage({
              ...optimisticPage,
              status: PageStatus.Published,
            });
          }
        }

        setSelectedTemplate(null);

        // If published, show in view mode
        if (action === 'publish') {
          setIsViewMode(true);
          // Keep the editor open to show the published page in view mode
        } else {
          // Close editor for draft saves
          setIsEditorOpen(false);
          setEditingPage(null);
          setParentPage(null);
        }
      } catch (error) {
        console.error('Error saving page:', error);
        // Remove optimistic update on error
        setOptimisticPages((prev) =>
          prev.filter((p) => p.projectId === projectId)
        );
      } finally {
        setIsLoading(false);
      }
    },
    [
      project,
      state.jiraState.users,
      selectedTemplate,
      templates,
      editingPage,
      parentPage,
      dispatch,
      projectId,
      state.jiraState.pages,
      optimisticPages,
    ]
  );

  // Simple formatDistanceToNow implementation
  const formatDistanceToNow = (
    date: Date,
    options?: { addSuffix?: boolean }
  ) => {
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    let result = '';
    if (diffInMinutes < 1) {
      result = 'less than a minute';
    } else if (diffInMinutes < 60) {
      result = `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'}`;
    } else if (diffInHours < 24) {
      result = `${diffInHours} hour${diffInHours === 1 ? '' : 's'}`;
    } else if (diffInDays < 30) {
      result = `${diffInDays} day${diffInDays === 1 ? '' : 's'}`;
    } else {
      result = date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }

    return options?.addSuffix ? `${result} ago` : result;
  };

  const formatDate = (dateString: string) => {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  };

  // Recursive component to render page items with hierarchy
  const PageItem = ({ page, depth = 0 }: { page: Page; depth?: number }) => {
    const hasChildren = page.children && page.children.length > 0;
    const isCollapsed = collapsedPages.has(page.id);
    const pageDepth = calculatePageDepth(page);
    const canAddChild = pageDepth < 1; // Only allow children if at depth 0 (root level)

    return (
      <>
        <div
          key={page.id}
          className="grid grid-cols-12 items-center py-2 px-2 hover:bg-gray-50 rounded group gap-2"
        >
          {/* Left: Collapse icon, File icon, Title and badges with indentation */}
          <div
            className="col-span-7 flex items-center space-x-2 min-w-0"
            style={{ paddingLeft: `${depth * 20}px` }}
          >
            {hasChildren ? (
              <div
                className="cursor-pointer"
                onClick={() => togglePageCollapse(page.id)}
              >
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4 text-gray-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                )}
              </div>
            ) : (
              <div className="w-4" /> // Spacer for alignment
            )}
            <FileText className="w-4 h-4 text-blue-600" />
            <span
              className="text-sm text-blue-600 hover:text-blue-800 truncate cursor-pointer"
              onClick={() =>
                page.status === PageStatus.Draft
                  ? handleEditPage(page)
                  : handleViewPage(page)
              }
            >
              {page.title}
            </span>
            <ExternalLink
              className="w-3 h-3 text-gray-400 hover:text-gray-600 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={() =>
                page.status === PageStatus.Draft
                  ? handleEditPage(page)
                  : handleViewPage(page)
              }
            />
            {page.status === PageStatus.Draft && (
              <Badge
                variant="outline"
                className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200"
              >
                DRAFT
              </Badge>
            )}
          </div>

          {/* Center: Avatar - perfectly centered */}
          <div className="col-span-2 flex items-center justify-center">
            <Tooltip>
              <TooltipTrigger asChild>
                <Avatar className="w-5 h-5 cursor-pointer">
                  <AvatarFallback className="text-xs bg-red-500 text-white flex items-center justify-center">
                    {page.author.initials}
                  </AvatarFallback>
                </Avatar>
              </TooltipTrigger>
              <TooltipContent>
                <p>{page.author.name}</p>
              </TooltipContent>
            </Tooltip>
          </div>

          {/* Right: Update time / Edit icon on hover */}
          <div className="col-span-3 text-xs text-gray-500 text-right relative">
            <span className="group-hover:opacity-0 transition-opacity">
              Updated {formatDate(page.lastEditedAt || page.createdAt)}
            </span>
            <div className="absolute inset-0 flex items-center justify-end space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Edit
                className="w-4 h-4 text-gray-600 hover:text-blue-600 cursor-pointer"
                onClick={() => handleEditPage(page)}
              />
              {page.status === PageStatus.Published && canAddChild && (
                <Plus
                  className="w-4 h-4 text-gray-600 hover:text-green-600 cursor-pointer"
                  onClick={() => handleCreateChildPage(page)}
                />
              )}
            </div>
          </div>
        </div>

        {/* Render children if not collapsed */}
        {hasChildren &&
          !isCollapsed &&
          page.children!.map((child) => (
            <PageItem key={child.id} page={child} depth={depth + 1} />
          ))}
      </>
    );
  };

  return (
    <TooltipProvider>
      <div className="flex flex-1 overflow-hidden bg-white">
        {/* Main Content Area - Simplified List */}
        <div className="flex-1 flex flex-col">
          {/* Simple Pages List */}
          <div className="flex-1 overflow-y-auto">
            {/* Tree Structure */}
            <div className="p-4">
              {/* Project Home */}
              <div className="mb-2">
                <div className="flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded group">
                  <div
                    className="flex items-center space-x-2 text-sm text-blue-600 hover:text-blue-800 cursor-pointer flex-1"
                    onClick={() =>
                      setIsProjectPagesCollapsed(!isProjectPagesCollapsed)
                    }
                  >
                    {isProjectPagesCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-gray-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    )}
                    <FileText className="w-4 h-4" />
                    <span className="font-medium">{project?.name} Home</span>
                    <span className="text-xs text-gray-500">📄</span>
                  </div>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <Plus
                      className="w-4 h-4 text-gray-600 hover:text-green-600 cursor-pointer"
                      onClick={() => handleCreatePage('blank')}
                    />
                  </div>
                </div>
              </div>

              {/* Pages List - Collapsible */}
              {!isProjectPagesCollapsed && (
                <div className="space-y-1">
                  {projectPages.map((page) => (
                    <PageItem key={page.id} page={page} depth={1} />
                  ))}
                </div>
              )}

              {/* Empty State */}
              {!isProjectPagesCollapsed && projectPages.length === 0 && (
                <div className="text-center py-8 ml-6">
                  <FileText className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">No pages created yet</p>
                  <p className="text-gray-400 text-xs mt-1">
                    Create your first page using the templates on the right
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side - Template Sidebar */}
        <div className="w-80 bg-white border-l border-gray-200 p-6 overflow-y-auto">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              Create a page
            </h2>
            <p className="text-sm text-gray-600">POPULAR TEMPLATES</p>
          </div>

          <div className="space-y-3">
            {templates.map((template) => {
              const IconComponent = template.icon;
              return (
                <Card
                  key={template.id}
                  className="p-3 hover:shadow-md transition-shadow cursor-pointer border border-gray-200"
                  onClick={() => handleCreatePage(template.id)}
                >
                  <div className="flex items-start space-x-3">
                    <div
                      className={`w-8 h-8 rounded ${template.color} flex items-center justify-center flex-shrink-0`}
                    >
                      <IconComponent className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 text-sm mb-1">
                        {template.title}
                      </h3>
                      <p className="text-xs text-gray-600 leading-relaxed">
                        {template.description}
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Rich Text Editor Modal */}
        <RichTextEditor
          isOpen={isEditorOpen}
          onClose={() => {
            setIsEditorOpen(false);
            setSelectedTemplate(null);
            setEditingPage(null);
            setParentPage(null);
            setIsViewMode(false);
          }}
          title={editingPage ? editingPage.title : 'Give this page a title'}
          initialContent={editingPage ? editingPage.content : ''}
          onSave={handleSavePage}
          projectId={projectId}
          isViewMode={isViewMode}
          onEdit={() => {
            setIsViewMode(false);
          }}
          onDelete={() => {
            if (editingPage) {
              handleDeletePage(editingPage.id);
            }
          }}
          author={
            editingPage
              ? {
                  name: editingPage.author.name,
                  initials: editingPage.author.initials,
                }
              : undefined
          }
          key={
            editingPage
              ? `${editingPage.id}-${isViewMode}`
              : `new-page-${parentPage?.id || 'root'}-${Date.now()}`
          } // Force re-render when switching between edit/create/view
        />

         {/* Delete Confirmation Dialog */}
        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
            <AlertDialogOverlay className="fixed inset-0 z-50 bg-gray-900/20 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
            <AlertDialogContent className="fixed left-[50%] top-[50%] z-50 translate-x-[-50%] translate-y-[-50%] max-w-md bg-white rounded-lg shadow-2xl border-0 p-0 overflow-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%]">
            <div className="p-6 pb-4">
              <AlertDialogHeader className="space-y-3">
                <AlertDialogTitle className="text-xl font-medium text-gray-900 text-left">
                    {`Delete ${editingPage?.title.length! > 20 ? editingPage?.title.substring(0, 20) + '...' : editingPage?.title || 'this page'}?`}  
                </AlertDialogTitle>
                <AlertDialogDescription className="text-sm text-gray-600 leading-relaxed text-left">
                  Are you sure you want to delete this page? This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
            </div>
            <AlertDialogFooter className="flex justify-end space-x-2 p-4 pt-0 bg-gray-50 border-t border-gray-100">
              <AlertDialogCancel 
                onClick={cancelDeletePage}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDeletePage}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  );
}
