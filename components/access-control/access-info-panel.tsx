'use client';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Shield, 
  Users, 
  Eye, 
  Settings, 
  Plus, 
  Edit,
  Lock,
  Unlock
} from 'lucide-react';
import { UserRole } from '@/hooks/types';
import { getRoleDisplayInfo, getAccessLevelInfo, canUserPerformAction } from '@/lib/utils/access-control';

interface AccessInfoPanelProps {
  userRole?: UserRole;
  projectAccess?: 'private' | 'limited' | 'open';
  projectName?: string;
  isAdmin?: boolean;
  onShowAccessSettings?: () => void;
  className?: string;
}

export default function AccessInfoPanel({
  userRole,
  projectAccess = 'open',
  projectName,
  isAdmin = false,
  onShowAccessSettings,
  className = ''
}: AccessInfoPanelProps) {
  if (!userRole) {
    return null;
  }

  const roleInfo = getRoleDisplayInfo(userRole);
  const accessInfo = getAccessLevelInfo(projectAccess);

  const permissions = [
    { action: 'view' as const, label: 'View', icon: Eye },
    { action: 'create' as const, label: 'Create', icon: Plus },
    { action: 'edit' as const, label: 'Edit', icon: Edit },
    { action: 'manage_members' as const, label: 'Manage Members', icon: Users },
    { action: 'change_settings' as const, label: 'Settings', icon: Settings },
  ];

  return (
    <Card className={`p-4 ${className}`}>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-500" />
            Access Control
          </h3>
          {isAdmin && onShowAccessSettings && (
            <Button
              variant="outline"
              size="sm"
              onClick={onShowAccessSettings}
              className="text-xs"
            >
              <Settings className="h-4 w-4 mr-1" />
              Settings
            </Button>
          )}
        </div>

        {/* Project Info */}
        {projectName && (
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">{projectName}</p>
                <p className="text-xs text-gray-500">Project Access</p>
              </div>
              <div className="flex items-center gap-2">
                {projectAccess === 'private' && <Lock className="h-4 w-4 text-red-500" />}
                {projectAccess === 'limited' && <Users className="h-4 w-4 text-orange-500" />}
                {projectAccess === 'open' && <Unlock className="h-4 w-4 text-green-500" />}
                <Badge variant="outline" className="text-xs capitalize">
                  {projectAccess}
                </Badge>
              </div>
            </div>
            <p className="text-xs text-gray-600 mt-1">
              {accessInfo.description}
            </p>
          </div>
        )}

        {/* User Role */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Your Role</p>
            <Badge
              variant="outline"
              className={`text-xs ${
                roleInfo.color === 'red' ? 'border-red-200 bg-red-50 text-red-700' :
                roleInfo.color === 'blue' ? 'border-blue-200 bg-blue-50 text-blue-700' :
                'border-gray-200 bg-gray-50 text-gray-700'
              }`}
            >
              {roleInfo.label}
            </Badge>
          </div>
          <p className="text-xs text-gray-600">
            {roleInfo.description}
          </p>
        </div>

        {/* Permissions */}
        <div className="space-y-2">
          <p className="text-sm font-medium">Permissions</p>
          <div className="grid grid-cols-2 gap-2">
            {permissions.map(({ action, label, icon: Icon }) => {
              const hasPermission = canUserPerformAction(userRole, action);
              return (
                <div
                  key={action}
                  className={`flex items-center gap-2 px-2 py-1 rounded text-xs ${
                    hasPermission
                      ? 'bg-green-50 text-green-700 border border-green-200'
                      : 'bg-gray-50 text-gray-500 border border-gray-200'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span className={hasPermission ? 'font-medium' : ''}>{label}</span>
                  {hasPermission ? (
                    <span className="ml-auto text-green-600">✓</span>
                  ) : (
                    <span className="ml-auto text-gray-400">✗</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Help Text */}
        <div className="text-xs text-gray-500 bg-blue-50 border border-blue-200 rounded p-2">
          <p className="font-medium text-blue-700 mb-1">Need different access?</p>
          <p>
            Contact a project administrator to change your role or the project's access level.
          </p>
        </div>
      </div>
    </Card>
  );
}
