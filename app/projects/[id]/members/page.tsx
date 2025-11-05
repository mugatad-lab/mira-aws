'use client';

import { useState, use } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChevronLeft, Plus, Trash2, MoreHorizontal, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useAppState } from '@/hooks/use-app-state';
import { type User } from '@/hooks/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { generateNextId } from '@/lib/utils/id';

interface PageProps {
  params: {
    id: string;
  };
}

export default function ProjectMembersPage({ params }: PageProps) {
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  const { state, dispatch } = useAppState();
  const project = state.jiraState.projects.find(p => p.id === projectId) || state.uiState.currentProject;
  const isLoading = state.uiState.loading.projects;
  const error = state.uiState.errors.projects;
  const isAdding = false;
  const isRemoving = false;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'Administrator' | 'Member' | 'Viewer'>('Member');
  const [memberToRemove, setMemberToRemove] = useState<User | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);


  const existingUserIds = (state.jiraState.users || []).map((u) => String(u.id));
  const existingMemberIds = (state.jiraState.projects || []).flatMap((p) => (p.members || []).map((m) => String(m.id)));
  const nextUserId = generateNextId('USR', [...existingUserIds, ...existingMemberIds]);
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name && email && role) {
      try {
        const newMember: User = {
          id: nextUserId,
          name,
          email,
          avatar: '/placeholder-user.jpg',
          initials: name.split(' ').map(n => n[0]).join('').toUpperCase(),
          role: role as any,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        if (project) {
          dispatch({ type: 'ADD_MEMBER_TO_PROJECT', payload: { projectId: project.id, member: newMember } });
        }
        // Reset form
        setName('');
        setEmail('');
        setRole('Member');
      } catch (error) {
        console.error('Failed to add member:', error);
      }
    }
  };

  const handleRemoveMember = async (member: User) => {
    setMemberToRemove(member);
    setIsDialogOpen(true);
  };

  const confirmRemoveMember = async () => {
    if (memberToRemove) {
      try {
        if (project) {
          dispatch({ type: 'REMOVE_MEMBER_FROM_PROJECT', payload: { projectId: project.id, memberId: memberToRemove.id } });
        }
        setIsDialogOpen(false);
        setMemberToRemove(null);
      } catch (error) {
        console.error('Failed to remove member:', error);
      }
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center">Loading project details...</div>;
  }

  if (error || !project) {
    return <div className="p-8 text-center text-red-500">Error loading project</div>;
  }

  return (
    <div className="h-screen flex flex-col">
      <header className="border-b border-border-primary p-4 bg-white flex items-center">
        <Link href={`/projects/${projectId}`} className="flex items-center text-primary-400">
          <ChevronLeft className="h-4 w-4 mr-2" />
          <span>Back to project</span>
        </Link>
        <h1 className="text-xl font-semibold ml-6">Project Members</h1>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main content */}
        <div className="flex-1 p-6 overflow-auto">
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-md border border-border-primary overflow-hidden">
              <div className="p-4 border-b border-border-primary bg-neutral-50 flex items-center justify-between">
                <h2 className="font-medium">People with access</h2>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="flex items-center">
                    <UserPlus className="h-4 w-4 mr-2" />
                    Invite by email
                  </Button>
                </div>
              </div>

              <div className="p-6">
                <form onSubmit={handleAddMember} className="grid grid-cols-4 gap-4 mb-6">
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      placeholder="John Smith"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2 col-span-1">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="john@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2 col-span-1">
                    <Label htmlFor="role">Role</Label>
                    <Select value={role} onValueChange={(value) => setRole(value as any)}>
                      <SelectTrigger id="role">
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Roles</SelectLabel>
                          <SelectItem value="Administrator">Administrator</SelectItem>
                          <SelectItem value="Member">Member</SelectItem>
                          <SelectItem value="Viewer">Viewer</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-4 flex justify-end">
                    <Button type="submit" disabled={isAdding}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add member
                    </Button>
                  </div>
                </form>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Member</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead className="w-[80px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {project.members.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell>
                          <div className="flex items-center">
                            <Avatar className="h-8 w-8 mr-3">
                              <AvatarImage src={member.avatar} alt={member.name} />
                              <AvatarFallback>{member.initials}</AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium">{member.name}</div>
                              {member.id === project.lead.id && (
                                <div className="text-xs text-gray-500">Project Lead</div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <span
                              className={`h-2 w-2 rounded-full mr-2 ${
                                member.role === 'admin'
                                  ? 'bg-blue-500'
                                  : member.role === 'member'
                                  ? 'bg-green-500'
                                  : 'bg-gray-400'
                              }`}
                            />
                            {member.role}
                          </div>
                        </TableCell>
                        <TableCell>{member.email}</TableCell>
                        <TableCell>
                          {member.id !== project.lead.id && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  className="text-red-600 cursor-pointer"
                                  onClick={() => handleRemoveMember(member)}
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Remove
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AlertDialog  open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {memberToRemove?.name} from this project? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={confirmRemoveMember}
              disabled={isRemoving}
            >
              {isRemoving ? 'Removing...' : 'Remove'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}