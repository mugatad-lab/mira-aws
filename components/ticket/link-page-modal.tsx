'use client';

import React, { useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  FileText,
  Search,
  X,
  Link as LinkIcon,
} from 'lucide-react';
import { Page, PageStatus, Ticket } from '@/hooks/types';
import { useAppState } from '@/hooks/use-app-state';
import { formatDistanceToNow } from 'date-fns';

interface LinkPageModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: Ticket;
  onLinkPage: (pageId: string) => void;
}

export default function LinkPageModal({
  isOpen,
  onClose,
  ticket,
  onLinkPage,
}: LinkPageModalProps) {
  const { state } = useAppState();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPages, setSelectedPages] = useState<Set<string>>(new Set());

  // Get all pages from the same project, excluding already linked pages
  const availablePages = useMemo(() => {
    const linkedPageIds = new Set((ticket.linkedPages || []).map(p => p.id));
    
    return state.jiraState.pages
      .filter(page => 
        page.projectId === ticket.projectId && 
        !linkedPageIds.has(page.id) &&
        page.status !== PageStatus.Archived
      )
      .filter(page => {
        if (!searchQuery.trim()) return true;
        const query = searchQuery.toLowerCase();
        return (
          page.title.toLowerCase().includes(query) ||
          page.author.name.toLowerCase().includes(query) ||
          (page.content && page.content.toLowerCase().includes(query))
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [state.jiraState.pages, ticket.projectId, ticket.linkedPages, searchQuery]);

  const getStatusColor = (status: PageStatus) => {
    switch (status) {
      case PageStatus.Published:
        return 'bg-green-100 text-green-800';
      case PageStatus.Draft:
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: PageStatus) => {
    switch (status) {
      case PageStatus.Published:
        return 'Published';
      case PageStatus.Draft:
        return 'Draft';
      default:
        return status;
    }
  };

  const handlePageToggle = (pageId: string) => {
    const newSelected = new Set(selectedPages);
    if (newSelected.has(pageId)) {
      newSelected.delete(pageId);
    } else {
      newSelected.add(pageId);
    }
    setSelectedPages(newSelected);
  };

  const handleLinkSelected = () => {
    selectedPages.forEach(pageId => {
      onLinkPage(pageId);
    });
    setSelectedPages(new Set());
    onClose();
  };

  const handleClose = () => {
    setSelectedPages(new Set());
    setSearchQuery('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col bg-white">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <LinkIcon className="w-5 h-5 text-blue-600" />
              <span>Link existing pages</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="h-6 w-6 p-0"
            >
              <X className="w-4 h-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex flex-col min-h-0">
          {/* Search */}
          <div className="flex-shrink-0 mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pages by title, author, or content..."
                className="pl-10"
              />
            </div>
          </div>

          {/* Pages List */}
          <div className="flex-1 overflow-y-auto min-h-0">
            {availablePages.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600 mb-2">
                  {searchQuery.trim() ? 'No pages found matching your search' : 'No pages available to link'}
                </p>
                <p className="text-sm text-gray-500">
                  {searchQuery.trim() 
                    ? 'Try adjusting your search terms' 
                    : 'Create a new page or check if pages are already linked'
                  }
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {availablePages.map((page) => (
                  <div
                    key={page.id}
                    className={`flex items-center p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedPages.has(page.id)
                        ? 'bg-blue-50 border-blue-200'
                        : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                    }`}
                    onClick={() => handlePageToggle(page.id)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedPages.has(page.id)}
                      onChange={() => handlePageToggle(page.id)}
                      className="mr-3 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <FileText className="w-4 h-4 text-blue-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <h3 className="text-sm font-medium text-gray-900 truncate">
                            {page.title}
                          </h3>
                          <Badge
                            variant="outline"
                            className={`text-xs px-2 py-0.5 ${getStatusColor(page.status)}`}
                          >
                            {getStatusText(page.status)}
                          </Badge>
                        </div>
                        <div className="flex items-center space-x-2 text-xs text-gray-500">
                          <span>By {page.author.name}</span>
                          <span>•</span>
                          <span>
                            Updated {formatDistanceToNow(new Date(page.updatedAt), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex-shrink-0 flex items-center justify-between pt-4 border-t border-gray-200">
            <div className="text-sm text-gray-600">
              {selectedPages.size > 0 && (
                <span>{selectedPages.size} page{selectedPages.size === 1 ? '' : 's'} selected</span>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                onClick={handleClose}
              >
                Cancel
              </Button>
              <Button
                onClick={handleLinkSelected}
                disabled={selectedPages.size === 0}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Link {selectedPages.size > 0 ? `${selectedPages.size} ` : ''}page{selectedPages.size === 1 ? '' : 's'}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
