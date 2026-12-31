import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Check, User, Upload, ImageIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CHARACTER_AVATARS, AVATAR_CATEGORIES, getAvatarsByCategory } from '@/user/utils/avatarHelpers';

interface AvatarPickerProps {
  isOpen: boolean;
  onClose: () => void;
  currentAvatar?: string | null;
}

export function AvatarPicker({ isOpen, onClose, currentAvatar }: AvatarPickerProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(currentAvatar || null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('men');
  const selectedBgColor = 'from-primary to-emerald-400';
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<'avatars' | 'upload'>('avatars');

  // Fetch current profile avatar
  const { data: profile } = useQuery({
    queryKey: ['user-profile-bg', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from('user_profiles')
        .select('avatar_url')
        .eq('user_id', user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user && isOpen,
  });

  // Set initial values when profile loads
  useState(() => {
    if (profile?.avatar_url) {
      // Check if it's a custom uploaded URL
      if (profile.avatar_url.startsWith('http')) {
        setUploadedImageUrl(profile.avatar_url);
        setActiveTab('upload');
      }
    }
  });

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Veuillez sélectionner une image');
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('L\'image doit faire moins de 2MB');
      return;
    }

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-avatar-${Date.now()}.${fileExt}`;
      const filePath = `${user.id}/avatars/${fileName}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('audio-files') // Using existing bucket
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('audio-files')
        .getPublicUrl(filePath);

      setUploadedImageUrl(urlData.publicUrl);
      setSelectedAvatar(null); // Deselect character avatar
      toast.success('Image téléchargée!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Erreur lors du téléchargement');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    
    setIsSaving(true);
    try {
      const avatarValue = activeTab === 'upload' && uploadedImageUrl 
        ? uploadedImageUrl 
        : selectedAvatar;

      const { error } = await supabase
        .from('user_profiles')
        .update({ avatar_url: avatarValue })
        .eq('user_id', user.id);
      
      if (error) throw error;
      
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile-bg'] });
      toast.success('Profil mis à jour!');
      onClose();
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    } finally {
      setIsSaving(false);
    }
  };

  const getAvatarSrc = (avatarId: string) => {
    return CHARACTER_AVATARS[avatarId]?.src || null;
  };

  const avatarsInCategory = getAvatarsByCategory(selectedCategory);

  const currentPreviewSrc = activeTab === 'upload' && uploadedImageUrl 
    ? uploadedImageUrl 
    : (selectedAvatar ? getAvatarSrc(selectedAvatar) : null);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="p-6 pb-4 border-b">
          <DialogTitle className="flex items-center gap-3">
            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg overflow-hidden bg-gradient-to-br ${selectedBgColor}`}
            >
              {currentPreviewSrc ? (
                <img 
                  src={currentPreviewSrc} 
                  alt="Avatar" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-7 h-7 text-white" />
              )}
            </motion.div>
            <div>
              <span className="block text-lg font-bold">Personnaliser le profil</span>
              <span className="text-xs font-normal text-muted-foreground">Choisissez votre avatar</span>
            </div>
          </DialogTitle>
        </DialogHeader>
        
        {/* Main tabs: Avatars vs Upload */}
        <div className="px-4 pt-4 flex gap-2">
          <button
            onClick={() => setActiveTab('avatars')}
            className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 ${
              activeTab === 'avatars'
                ? 'bg-primary text-primary-foreground shadow-md'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            <User className="w-4 h-4" />
            Avatars
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 ${
              activeTab === 'upload'
                ? 'bg-primary text-primary-foreground shadow-md'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            <Upload className="w-4 h-4" />
            Importer
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeTab === 'avatars' ? (
            <>
              {/* Category tabs */}
              <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
                {AVATAR_CATEGORIES.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                      selectedCategory === category.id
                        ? 'bg-primary text-primary-foreground shadow-md'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
              
              {/* Avatar grid */}
              <div className="grid grid-cols-3 gap-3">
                <AnimatePresence mode="popLayout">
                  {avatarsInCategory.map((avatar, index) => (
                    <motion.button
                      key={avatar.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{ delay: index * 0.03, type: 'spring' }}
                      whileHover={{ scale: 1.08, y: -4 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        setSelectedAvatar(avatar.id);
                        setUploadedImageUrl(null);
                      }}
                      className={`relative aspect-square rounded-2xl overflow-hidden transition-all ${
                        selectedAvatar === avatar.id && activeTab === 'avatars'
                          ? 'ring-4 ring-primary ring-offset-2 ring-offset-background shadow-xl'
                          : 'shadow-md hover:shadow-lg border-2 border-transparent hover:border-primary/30'
                      }`}
                    >
                      {/* Background gradient */}
                      <div className={`absolute inset-0 bg-gradient-to-br ${avatar.bgColor}`} />
                      
                      {/* Avatar image */}
                      <img 
                        src={avatar.src} 
                        alt="Avatar"
                        className="relative w-full h-full object-cover object-top"
                      />
                      
                      {/* Selection check */}
                      <AnimatePresence>
                        {selectedAvatar === avatar.id && activeTab === 'avatars' && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0 }}
                            className="absolute top-1 right-1 w-6 h-6 bg-primary rounded-full flex items-center justify-center shadow-lg"
                          >
                            <Check className="w-4 h-4 text-white" />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.button>
                  ))}
                </AnimatePresence>
              </div>
            </>
          ) : (
            /* Upload section */
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              
              {uploadedImageUrl ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative aspect-square max-w-[200px] mx-auto rounded-2xl overflow-hidden shadow-xl"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${selectedBgColor}`} />
                  <img 
                    src={uploadedImageUrl} 
                    alt="Uploaded avatar"
                    className="relative w-full h-full object-cover"
                  />
                  <div className="absolute top-2 right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                </motion.div>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="w-full aspect-video max-w-[200px] mx-auto rounded-2xl border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center gap-2 hover:border-primary/50 transition-colors"
                >
                  {isUploading ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full"
                    />
                  ) : (
                    <>
                      <ImageIcon className="w-8 h-8 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Cliquez pour importer</span>
                      <span className="text-xs text-muted-foreground/70">Max 2MB</span>
                    </>
                  )}
                </motion.button>
              )}
              
              {uploadedImageUrl && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="w-full"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Changer l'image
                </Button>
              )}
            </div>
          )}
          
        </div>
        
        <div className="p-4 border-t bg-background">
          <Button
            onClick={handleSave}
            disabled={(!selectedAvatar && !uploadedImageUrl) || isSaving}
            className="w-full py-6 rounded-2xl font-bold text-lg bg-gradient-to-r from-primary to-emerald-500 hover:opacity-90"
          >
            {isSaving ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
              />
            ) : (
              'Enregistrer'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
