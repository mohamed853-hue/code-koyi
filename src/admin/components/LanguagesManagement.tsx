import { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { 
  useLanguages, 
  useCreateLanguage, 
  useDeleteLanguage, 
  useUpdateLanguage,
  useToggleLanguageActive,
  useLanguageStats,
  useUploadLanguageFlag,
  Language 
} from '@/hooks/useLanguages';
import { 
  Globe, 
  Plus, 
  Trash2, 
  Users, 
  Edit, 
  BookOpen, 
  GraduationCap, 
  Zap,
  Upload,
  Image,
  Check,
  X,
  Eye,
  EyeOff
} from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

// Liste des drapeaux avec codes pays ISO
const FLAG_OPTIONS = [
  { code: 'ne', name: 'Niger', emoji: '🇳🇪' },
  { code: 'ng', name: 'Nigeria', emoji: '🇳🇬' },
  { code: 'bf', name: 'Burkina Faso', emoji: '🇧🇫' },
  { code: 'ml', name: 'Mali', emoji: '🇲🇱' },
  { code: 'td', name: 'Tchad', emoji: '🇹🇩' },
  { code: 'sn', name: 'Sénégal', emoji: '🇸🇳' },
  { code: 'ci', name: 'Côte d\'Ivoire', emoji: '🇨🇮' },
  { code: 'cm', name: 'Cameroun', emoji: '🇨🇲' },
  { code: 'bj', name: 'Bénin', emoji: '🇧🇯' },
  { code: 'tg', name: 'Togo', emoji: '🇹🇬' },
  { code: 'gn', name: 'Guinée', emoji: '🇬🇳' },
  { code: 'gh', name: 'Ghana', emoji: '🇬🇭' },
  { code: 'dz', name: 'Algérie', emoji: '🇩🇿' },
  { code: 'ma', name: 'Maroc', emoji: '🇲🇦' },
  { code: 'fr', name: 'France', emoji: '🇫🇷' },
  { code: 'gb', name: 'Royaume-Uni', emoji: '🇬🇧' },
  { code: 'us', name: 'États-Unis', emoji: '🇺🇸' },
  { code: 'es', name: 'Espagne', emoji: '🇪🇸' },
  { code: 'pt', name: 'Portugal', emoji: '🇵🇹' },
  { code: 'de', name: 'Allemagne', emoji: '🇩🇪' },
  { code: 'it', name: 'Italie', emoji: '🇮🇹' },
  { code: 'sa', name: 'Arabie Saoudite', emoji: '🇸🇦' },
  { code: 'eg', name: 'Égypte', emoji: '🇪🇬' },
  { code: 'cn', name: 'Chine', emoji: '🇨🇳' },
  { code: 'jp', name: 'Japon', emoji: '🇯🇵' },
  { code: 'in', name: 'Inde', emoji: '🇮🇳' },
  { code: 'br', name: 'Brésil', emoji: '🇧🇷' },
  { code: 'ru', name: 'Russie', emoji: '🇷🇺' },
];

// Fonction pour obtenir l'URL du drapeau
const getFlagUrl = (countryCode: string) => `https://flagcdn.com/w80/${countryCode.toLowerCase()}.png`;

export default function LanguagesManagement() {
  const { data: languages, isLoading } = useLanguages();
  const { data: stats } = useLanguageStats();
  const createLanguage = useCreateLanguage();
  const deleteLanguage = useDeleteLanguage();
  const updateLanguage = useUpdateLanguage();
  const toggleActive = useToggleLanguageActive();
  const uploadFlag = useUploadLanguageFlag();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<Language | null>(null);
  const [newLanguage, setNewLanguage] = useState({
    name: '',
    code: '',
    flag_emoji: '🏳️',
  });
  const [editData, setEditData] = useState({
    name: '',
    code: '',
    flag_emoji: '🏳️',
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCreate = async () => {
    if (!newLanguage.name.trim()) {
      toast.error('Le nom de la langue est requis');
      return;
    }
    if (!newLanguage.code.trim()) {
      toast.error('Le code de la langue est requis');
      return;
    }
    if (newLanguage.code.length < 2) {
      toast.error('Le code doit avoir au moins 2 caractères');
      return;
    }
    
    try {
      await createLanguage.mutateAsync(newLanguage);
      setDialogOpen(false);
      setNewLanguage({ name: '', code: '', flag_emoji: '🏳️' });
    } catch (error) {
      // Error handled by mutation
    }
  };

  const handleEdit = (language: Language) => {
    setSelectedLanguage(language);
    setEditData({
      name: language.name,
      code: language.code,
      flag_emoji: language.flag_emoji || '🏳️',
    });
    setEditDialogOpen(true);
  };

  const handleUpdate = async () => {
    if (!selectedLanguage) return;
    if (!editData.name.trim() || !editData.code.trim()) {
      toast.error('Le nom et le code sont requis');
      return;
    }
    
    await updateLanguage.mutateAsync({
      id: selectedLanguage.id,
      name: editData.name,
      code: editData.code,
      flag_emoji: editData.flag_emoji,
    });
    setEditDialogOpen(false);
    setSelectedLanguage(null);
  };

  const handleToggleActive = async (language: Language) => {
    await toggleActive.mutateAsync({
      id: language.id,
      is_active: !language.is_active,
    });
  };

  const handleFileUpload = async (languageId: string, file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Veuillez sélectionner une image');
      return;
    }
    await uploadFlag.mutateAsync({ languageId, file });
  };

  const getLanguageStats = (languageId: string) => {
    return stats?.[languageId] || {
      coursesCount: 0,
      lessonsCount: 0,
      totalXp: 0,
      learnersCount: 0,
    };
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary/20">
                <Globe className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{languages?.length || 0}</p>
                <p className="text-xs text-muted-foreground">Langues totales</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-green-500/10 to-green-500/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-green-500/20">
                <Check className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{languages?.filter(l => l.is_active).length || 0}</p>
                <p className="text-xs text-muted-foreground">Langues actives</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-500/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-500/20">
                <Users className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {languages?.reduce((sum, l) => sum + (l.learner_count || 0), 0).toLocaleString() || 0}
                </p>
                <p className="text-xs text-muted-foreground">Apprenants totaux</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-orange-500/10 to-orange-500/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-orange-500/20">
                <Zap className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {Object.values(stats || {}).reduce((sum, s) => sum + s.totalXp, 0).toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground">XP total gagné</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Card */}
      <Card className="shadow-soft">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" />
              Catalogue des Langues
            </CardTitle>
            <CardDescription>Gérez les langues disponibles dans l'application</CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Ajouter une langue
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Ajouter une langue</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Nom de la langue *</Label>
                  <Input
                    value={newLanguage.name}
                    onChange={(e) => setNewLanguage({ ...newLanguage, name: e.target.value })}
                    placeholder="Ex: Haoussa"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Code (2-3 lettres) *</Label>
                  <Input
                    value={newLanguage.code}
                    onChange={(e) => setNewLanguage({ ...newLanguage, code: e.target.value.toLowerCase().slice(0, 3) })}
                    placeholder="Ex: ha"
                    maxLength={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Drapeau du pays</Label>
                  <div className="grid grid-cols-7 gap-2 max-h-48 overflow-y-auto p-2 bg-muted/30 rounded-xl">
                    {FLAG_OPTIONS.map((flag) => (
                      <button
                        key={flag.code}
                        type="button"
                        onClick={() => setNewLanguage({ ...newLanguage, flag_emoji: flag.emoji })}
                        className={`relative w-10 h-8 rounded-lg overflow-hidden transition-all hover:scale-110 ${
                          newLanguage.flag_emoji === flag.emoji ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : 'hover:ring-1 hover:ring-border'
                        }`}
                        title={flag.name}
                      >
                        <img 
                          src={getFlagUrl(flag.code)} 
                          alt={flag.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        {newLanguage.flag_emoji === flag.emoji && (
                          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                            <Check className="w-4 h-4 text-primary" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
                
                {/* Preview */}
                <div className="p-4 bg-muted rounded-xl">
                  <p className="text-xs text-muted-foreground mb-2">Aperçu</p>
                  <div className="flex items-center gap-3 bg-card rounded-xl p-3">
                    {(() => {
                      const selectedFlag = FLAG_OPTIONS.find(f => f.emoji === newLanguage.flag_emoji);
                      return selectedFlag ? (
                        <img 
                          src={getFlagUrl(selectedFlag.code)} 
                          alt={selectedFlag.name}
                          className="w-10 h-8 rounded-md object-cover"
                        />
                      ) : (
                        <span className="text-3xl">{newLanguage.flag_emoji}</span>
                      );
                    })()}
                    <div>
                      <p className="font-semibold">{newLanguage.name || 'Nom de la langue'}</p>
                      <p className="text-xs text-muted-foreground uppercase">{newLanguage.code || 'xx'}</p>
                    </div>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Annuler
                </Button>
                <Button onClick={handleCreate} disabled={createLanguage.isPending}>
                  {createLanguage.isPending ? 'Ajout...' : 'Ajouter'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Chargement...</div>
          ) : languages?.length === 0 ? (
            <div className="text-center py-12">
              <Globe className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Aucune langue configurée</p>
              <Button className="mt-4" onClick={() => setDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Ajouter la première langue
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <AnimatePresence>
                {languages?.map((language, index) => {
                  const langStats = getLanguageStats(language.id);
                  return (
                    <motion.div
                      key={language.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ delay: index * 0.05 }}
                      className={`p-4 rounded-2xl border transition-all ${
                        language.is_active 
                          ? 'border-border bg-card hover:shadow-md' 
                          : 'border-border/50 bg-muted/30 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          {/* Flag */}
                          <div className="relative group">
                            {language.flag_url ? (
                              <img 
                                src={language.flag_url} 
                                alt={language.name}
                                className="w-14 h-14 rounded-xl object-cover"
                              />
                            ) : (
                              <span className="text-4xl">{language.flag_emoji || '🏳️'}</span>
                            )}
                            <input
                              type="file"
                              ref={fileInputRef}
                              className="hidden"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleFileUpload(language.id, file);
                              }}
                            />
                            <button
                              onClick={() => {
                                const input = document.createElement('input');
                                input.type = 'file';
                                input.accept = 'image/*';
                                input.onchange = (e) => {
                                  const file = (e.target as HTMLInputElement).files?.[0];
                                  if (file) handleFileUpload(language.id, file);
                                };
                                input.click();
                              }}
                              className="absolute inset-0 bg-black/50 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                            >
                              <Upload className="w-5 h-5 text-white" />
                            </button>
                          </div>
                          
                          {/* Info */}
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-lg">{language.name}</p>
                              {!language.is_active && (
                                <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">
                                  Inactif
                                </span>
                              )}
                            </div>
                            <span className="uppercase font-mono text-xs bg-muted px-1.5 py-0.5 rounded">
                              {language.code}
                            </span>
                          </div>
                        </div>

                        {/* Stats */}
                        <div className="hidden md:flex items-center gap-6">
                          <div className="text-center">
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <BookOpen className="w-4 h-4" />
                              <span className="font-semibold text-foreground">{langStats.coursesCount}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">Cours</p>
                          </div>
                          <div className="text-center">
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <GraduationCap className="w-4 h-4" />
                              <span className="font-semibold text-foreground">{langStats.lessonsCount}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">Leçons</p>
                          </div>
                          <div className="text-center">
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Users className="w-4 h-4" />
                              <span className="font-semibold text-foreground">{langStats.learnersCount}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">Apprenants</p>
                          </div>
                          <div className="text-center">
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Zap className="w-4 h-4" />
                              <span className="font-semibold text-foreground">{langStats.totalXp.toLocaleString()}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">XP</p>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={language.is_active}
                              onCheckedChange={() => handleToggleActive(language)}
                            />
                            <span className="text-xs text-muted-foreground hidden sm:inline">
                              {language.is_active ? 'Actif' : 'Inactif'}
                            </span>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(language)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => {
                              if (confirm('Supprimer cette langue ?')) {
                                deleteLanguage.mutate(language.id);
                              }
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Mobile Stats */}
                      <div className="grid grid-cols-4 gap-2 mt-4 md:hidden">
                        <div className="text-center p-2 bg-muted/50 rounded-lg">
                          <p className="font-semibold">{langStats.coursesCount}</p>
                          <p className="text-xs text-muted-foreground">Cours</p>
                        </div>
                        <div className="text-center p-2 bg-muted/50 rounded-lg">
                          <p className="font-semibold">{langStats.lessonsCount}</p>
                          <p className="text-xs text-muted-foreground">Leçons</p>
                        </div>
                        <div className="text-center p-2 bg-muted/50 rounded-lg">
                          <p className="font-semibold">{langStats.learnersCount}</p>
                          <p className="text-xs text-muted-foreground">Apprenants</p>
                        </div>
                        <div className="text-center p-2 bg-muted/50 rounded-lg">
                          <p className="font-semibold">{langStats.totalXp.toLocaleString()}</p>
                          <p className="text-xs text-muted-foreground">XP</p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Modifier la langue</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nom de la langue</Label>
              <Input
                value={editData.name}
                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Code (2-3 lettres)</Label>
              <Input
                value={editData.code}
                onChange={(e) => setEditData({ ...editData, code: e.target.value.toLowerCase().slice(0, 3) })}
                maxLength={3}
              />
            </div>
            <div className="space-y-2">
              <Label>Drapeau du pays</Label>
              <div className="grid grid-cols-7 gap-2 max-h-48 overflow-y-auto p-2 bg-muted/30 rounded-xl">
                {FLAG_OPTIONS.map((flag) => (
                  <button
                    key={flag.code}
                    type="button"
                    onClick={() => setEditData({ ...editData, flag_emoji: flag.emoji })}
                    className={`relative w-10 h-8 rounded-lg overflow-hidden transition-all hover:scale-110 ${
                      editData.flag_emoji === flag.emoji ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : 'hover:ring-1 hover:ring-border'
                    }`}
                    title={flag.name}
                  >
                    <img 
                      src={getFlagUrl(flag.code)} 
                      alt={flag.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    {editData.flag_emoji === flag.emoji && (
                      <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                        <Check className="w-4 h-4 text-primary" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleUpdate} disabled={updateLanguage.isPending}>
              {updateLanguage.isPending ? 'Mise à jour...' : 'Enregistrer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
