"use client"

import React from 'react'
import { createPatch } from 'diff'
import { parseDiff, Diff, Hunk, withSourceExpansion } from 'react-diff-view'
import { cn } from '@/lib/utils'
import 'react-diff-view/style/index.css'
import './diff-viewer.css'

interface DiffViewerProps {
  actual: any
  expected: any
  className?: string
  maxHeight?: string
  showLegend?: boolean
  title?: string
  viewType?: 'split' | 'unified'
}

// Component for expanding collapsed sections
const UnfoldCollapsed = ({ previousHunk, currentHunk, onClick }: any) => {
  const start = previousHunk ? previousHunk.oldStart + previousHunk.oldLines : 1;
  const end = currentHunk.oldStart - 1;

  if (start > end) {
    return null;
  }

  return (
    <tbody onClick={() => onClick(start, end + 1)} className="expand-decoration cursor-pointer bg-gray-100 hover:bg-gray-200">
      <tr>
        <td colSpan={4} className="text-center py-2 text-sm text-gray-600">
          Expand lines {start} - {end}
        </td>
      </tr>
    </tbody>
  );
};

// Enhanced DiffView component
const EnhancedDiffView = withSourceExpansion()(({ hunks, onExpandRange }: any) => {
  const renderHunk = (children: any[], hunk: any) => {
    const previousElement = children[children.length - 1];
    const decorationElement = (
      <UnfoldCollapsed
        key={"decoration-" + hunk.content}
        previousHunk={previousElement && previousElement.props.hunk}
        currentHunk={hunk}
        onClick={onExpandRange}
      />
    );
    children.push(decorationElement);

    const hunkElement = <Hunk key={"hunk-" + hunk.content} hunk={hunk} />;
    children.push(hunkElement);

    return children;
  };

  return (
    <Diff hunks={hunks} diffType="modify" viewType="split">
      {(hunks) => hunks.reduce(renderHunk, [])}
    </Diff>
  );
});

export function DiffViewer({ 
  actual, 
  expected, 
  className,
  maxHeight = "max-h-[500px]",
  showLegend = true,
  title = "Comparison View",
  viewType = "split"
}: DiffViewerProps) {
  // Handle undefined/null values - use empty string or a placeholder for diff generation
  const expectedStr = expected !== undefined && expected !== null 
    ? JSON.stringify(expected, null, 2) 
    : '(not specified)'
  const actualStr = actual !== undefined && actual !== null 
    ? JSON.stringify(actual, null, 2) 
    : '(not specified)'
  
  let patch = createPatch('comparison', expectedStr, actualStr)
  // Remove the first 2 lines from the generated patch, to ensure proper parsing
  // Check if patch exists before calling split
  if (!patch) {
    patch = ''
  } else {
    patch = patch.split('\n').slice(2).join('\n')
  }
  
  let diffFile;
  let hunks: any[] = [];
  
  try {
    const parsedDiff = parseDiff(patch);
    if (parsedDiff && Array.isArray(parsedDiff) && parsedDiff.length > 0 && parsedDiff[0]) {
      diffFile = parsedDiff[0];
      hunks = diffFile.hunks || [];
    }
  } catch (error) {
    console.warn('Failed to parse diff:', error);
  }

  const hasDifferences = hunks.length > 0;

  return (
    <div className={cn("space-y-4 diff-viewer-container", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium text-gray-700">
          {title}
        </div>
        <div className="flex items-center gap-4">
          {showLegend && (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <div className="w-3 h-3 bg-red-100 border border-red-200 rounded"></div>
                Removed
              </span>
              <span className="flex items-center gap-1">
                <div className="w-3 h-3 bg-green-100 border border-green-200 rounded"></div>
                Added
              </span>
            </div>
          )}
          <div className="text-xs text-gray-500">
            {hasDifferences ? `${hunks.length} change${hunks.length !== 1 ? 's' : ''}` : 'No differences'}
          </div>
        </div>
      </div>

      {/* Professional Diff View */}
      <div className={cn("border rounded-lg overflow-hidden", maxHeight)}>
        {hasDifferences ? (
          <div className="overflow-auto" style={{ maxHeight: maxHeight.replace('max-h-', '').replace('[', '').replace(']', '') }}>
            <EnhancedDiffView 
              hunks={hunks} 
              onExpandRange={() => {}} 
            />
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500 bg-gray-50">
            <div className="text-green-600 mb-2">✓</div>
            <div className="text-sm">No differences found</div>
            <div className="text-xs text-gray-400 mt-1">Actual and expected values match perfectly</div>
          </div>
        )}
      </div>

      {/* Collapsible Side-by-side view for reference */}
      <details className="group">
        <summary className="cursor-pointer text-sm font-medium text-gray-600 hover:text-gray-800 flex items-center gap-2">
          <span className="transform transition-transform group-open:rotate-90">▶</span>
          Show raw JSON comparison
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-4">
          <div>
            <div className="text-xs font-medium text-gray-500 mb-1">Actual</div>
            <pre className="bg-gray-50 border rounded p-3 text-xs overflow-auto font-mono max-h-64">
              {actualStr}
            </pre>
          </div>
          <div>
            <div className="text-xs font-medium text-gray-500 mb-1">Expected</div>
            <pre className="bg-gray-50 border rounded p-3 text-xs overflow-auto font-mono max-h-64">
              {expectedStr}
            </pre>
          </div>
        </div>
      </details>
    </div>
  )
}
