'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { TextAlign } from '@tiptap/extension-text-align';
import { Link } from '@tiptap/extension-link';
import { Image } from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { Mark } from '@tiptap/core';
import { useAppState } from '@/hooks/use-app-state';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  Image as ImageIcon,
  Table as TableIcon,
  Quote,
  Code,
  Minus,
  Undo2,
  Redo2,
  AtSign,
  Edit,
  Trash2,
  Eye,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

// Custom Underline extension
const UnderlineExtension = Mark.create({
  name: 'underline',

  parseHTML() {
    return [
      {
        tag: 'u',
      },
      {
        style: 'text-decoration',
        consuming: false,
        getAttrs: (style) => (style.includes('underline') ? {} : false),
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['u', HTMLAttributes, 0];
  },

  addCommands() {
    return {
      setUnderline:
        () =>
        ({ commands }) => {
          return commands.setMark(this.name);
        },
      toggleUnderline:
        () =>
        ({ commands }) => {
          return commands.toggleMark(this.name);
        },
      unsetUnderline:
        () =>
        ({ commands }) => {
          return commands.unsetMark(this.name);
        },
    };
  },
});

// Simple mention mark extension (without complex suggestion system)
const MentionMark = Mark.create({
  name: 'mention',

  addAttributes() {
    return {
      'data-mention': {
        default: null,
        parseHTML: (element: HTMLElement) =>
          element.getAttribute('data-mention'),
        renderHTML: (attributes: any) => {
          if (!attributes['data-mention']) {
            return {};
          }
          return {
            'data-mention': attributes['data-mention'],
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-mention]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      {
        ...HTMLAttributes,
        class: 'mention bg-blue-100 text-blue-800 px-1 rounded font-medium',
      },
      0,
    ];
  },
});

interface RichTextEditorProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  initialContent?: string;
  onSave?: (
    content: string,
    title: string,
    action: 'draft' | 'publish',
    hasChanges?: boolean
  ) => void;
  projectId?: string;
  isViewMode?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  author?: {
    name: string;
    initials: string;
  };
  linkedTicketId?: string; // When creating page from ticket context
  onSaveWithTicketLink?: (pageId: string, ticketId: string) => void;
}

export default function RichTextEditor({
  isOpen,
  onClose,
  title = 'Give this page a title',
  initialContent = '',
  onSave,
  projectId,
  isViewMode = false,
  onEdit,
  onDelete,
  author,
  linkedTicketId,
  onSaveWithTicketLink,
}: RichTextEditorProps) {
  // All hooks must be called at the top level, in the same order every time
  const [pageTitle, setPageTitle] = useState(title);
  const [showMentionDropdown, setShowMentionDropdown] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionPosition, setMentionPosition] = useState({ x: 0, y: 0 });
  const [hasContentChanged, setHasContentChanged] = useState(false);
  const [originalContent, setOriginalContent] = useState(initialContent);
  const [originalTitle, setOriginalTitle] = useState(title);

  // Update title when prop changes (for editing existing pages)
  React.useEffect(() => {
    setPageTitle(title);
    setOriginalTitle(title);
  }, [title]);

  // Update original content when prop changes
  React.useEffect(() => {
    setOriginalContent(initialContent);
    setHasContentChanged(false);
  }, [initialContent]);

  const { state } = useAppState();

  const editor = useEditor({
    extensions: [
      StarterKit,
      UnderlineExtension,
      TextStyle,
      Color,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Link.configure({
        openOnClick: false,
      }),
      Image,
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      MentionMark,
    ],
    content:
      initialContent ||
      '<p>Start writing your page content here. You can add tables, images, mentions, and more. Type / to see available options.</p>',
    editorProps: {
      attributes: {
        class: `prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-96 p-4 ${
          isViewMode ? 'pointer-events-none' : ''
        }`,
      },
    },
    editable: !isViewMode,
    immediatelyRender: false,
  });

  // Update editor content when initialContent changes
  React.useEffect(() => {
    if (editor && initialContent) {
      editor.commands.setContent(initialContent);
    }
  }, [editor, initialContent]);

  // Track content changes
  React.useEffect(() => {
    if (editor) {
      const handleUpdate = () => {
        const currentContent = editor.getHTML();
        const titleChanged = pageTitle !== originalTitle;
        const contentChanged = currentContent !== originalContent;
        setHasContentChanged(titleChanged || contentChanged);
      };

      editor.on('update', handleUpdate);
      return () => {
        editor.off('update', handleUpdate);
      };
    }
  }, [editor, originalContent, originalTitle, pageTitle]);

  // Get current project users and teams
  const currentProject =
    state.jiraState.projects.find((p) => p.id === projectId) ||
    state.jiraState.projects[0];
  const projectUsers =
    currentProject?.members || state.jiraState.users.slice(0, 5);
  const projectTeams = state.jiraState.teams.slice(0, 3);

  // Filter mentions based on query
  const filteredMentions = [
    ...projectUsers
      .filter((user) =>
        user.name.toLowerCase().includes(mentionQuery.toLowerCase())
      )
      .map((user) => ({ ...user, type: 'user' as const })),
    ...projectTeams
      .filter((team) =>
        team.name.toLowerCase().includes(mentionQuery.toLowerCase())
      )
      .map((team) => ({
        ...team,
        type: 'team' as const,
        initials: team.name.substring(0, 2).toUpperCase(),
      })),
  ].slice(0, 8);

  // Close mention dropdown on escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showMentionDropdown) {
        setShowMentionDropdown(false);
        setMentionQuery('');
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showMentionDropdown]);

  // Close mention dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        showMentionDropdown &&
        !(e.target as Element).closest('.mention-dropdown')
      ) {
        setShowMentionDropdown(false);
        setMentionQuery('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMentionDropdown]);

  const handleSave = (action: 'draft' | 'publish' = 'draft') => {
    if (onSave && editor) {
      onSave(editor.getHTML(), pageTitle, action, hasContentChanged);
      
      // If we have a linked ticket and this is a new page (no initial content), 
      // we need to handle the ticket linking after the page is created
      if (linkedTicketId && !initialContent && onSaveWithTicketLink) {
        // The page ID will be generated in the parent component's save handler
        // We'll trigger the linking there
      }
    }
    // Only close for draft saves, not for publish
    if (action === 'draft') {
      onClose();
    }
  };

  const handlePublish = () => {
    handleSave('publish');
  };

  const handleClose = () => {
    // Auto-save as draft when closing if there are any changes
    const currentContent = editor?.getHTML() || '';
    const hasTitle = pageTitle && pageTitle.trim().length > 0;
    const hasContent =
      currentContent &&
      currentContent !== '<p></p>' &&
      currentContent !==
        '<p>Start writing your page content here. You can add tables, images, mentions, and more. Type / to see available options.</p>';
    const titleChanged = pageTitle !== originalTitle;
    const contentChanged = currentContent !== originalContent;

    // Save as draft if there's a title and (content or any changes made)
    if (
      hasTitle &&
      (hasContent || titleChanged || contentChanged || hasContentChanged)
    ) {
      handleSave('draft');
    } else {
      onClose();
    }
  };

  const addMention = (item?: { name: string; type: 'user' | 'team' }) => {
    if (item && editor) {
      // Add mention from dropdown selection
      editor
        .chain()
        .focus()
        .insertContent(
          `<span data-mention="@${item.name}" class="mention bg-blue-100 text-blue-800 px-1 rounded font-medium">@${item.name}</span> `
        )
        .run();
      setShowMentionDropdown(false);
      setMentionQuery('');
    } else {
      // Show mention dropdown
      setShowMentionDropdown(true);
      setMentionQuery('');
    }
  };

  const handleMentionSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMentionQuery(e.target.value);
  };

  // Early return after all hooks have been called
  if (!editor) {
    return null;
  }

  const addLink = () => {
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('Enter URL:', previousUrl);

    // cancelled
    if (url === null) {
      return;
    }

    // empty
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    // update link
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const addImage = () => {
    const url = window.prompt('Enter image URL:');
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  };

  const insertTable = () => {
    editor
      .chain()
      .focus()
      .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
      .run();
  };

  const toggleUnderline = () => {
    editor.chain().focus().toggleUnderline().run();
  };

  const toggleBlockquote = () => {
    editor.chain().focus().toggleBlockquote().run();
  };

  const toggleCodeBlock = () => {
    editor.chain().focus().toggleCodeBlock().run();
  };

  const insertHorizontalRule = () => {
    editor.chain().focus().setHorizontalRule().run();
  };

  const undo = () => {
    editor.chain().focus().undo().run();
  };

  const redo = () => {
    editor.chain().focus().redo().run();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-6xl h-[90vh] w-full p-0 flex flex-col">
        <DialogHeader className="sr-only">
          <DialogTitle>Rich Text Editor</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col flex-1 bg-white overflow-hidden">
          {/* Toolbar */}
          <div className="border-b border-gray-200 bg-white px-4 py-2">
            <div className="flex items-center justify-between">
              {/* Left side - Formatting tools or empty space in view mode */}
              {!isViewMode ? (
                <div className="flex items-center space-x-1">
                  {/* Text Style */}
                  <select
                    className="border border-gray-300 rounded px-2 py-1 text-sm bg-white"
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === 'paragraph') {
                        editor.chain().focus().setParagraph().run();
                      } else if (value.startsWith('heading')) {
                        const level = parseInt(value.replace('heading', '')) as
                          | 1
                          | 2
                          | 3;
                        editor.chain().focus().toggleHeading({ level }).run();
                      }
                    }}
                  >
                    <option value="paragraph">Normal text</option>
                    <option value="heading1">Heading 1</option>
                    <option value="heading2">Heading 2</option>
                    <option value="heading3">Heading 3</option>
                  </select>

                  <div className="w-px h-6 bg-gray-300 mx-1"></div>

                  {/* Basic formatting */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`p-1 hover:bg-gray-100 ${
                      editor.isActive('bold') ? 'bg-gray-200' : ''
                    }`}
                    onClick={() => editor.chain().focus().toggleBold().run()}
                  >
                    <Bold className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`p-1 hover:bg-gray-100 ${
                      editor.isActive('italic') ? 'bg-gray-200' : ''
                    }`}
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                  >
                    <Italic className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`p-1 hover:bg-gray-100 ${
                      editor.isActive('underline') ? 'bg-gray-200' : ''
                    }`}
                    onClick={toggleUnderline}
                  >
                    <Underline className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`p-1 hover:bg-gray-100 ${
                      editor.isActive('strike') ? 'bg-gray-200' : ''
                    }`}
                    onClick={() => editor.chain().focus().toggleStrike().run()}
                  >
                    <Strikethrough className="w-4 h-4" />
                  </Button>

                  <div className="w-px h-6 bg-gray-300 mx-1"></div>

                  {/* Text alignment */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`p-1 hover:bg-gray-100 ${
                      editor.isActive({ textAlign: 'left' })
                        ? 'bg-gray-200'
                        : ''
                    }`}
                    onClick={() =>
                      editor.chain().focus().setTextAlign('left').run()
                    }
                  >
                    <AlignLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`p-1 hover:bg-gray-100 ${
                      editor.isActive({ textAlign: 'center' })
                        ? 'bg-gray-200'
                        : ''
                    }`}
                    onClick={() =>
                      editor.chain().focus().setTextAlign('center').run()
                    }
                  >
                    <AlignCenter className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`p-1 hover:bg-gray-100 ${
                      editor.isActive({ textAlign: 'right' })
                        ? 'bg-gray-200'
                        : ''
                    }`}
                    onClick={() =>
                      editor.chain().focus().setTextAlign('right').run()
                    }
                  >
                    <AlignRight className="w-4 h-4" />
                  </Button>

                  <div className="w-px h-6 bg-gray-300 mx-1"></div>

                  {/* Lists */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`p-1 hover:bg-gray-100 ${
                      editor.isActive('bulletList') ? 'bg-gray-200' : ''
                    }`}
                    onClick={() =>
                      editor.chain().focus().toggleBulletList().run()
                    }
                  >
                    <List className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`p-1 hover:bg-gray-100 ${
                      editor.isActive('orderedList') ? 'bg-gray-200' : ''
                    }`}
                    onClick={() =>
                      editor.chain().focus().toggleOrderedList().run()
                    }
                  >
                    <ListOrdered className="w-4 h-4" />
                  </Button>

                  <div className="w-px h-6 bg-gray-300 mx-1"></div>

                  {/* Media and links */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="p-1 hover:bg-gray-100"
                    onClick={addLink}
                  >
                    <LinkIcon className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="p-1 hover:bg-gray-100"
                    onClick={addImage}
                  >
                    <ImageIcon className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="p-1 hover:bg-gray-100"
                    onClick={insertTable}
                  >
                    <TableIcon className="w-4 h-4" />
                  </Button>
                  <div className="relative">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="p-1 hover:bg-gray-100"
                      onClick={() => addMention()}
                      title="Add mention"
                    >
                      <AtSign className="w-4 h-4" />
                    </Button>

                    {/* Mention Dropdown */}
                    {showMentionDropdown && (
                      <div className="mention-dropdown absolute top-full left-0 mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                        <div className="p-2 border-b border-gray-100">
                          <input
                            type="text"
                            placeholder="Search people and teams..."
                            value={mentionQuery}
                            onChange={handleMentionSearch}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            autoFocus
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          {filteredMentions.length > 0 ? (
                            filteredMentions.map((item) => (
                              <button
                                key={`${item.type}-${item.id}`}
                                className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center space-x-2"
                                onClick={() => addMention(item)}
                              >
                                <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center text-xs font-medium">
                                  {item.initials}
                                </div>
                                <div>
                                  <div className="text-sm font-medium">
                                    {item.name}
                                  </div>
                                  <div className="text-xs text-gray-500 capitalize">
                                    {item.type}
                                  </div>
                                </div>
                              </button>
                            ))
                          ) : (
                            <div className="px-3 py-2 text-sm text-gray-500">
                              No results found
                            </div>
                          )}
                        </div>
                        <div className="p-2 border-t border-gray-100">
                          <button
                            className="w-full text-left text-xs text-gray-500 hover:text-gray-700"
                            onClick={() => setShowMentionDropdown(false)}
                          >
                            Press Escape to close
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="w-px h-6 bg-gray-300 mx-1"></div>

                  {/* Additional formatting */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`p-1 hover:bg-gray-100 ${
                      editor.isActive('blockquote') ? 'bg-gray-200' : ''
                    }`}
                    onClick={toggleBlockquote}
                  >
                    <Quote className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`p-1 hover:bg-gray-100 ${
                      editor.isActive('codeBlock') ? 'bg-gray-200' : ''
                    }`}
                    onClick={toggleCodeBlock}
                  >
                    <Code className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="p-1 hover:bg-gray-100"
                    onClick={insertHorizontalRule}
                  >
                    <Minus className="w-4 h-4" />
                  </Button>

                  <div className="w-px h-6 bg-gray-300 mx-1"></div>

                  {/* Undo/Redo */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="p-1 hover:bg-gray-100"
                    onClick={undo}
                    disabled={!editor.can().undo()}
                  >
                    <Undo2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="p-1 hover:bg-gray-100"
                    onClick={redo}
                    disabled={!editor.can().redo()}
                  >
                    <Redo2 className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div></div>
              )}

              {/* Right side - Actions */}
              <div className="flex items-center space-x-2">
                {isViewMode ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onEdit}
                      className="flex items-center space-x-1"
                    >
                      <Edit className="w-4 h-4" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onDelete}
                      className="flex items-center space-x-1 text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={onClose}
                      className="text-gray-600 hover:text-gray-800"
                    >
                      Close
                    </Button>
                  </>
                                 ) : (
                   <>
                     <Button
                       className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1 text-sm"
                       onClick={handlePublish}
                     >
                       Publish
                     </Button>
                     <Button
                       variant="ghost"
                       size="sm"
                       onClick={handleClose}
                       className="text-gray-600 hover:text-gray-800"
                     >
                       Close
                     </Button>
                   </>
                 )}
              </div>
            </div>
          </div>

          {/* Main Editor Content */}
          <div className="flex-1 overflow-y-auto bg-white min-h-0">
            <div className="max-w-4xl mx-auto p-8">
              {/* Page Title */}
              {isViewMode ? (
                <>
                  <div className="text-center mb-6">
                    <h1 className="text-4xl font-normal text-gray-800 mb-4">
                      {pageTitle}
                    </h1>
                    {/* Author Info in View Mode */}
                    {author && (
                      <div className="flex items-center justify-center space-x-3 mb-4">
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="text-sm bg-red-500 text-white">
                            {author.initials}
                          </AvatarFallback>
                        </Avatar>
                                                 <div className="flex items-center space-x-2 text-sm text-gray-600">
                           <span className="font-medium">By {author.name}</span>
                           <span>•</span>
                           <div className="flex items-center space-x-1 cursor-pointer hover:text-blue-600">
                             <Eye className="w-4 h-4" />
                             <span>See views</span>
                           </div>
                         </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <input
                  type="text"
                  value={pageTitle}
                  onChange={(e) => {
                    setPageTitle(e.target.value);
                    // Check if title changed
                    const titleChanged = e.target.value !== originalTitle;
                    const currentContent = editor?.getHTML() || '';
                    const contentChanged = currentContent !== originalContent;
                    setHasContentChanged(titleChanged || contentChanged);
                  }}
                  className="w-full text-4xl font-normal text-gray-800 border-none outline-none mb-6 placeholder-gray-400"
                  placeholder="Give this page a title"
                />
              )}

              {/* Content Area */}
              <div className={`${isViewMode ? 'text-center' : ''}`}>
                <EditorContent
                  editor={editor}
                  className={`focus:outline-none prose prose-lg max-w-none ${
                    isViewMode ? 'mx-auto text-center' : ''
                  }`}
                />
                <style jsx global>{`
                  .ProseMirror {
                    outline: none;
                    padding: 1rem;
                    min-height: 20rem;
                    max-height: none;
                  }
                  .ProseMirror h1 {
                    font-size: 2rem;
                    font-weight: bold;
                    margin: 1rem 0 0.5rem 0;
                  }
                  .ProseMirror h2 {
                    font-size: 1.5rem;
                    font-weight: bold;
                    margin: 1rem 0 0.5rem 0;
                  }
                  .ProseMirror h3 {
                    font-size: 1.25rem;
                    font-weight: bold;
                    margin: 1rem 0 0.5rem 0;
                  }
                  .ProseMirror p {
                    margin: 0.5rem 0;
                    line-height: 1.6;
                  }
                  .ProseMirror ul,
                  .ProseMirror ol {
                    padding-left: 1.5rem;
                    margin: 0.5rem 0;
                  }
                  .ProseMirror blockquote {
                    border-left: 4px solid #e5e7eb;
                    padding-left: 1rem;
                    margin: 1rem 0;
                    font-style: italic;
                    color: #6b7280;
                  }
                  .ProseMirror pre {
                    background: #f3f4f6;
                    border-radius: 0.375rem;
                    padding: 1rem;
                    margin: 1rem 0;
                    overflow-x: auto;
                  }
                  .ProseMirror code {
                    background: #f3f4f6;
                    padding: 0.125rem 0.25rem;
                    border-radius: 0.25rem;
                    font-family: 'Courier New', monospace;
                  }
                  .ProseMirror hr {
                    border: none;
                    border-top: 2px solid #e5e7eb;
                    margin: 2rem 0;
                  }
                  .ProseMirror table {
                    border-collapse: collapse;
                    margin: 1rem 0;
                    width: 100%;
                  }
                  .ProseMirror th,
                  .ProseMirror td {
                    border: 1px solid #e5e7eb;
                    padding: 0.5rem;
                    text-align: left;
                  }
                  .ProseMirror th {
                    background: #f9fafb;
                    font-weight: bold;
                  }
                  .ProseMirror a {
                    color: #3b82f6;
                    text-decoration: underline;
                  }
                  .ProseMirror img {
                    max-width: 100%;
                    height: auto;
                    border-radius: 0.375rem;
                    margin: 1rem 0;
                  }
                  .ProseMirror u {
                    text-decoration: underline;
                  }
                `}</style>

                
              </div>
            </div>
          </div>

          {/* Bottom Footer */}
          <div className="border-t border-gray-200 bg-white px-4 py-2">
            
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
