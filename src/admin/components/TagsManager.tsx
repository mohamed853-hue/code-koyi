import { useState } from 'react';
import { useTags, useCreateTag, useDeleteTag } from '@/hooks/useTags';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, Trash2, Tag } from 'lucide-react';

const COLORS = [
  '#3b82f6', '#10b981', '#f97316', '#8b5cf6', 
  '#ec4899', '#ef4444', '#eab308', '#14b8a6'
];

const ICONS = ['📚', '✈️', '💼', '🏠', '🍳', '👨‍👩‍👧‍👦', '🏥', '📖', '🎭', '🎵', '⚽', '💻'];

export default function TagsManager() {
  const { data: tags, isLoading } = useTags();
  const createTag = useCreateTag();
  const deleteTag = useDeleteTag();
  
  const [newTag, setNewTag] = useState({ name: '', icon: '📚', color: '#10b981', description: '' });
  const [showForm, setShowForm] = useState(false);

  const handleCreate = () => {
    if (!newTag.name.trim()) return;
    createTag.mutate(newTag);
    setNewTag({ name: '', icon: '📚', color: '#10b981', description: '' });
    setShowForm(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Tag className="w-5 h-5" />
            Tags et Catégories
          </CardTitle>
          <Button onClick={() => setShowForm(!showForm)} variant="outline">
            <Plus className="w-4 h-4 mr-2" />
            Nouveau tag
          </Button>
        </CardHeader>
        <CardContent>
          {showForm && (
            <div className="mb-6 p-4 bg-muted/50 rounded-xl space-y-4">
              <Input
                placeholder="Nom du tag..."
                value={newTag.name}
                onChange={(e) => setNewTag({ ...newTag, name: e.target.value })}
              />
              <Input
                placeholder="Description..."
                value={newTag.description}
                onChange={(e) => setNewTag({ ...newTag, description: e.target.value })}
              />
              <div className="flex gap-2 flex-wrap">
                <span className="text-sm text-muted-foreground">Icône:</span>
                {ICONS.map((icon) => (
                  <button
                    key={icon}
                    onClick={() => setNewTag({ ...newTag, icon })}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg transition-all ${
                      newTag.icon === icon ? 'bg-primary/20 ring-2 ring-primary' : 'bg-muted hover:bg-muted/80'
                    }`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
              <div className="flex gap-2 flex-wrap">
                <span className="text-sm text-muted-foreground">Couleur:</span>
                {COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setNewTag({ ...newTag, color })}
                    className={`w-8 h-8 rounded-full transition-all ${
                      newTag.color === color ? 'ring-2 ring-offset-2 ring-primary' : ''
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <Button onClick={handleCreate} disabled={createTag.isPending || !newTag.name.trim()}>
                  {createTag.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Créer
                </Button>
                <Button variant="outline" onClick={() => setShowForm(false)}>Annuler</Button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {tags?.map((tag) => (
              <div
                key={tag.id}
                className="p-3 rounded-xl border bg-card flex items-center justify-between group hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-2">
                  <span 
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-lg"
                    style={{ backgroundColor: `${tag.color}20` }}
                  >
                    {tag.icon}
                  </span>
                  <div>
                    <p className="font-medium text-sm">{tag.name}</p>
                    {tag.description && (
                      <p className="text-xs text-muted-foreground truncate max-w-[100px]">{tag.description}</p>
                    )}
                  </div>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="opacity-0 group-hover:opacity-100 transition-opacity h-7 w-7"
                  onClick={() => deleteTag.mutate(tag.id)}
                >
                  <Trash2 className="w-3 h-3 text-destructive" />
                </Button>
              </div>
            ))}
          </div>

          {(!tags || tags.length === 0) && !showForm && (
            <p className="text-center text-muted-foreground py-8">
              Aucun tag. Créez votre premier tag pour organiser les cours.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
