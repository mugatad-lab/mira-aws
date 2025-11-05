'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

export default function ProjectTemplatesPage() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState('made-for-you');

  // Define available category
  const categories = [
    { id: 'made-for-you', name: 'Made for you' }
  ];

  // Define templates by category
  const templates = {
    'made-for-you': [
      {
        id: 'kanban',
        name: 'Kanban',
        description: 'Work efficiently and visualize work on a board with to do, doing, and done.',
        image: '/template-images/scrum.svg',
        badge: 'LAST CREATED'
      }
    ]
  };

  const handleSelectTemplate = (templateId: string, templateType: string) => {
    router.push(`/projects/create?template=${templateId}&type=${templateType}`);
  };

  // Get templates for the active category, or show empty array if category doesn't exist
  const activeTemplates = templates[activeCategory as keyof typeof templates] || [];

  return (
    <div className="h-screen w-full flex bg-neutral-50" style={{ height: '100vh' }}>
      {/* Left sidebar */}
      <div className="w-64 border-r border-border-primary bg-white h-screen">
        <div className="p-4 flex items-center justify-between">
          <h2 className="text-lg font-medium">Project templates</h2>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8"
            onClick={() => router.push('/')}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        
        <ScrollArea className="h-[calc(100vh-56px)] pb-20">
          <nav className="p-4">
            {categories.map((category) => (
              <div 
                key={category.id} 
                className={`flex items-center justify-between px-3 py-2 mb-1 cursor-pointer
                  ${activeCategory === category.id 
                    ? 'bg-blue-50 border-l-2 border-blue-500' 
                    : 'hover:bg-neutral-50'}`}
                onClick={() => setActiveCategory(category.id)}
              >
                <span className={activeCategory === category.id ? 'text-blue-600' : 'text-gray-700'}>
                  {category.name}
                </span>
                {category.badge && (
                  <Badge variant="outline" className="text-[10px] h-4 bg-neutral-100 text-gray-600 font-medium">
                    {category.badge}
                  </Badge>
                )}
              </div>
            ))}
          </nav>
        </ScrollArea>
      </div>

      {/* Content area */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="p-8">
          <h1 className="text-2xl font-medium">
            Made for you
          </h1>
          
          {activeCategory === 'made-for-you' && (
            <p className="text-gray-600 mt-2">
              Templates for you based on how similar teams work.
            </p>
          )}
        </div>

        <ScrollArea className="flex-1 px-8 pb-8">
          {activeTemplates.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeTemplates.map((template) => (
                <Card 
                  key={template.id}
                  className="overflow-hidden border border-gray-200 rounded-lg hover:shadow-md cursor-pointer transition-shadow"
                  onClick={() => handleSelectTemplate(template.id, activeCategory)}
                >
                  <div className="relative h-[180px] w-full overflow-hidden rounded-t-lg">
                    <Image
                      src={template.image}
                      alt={template.name}
                      layout="fill"
                      objectFit="cover"
                    />
                  </div>
                  
                  <div className="p-5">
                    <div className="flex justify-between items-center mb-1">
                      <h3 className="font-medium">{template.name}</h3>
                      {template.badge && (
                        <Badge variant="outline" className="text-xs bg-neutral-100 text-gray-600 font-medium">
                          {template.badge}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">{template.description}</p>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <p className="text-gray-500">No templates available for this category yet.</p>
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => handleSelectTemplate('blank', activeCategory)}
                >
                  Create from scratch
                </Button>
              </div>
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
}