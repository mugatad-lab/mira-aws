'use client';

import { AlertTriangle, Lock, Users, Unlock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Link from 'next/link';

interface AccessDeniedProps {
  reason?: string;
  projectName?: string;
  accessLevel?: 'private' | 'limited' | 'open';
  showBackButton?: boolean;
  onRequestAccess?: () => void;
}

export default function AccessDenied({ 
  reason = 'You do not have permission to access this project',
  projectName = 'this project',
  accessLevel = 'limited',
  showBackButton = true,
  onRequestAccess 
}: AccessDeniedProps) {
  const getAccessLevelInfo = (access: 'private' | 'limited' | 'open') => {
    switch (access) {
      case 'private':
        return {
          icon: Lock,
          title: 'Private Project',
          description: 'Only administrators can access this project.',
          bgColor: 'bg-red-50',
          iconColor: 'text-red-500',
          borderColor: 'border-red-200'
        };
      case 'limited':
        return {
          icon: Users,
          title: 'Members Only',
          description: 'Only invited members can access this project.',
          bgColor: 'bg-orange-50',
          iconColor: 'text-orange-500',
          borderColor: 'border-orange-200'
        };
      case 'open':
        return {
          icon: Unlock,
          title: 'Open Project',
          description: 'This project is open to all users.',
          bgColor: 'bg-green-50',
          iconColor: 'text-green-500',
          borderColor: 'border-green-200'
        };
    }
  };

  const accessInfo = getAccessLevelInfo(accessLevel);
  const IconComponent = accessInfo.icon;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full">
        <Card className="p-8 text-center">
          {/* Icon and Status */}
          <div className={`w-16 h-16 mx-auto rounded-full ${accessInfo.bgColor} ${accessInfo.borderColor} border-2 flex items-center justify-center mb-6`}>
            <IconComponent className={`h-8 w-8 ${accessInfo.iconColor}`} />
          </div>

          {/* Main message */}
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-gray-900 mb-2">
              Access Restricted
            </h1>
            <p className="text-gray-600 mb-4">
              {reason}
            </p>
          </div>

          {/* Access level info */}
          <div className={`${accessInfo.bgColor} ${accessInfo.borderColor} border rounded-lg p-4 mb-6`}>
            <div className="flex items-center justify-center mb-2">
              <IconComponent className={`h-5 w-5 ${accessInfo.iconColor} mr-2`} />
              <span className="font-medium text-gray-900">{accessInfo.title}</span>
            </div>
            <p className="text-sm text-gray-600">
              {accessInfo.description}
            </p>
          </div>

          {/* Project info */}
          {projectName !== 'this project' && (
            <div className="mb-6 p-3 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600">
                <span className="font-medium">Project:</span> {projectName}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-3">
            {onRequestAccess && accessLevel !== 'private' && (
              <Button 
                onClick={onRequestAccess}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                Request Access
              </Button>
            )}
            
            {showBackButton && (
              <div>
                <Link href="/">
                  <Button variant="outline" className="w-full">
                    Back to Dashboard
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Help text */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-gray-600">
                {accessLevel === 'private' ? (
                  <p>
                    Contact a project administrator to request access to this private project.
                  </p>
                ) : accessLevel === 'limited' ? (
                  <p>
                    Contact a project member or administrator to be invited to this project.
                  </p>
                ) : (
                  <p>
                    If you believe you should have access to this project, please contact support.
                  </p>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
