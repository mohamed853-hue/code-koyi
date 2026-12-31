import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useUsers, useBanUser, UserProfile } from '@/hooks/useUsers';
import { useDetailedUserProfile, useUserActivityHistory, useUserFriends, useUpdateUserStats } from '../hooks/useAdminData';
import { 
  Users, Crown, Eye, Ban, UserCheck, Zap, Flame, Trophy, Calendar as CalendarIcon, 
  Search, ChevronLeft, ChevronRight, Filter, X, Edit, History, UserCircle, Heart, 
  Star, Swords, BookOpen, Mail, KeyRound, SlidersHorizontal, Clock
} from 'lucide-react';
import { format, isAfter, isBefore, subDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';

const LEAGUE_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  bronze: { label: 'Bronze', color: 'bg-amber-700', icon: '🥉' },
  silver: { label: 'Argent', color: 'bg-gray-400', icon: '🥈' },
  gold: { label: 'Or', color: 'bg-yellow-500', icon: '🥇' },
  diamond: { label: 'Diamant', color: 'bg-cyan-400', icon: '💎' },
};

const ITEMS_PER_PAGE = 10;

export default function EnhancedUsersManagement() {
  const { data: users, isLoading } = useUsers();
  const banUser = useBanUser();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  
  // Search and filters
  const [searchQuery, setSearchQuery] = useState('');
  const [leagueFilter, setLeagueFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  
  // Advanced filters
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [minXp, setMinXp] = useState<number | ''>('');
  const [maxXp, setMaxXp] = useState<number | ''>('');
  const [registrationDateFrom, setRegistrationDateFrom] = useState<Date | undefined>();
  const [registrationDateTo, setRegistrationDateTo] = useState<Date | undefined>();
  const [activityFilter, setActivityFilter] = useState<string>('all');

  // Filter and search logic
  const filteredUsers = useMemo(() => {
    if (!users) return [];
    
    return users.filter(user => {
      // Search filter
      const matchesSearch = searchQuery === '' || 
        user.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.friend_code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchQuery.toLowerCase());
      
      // League filter
      const matchesLeague = leagueFilter === 'all' || user.league === leagueFilter;
      
      // Status filter
      const matchesStatus = statusFilter === 'all' || 
        (statusFilter === 'banned' && user.is_banned) ||
        (statusFilter === 'active' && !user.is_banned);
      
      // XP filter
      const matchesMinXp = minXp === '' || (user.xp_total || 0) >= minXp;
      const matchesMaxXp = maxXp === '' || (user.xp_total || 0) <= maxXp;
      
      // Registration date filter
      const userCreatedAt = new Date(user.created_at);
      const matchesRegFrom = !registrationDateFrom || isAfter(userCreatedAt, registrationDateFrom);
      const matchesRegTo = !registrationDateTo || isBefore(userCreatedAt, registrationDateTo);
      
      // Activity filter
      let matchesActivity = true;
      if (activityFilter !== 'all' && user.last_activity_at) {
        const lastActivity = new Date(user.last_activity_at);
        const now = new Date();
        switch (activityFilter) {
          case 'today':
            matchesActivity = isAfter(lastActivity, subDays(now, 1));
            break;
          case 'week':
            matchesActivity = isAfter(lastActivity, subDays(now, 7));
            break;
          case 'month':
            matchesActivity = isAfter(lastActivity, subDays(now, 30));
            break;
          case 'inactive':
            matchesActivity = isBefore(lastActivity, subDays(now, 30));
            break;
        }
      } else if (activityFilter === 'inactive' && !user.last_activity_at) {
        matchesActivity = true;
      } else if (activityFilter !== 'all' && !user.last_activity_at) {
        matchesActivity = activityFilter === 'inactive';
      }
      
      return matchesSearch && matchesLeague && matchesStatus && matchesMinXp && matchesMaxXp && matchesRegFrom && matchesRegTo && matchesActivity;
    });
  }, [users, searchQuery, leagueFilter, statusFilter, minXp, maxXp, registrationDateFrom, registrationDateTo, activityFilter]);

  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredUsers.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredUsers, currentPage]);

  const clearFilters = () => {
    setSearchQuery('');
    setLeagueFilter('all');
    setStatusFilter('all');
    setMinXp('');
    setMaxXp('');
    setRegistrationDateFrom(undefined);
    setRegistrationDateTo(undefined);
    setActivityFilter('all');
    setCurrentPage(1);
  };

  const hasActiveFilters = searchQuery !== '' || leagueFilter !== 'all' || statusFilter !== 'all' || 
    minXp !== '' || maxXp !== '' || registrationDateFrom || registrationDateTo || activityFilter !== 'all';

  const getLeagueInfo = (league: string | null) => LEAGUE_CONFIG[league || 'bronze'] || LEAGUE_CONFIG.bronze;
  const getInitials = (name: string | null) => name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'U';

  const handleResetPassword = async (email: string | null) => {
    if (!email) {
      toast.error('Cet utilisateur n\'a pas d\'email enregistré');
      return;
    }
    
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      
      if (error) throw error;
      toast.success(`Email de réinitialisation envoyé à ${email}`);
    } catch (error: any) {
      console.error('Error sending reset email:', error);
      toast.error('Erreur lors de l\'envoi de l\'email de réinitialisation');
    }
  };

  return (
    <div className="space-y-6 animate-slide-in">
      <Card className="shadow-soft">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-yellow-500" />
                Gestion Avancée des Utilisateurs
              </CardTitle>
              <CardDescription>
                {filteredUsers.length} utilisateur{filteredUsers.length > 1 ? 's' : ''} 
                {hasActiveFilters && ` (filtrés sur ${users?.length || 0})`}
              </CardDescription>
            </div>
            
            <div className="flex gap-3">
              <div className="bg-primary/10 rounded-xl px-4 py-2 text-center">
                <p className="text-lg font-bold text-primary">{users?.length || 0}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
              <div className="bg-destructive/10 rounded-xl px-4 py-2 text-center">
                <p className="text-lg font-bold text-destructive">{users?.filter(u => u.is_banned).length || 0}</p>
                <p className="text-xs text-muted-foreground">Bannis</p>
              </div>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Search and Basic Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher par nom, code ami ou email..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                className="pl-10"
              />
            </div>
            <Select value={leagueFilter} onValueChange={(v) => { setLeagueFilter(v); setCurrentPage(1); }}>
              <SelectTrigger className="w-full sm:w-40">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Ligue" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les ligues</SelectItem>
                <SelectItem value="bronze">🥉 Bronze</SelectItem>
                <SelectItem value="silver">🥈 Argent</SelectItem>
                <SelectItem value="gold">🥇 Or</SelectItem>
                <SelectItem value="diamond">💎 Diamant</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}>
              <SelectTrigger className="w-full sm:w-36">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous</SelectItem>
                <SelectItem value="active">Actifs</SelectItem>
                <SelectItem value="banned">Bannis</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant={showAdvancedFilters ? 'default' : 'outline'}
              size="icon"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className="shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </Button>
            {hasActiveFilters && (
              <Button variant="outline" size="icon" onClick={clearFilters} className="shrink-0">
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* Advanced Filters Panel */}
          <AnimatePresence>
            {showAdvancedFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="p-4 bg-muted/50 rounded-xl space-y-4">
                  <h4 className="font-semibold flex items-center gap-2 text-sm">
                    <SlidersHorizontal className="w-4 h-4" />
                    Filtres avancés
                  </h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* XP Range */}
                    <div className="space-y-2">
                      <Label className="text-xs flex items-center gap-1">
                        <Zap className="w-3 h-3 text-primary" />
                        XP Minimum
                      </Label>
                      <Input
                        type="number"
                        placeholder="0"
                        value={minXp}
                        onChange={(e) => { setMinXp(e.target.value ? parseInt(e.target.value) : ''); setCurrentPage(1); }}
                        className="h-9"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-xs flex items-center gap-1">
                        <Zap className="w-3 h-3 text-primary" />
                        XP Maximum
                      </Label>
                      <Input
                        type="number"
                        placeholder="∞"
                        value={maxXp}
                        onChange={(e) => { setMaxXp(e.target.value ? parseInt(e.target.value) : ''); setCurrentPage(1); }}
                        className="h-9"
                      />
                    </div>
                    
                    {/* Registration Date */}
                    <div className="space-y-2">
                      <Label className="text-xs flex items-center gap-1">
                        <CalendarIcon className="w-3 h-3" />
                        Inscription depuis
                      </Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full h-9 justify-start text-left font-normal">
                            {registrationDateFrom ? format(registrationDateFrom, 'dd/MM/yyyy') : 'Sélectionner...'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={registrationDateFrom}
                            onSelect={(date) => { setRegistrationDateFrom(date); setCurrentPage(1); }}
                            locale={fr}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-xs flex items-center gap-1">
                        <CalendarIcon className="w-3 h-3" />
                        Inscription jusqu'à
                      </Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full h-9 justify-start text-left font-normal">
                            {registrationDateTo ? format(registrationDateTo, 'dd/MM/yyyy') : 'Sélectionner...'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={registrationDateTo}
                            onSelect={(date) => { setRegistrationDateTo(date); setCurrentPage(1); }}
                            locale={fr}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                  
                  {/* Activity Filter */}
                  <div className="space-y-2">
                    <Label className="text-xs flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Dernière activité
                    </Label>
                    <Select value={activityFilter} onValueChange={(v) => { setActivityFilter(v); setCurrentPage(1); }}>
                      <SelectTrigger className="w-full sm:w-60 h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Toutes les activités</SelectItem>
                        <SelectItem value="today">Actif aujourd'hui</SelectItem>
                        <SelectItem value="week">Actif cette semaine</SelectItem>
                        <SelectItem value="month">Actif ce mois</SelectItem>
                        <SelectItem value="inactive">Inactif (+30 jours)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Table */}
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Chargement...</div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>Aucun utilisateur trouvé</p>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="w-16">Rang</TableHead>
                      <TableHead>Utilisateur</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead className="text-right">XP</TableHead>
                      <TableHead className="text-center">Ligue</TableHead>
                      <TableHead className="text-center">Streak</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedUsers.map((user) => {
                      const globalIndex = users?.findIndex(u => u.id === user.id) || 0;
                      const leagueInfo = getLeagueInfo(user.league);
                      
                      return (
                        <TableRow key={user.id} className={`transition-colors ${user.is_banned ? 'opacity-50 bg-destructive/5' : ''}`}>
                          <TableCell>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                              globalIndex === 0 ? 'bg-yellow-500 text-white' :
                              globalIndex === 1 ? 'bg-gray-400 text-white' :
                              globalIndex === 2 ? 'bg-amber-700 text-white' :
                              'bg-muted text-muted-foreground'
                            }`}>
                              {globalIndex + 1}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="w-10 h-10">
                                <AvatarImage src={user.avatar_url || undefined} />
                                <AvatarFallback className="bg-primary/10 text-primary">
                                  {getInitials(user.display_name)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{user.display_name || 'Utilisateur'}</p>
                                <p className="text-xs text-muted-foreground">
                                  {user.friend_code && <span className="mr-2">#{user.friend_code}</span>}
                                  {format(new Date(user.created_at), 'dd/MM/yy')}
                                </p>
                              </div>
                              {user.is_banned && <Badge variant="destructive" className="text-xs">Banni</Badge>}
                            </div>
                          </TableCell>
                          <TableCell>
                            {user.email ? (
                              <div className="flex items-center gap-2">
                                <Mail className="w-3 h-3 text-muted-foreground" />
                                <span className="text-sm truncate max-w-[150px]" title={user.email}>
                                  {user.email}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground italic">Non renseigné</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge className="bg-primary/10 text-primary border-0 font-bold">
                              <Zap className="w-3 h-3 mr-1" />
                              {user.xp_total?.toLocaleString() || 0}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge className={`${leagueInfo.color} text-white border-0`}>
                              {leagueInfo.icon} {leagueInfo.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1 text-orange-500">
                              <Flame className="w-4 h-4" />
                              <span className="font-bold">{user.current_streak || 0}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" onClick={() => setSelectedUserId(user.user_id)} title="Voir détails">
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => setEditingUser(user)} title="Modifier stats">
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={() => handleResetPassword(user.email)}
                                title="Réinitialiser mot de passe"
                                disabled={!user.email}
                              >
                                <KeyRound className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className={user.is_banned ? 'text-primary hover:text-primary' : 'text-destructive hover:text-destructive'}
                                onClick={() => banUser.mutate({ userId: user.user_id, banned: !user.is_banned })}
                                title={user.is_banned ? 'Débannir' : 'Bannir'}
                              >
                                {user.is_banned ? <UserCheck className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4">
                  <p className="text-sm text-muted-foreground">Page {currentPage} sur {totalPages}</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
                      <ChevronLeft className="w-4 h-4 mr-1" />Précédent
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                      Suivant<ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* User Detail Modal */}
      <UserDetailModal userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
      
      {/* Edit User Modal */}
      <EditUserModal user={editingUser} onClose={() => setEditingUser(null)} />
    </div>
  );
}

// User Detail Modal with full history
function UserDetailModal({ userId, onClose }: { userId: string | null; onClose: () => void }) {
  const { data: profile, isLoading: loadingProfile } = useDetailedUserProfile(userId);
  const { data: activities, isLoading: loadingActivities } = useUserActivityHistory(userId);
  const { data: friends, isLoading: loadingFriends } = useUserFriends(userId);

  if (!userId) return null;

  const getLeagueInfo = (league: string | null) => LEAGUE_CONFIG[league || 'bronze'] || LEAGUE_CONFIG.bronze;

  return (
    <Dialog open={!!userId} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Profil Complet de l'Utilisateur</DialogTitle>
        </DialogHeader>
        
        {loadingProfile ? (
          <div className="py-8 text-center text-muted-foreground">Chargement...</div>
        ) : profile && (
          <Tabs defaultValue="overview" className="flex-1 overflow-hidden flex flex-col">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview" className="gap-2">
                <UserCircle className="w-4 h-4" />
                Vue d'ensemble
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-2">
                <History className="w-4 h-4" />
                Historique
              </TabsTrigger>
              <TabsTrigger value="friends" className="gap-2">
                <Users className="w-4 h-4" />
                Amis ({profile.friends_count})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="flex-1 overflow-auto mt-4">
              <div className="space-y-6">
                {/* Avatar & Name */}
                <div className="flex items-center gap-4">
                  <Avatar className="w-20 h-20">
                    <AvatarImage src={profile.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary text-2xl">
                      {profile.display_name?.[0]?.toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="text-xl font-bold">{profile.display_name || 'Utilisateur'}</h3>
                    {profile.friend_code && <p className="text-sm text-muted-foreground">#{profile.friend_code}</p>}
                    <Badge className={`${getLeagueInfo(profile.league).color} text-white mt-2`}>
                      {getLeagueInfo(profile.league).icon} Ligue {getLeagueInfo(profile.league).label}
                    </Badge>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-primary/10 rounded-xl p-4 text-center">
                    <Zap className="w-6 h-6 text-primary mx-auto mb-2" />
                    <p className="text-2xl font-bold text-primary">{profile.xp_total?.toLocaleString() || 0}</p>
                    <p className="text-xs text-muted-foreground">XP Total</p>
                  </div>
                  <div className="bg-orange-500/10 rounded-xl p-4 text-center">
                    <Flame className="w-6 h-6 text-orange-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-orange-500">{profile.current_streak || 0}</p>
                    <p className="text-xs text-muted-foreground">Streak actuel</p>
                  </div>
                  <div className="bg-accent/10 rounded-xl p-4 text-center">
                    <Trophy className="w-6 h-6 text-accent mx-auto mb-2" />
                    <p className="text-2xl font-bold text-accent">{profile.longest_streak || 0}</p>
                    <p className="text-xs text-muted-foreground">Meilleur streak</p>
                  </div>
                  <div className="bg-blue-500/10 rounded-xl p-4 text-center">
                    <BookOpen className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-blue-500">{profile.lessons_completed || 0}</p>
                    <p className="text-xs text-muted-foreground">Leçons</p>
                  </div>
                </div>

                {/* Creation Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-purple-500/10 rounded-xl p-4 text-center">
                    <BookOpen className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-purple-500">{profile.courses_created}</p>
                    <p className="text-xs text-muted-foreground">Cours créés</p>
                  </div>
                  <div className="bg-red-500/10 rounded-xl p-4 text-center">
                    <Heart className="w-6 h-6 text-red-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-red-500">{profile.total_likes_received}</p>
                    <p className="text-xs text-muted-foreground">J'aime reçus</p>
                  </div>
                  <div className="bg-yellow-500/10 rounded-xl p-4 text-center">
                    <Star className="w-6 h-6 text-yellow-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-yellow-500">{profile.total_stars_received.toFixed(1)}</p>
                    <p className="text-xs text-muted-foreground">Étoiles reçues</p>
                  </div>
                  <div className="bg-green-500/10 rounded-xl p-4 text-center">
                    <Swords className="w-6 h-6 text-green-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-green-500">{profile.challenges_won}/{profile.challenges_won + profile.challenges_lost}</p>
                    <p className="text-xs text-muted-foreground">Défis gagnés</p>
                  </div>
                </div>

                {/* Meta Info */}
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4" />
                    Inscrit le {format(new Date(profile.created_at), 'dd MMMM yyyy', { locale: fr })}
                  </div>
                  {profile.last_activity_at && (
                    <div className="flex items-center gap-2">
                      <History className="w-4 h-4" />
                      Dernière activité {format(new Date(profile.last_activity_at), 'dd/MM/yyyy HH:mm', { locale: fr })}
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="history" className="flex-1 overflow-hidden mt-4">
              <ScrollArea className="h-[400px]">
                {loadingActivities ? (
                  <div className="py-8 text-center text-muted-foreground">Chargement...</div>
                ) : activities && activities.length > 0 ? (
                  <div className="space-y-2">
                    {activities.map((activity, index) => (
                      <div key={index} className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          activity.type === 'lesson' ? 'bg-primary/10 text-primary' :
                          activity.type === 'challenge' ? 'bg-orange-500/10 text-orange-500' :
                          'bg-purple-500/10 text-purple-500'
                        }`}>
                          {activity.type === 'lesson' ? <BookOpen className="w-4 h-4" /> :
                           activity.type === 'challenge' ? <Swords className="w-4 h-4" /> :
                           <BookOpen className="w-4 h-4" />}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm">{activity.description}</p>
                          {activity.timestamp && (
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(activity.timestamp), 'dd/MM/yyyy HH:mm', { locale: fr })}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-muted-foreground">Aucune activité</div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="friends" className="flex-1 overflow-hidden mt-4">
              <ScrollArea className="h-[400px]">
                {loadingFriends ? (
                  <div className="py-8 text-center text-muted-foreground">Chargement...</div>
                ) : friends && friends.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3">
                    {friends.map((friend) => (
                      <div key={friend.user_id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={friend.avatar_url || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {friend.display_name?.[0]?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{friend.display_name || 'Utilisateur'}</p>
                          <p className="text-xs text-muted-foreground">{friend.xp_total?.toLocaleString()} XP</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-muted-foreground">Aucun ami</div>
                )}
              </ScrollArea>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Edit User Modal
function EditUserModal({ user, onClose }: { user: UserProfile | null; onClose: () => void }) {
  const updateStats = useUpdateUserStats();
  const [xp, setXp] = useState(user?.xp_total || 0);
  const [streak, setStreak] = useState(user?.current_streak || 0);
  const [lessons, setLessons] = useState(user?.lessons_completed || 0);

  const handleSave = async () => {
    if (!user) return;
    
    await updateStats.mutateAsync({
      userId: user.user_id,
      updates: {
        xp_total: xp,
        current_streak: streak,
        lessons_completed: lessons,
      },
    });
    onClose();
  };

  if (!user) return null;

  return (
    <Dialog open={!!user} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Modifier les statistiques</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="flex items-center gap-4 mb-6">
            <Avatar className="w-12 h-12">
              <AvatarImage src={user.avatar_url || undefined} />
              <AvatarFallback className="bg-primary/10 text-primary">
                {user.display_name?.[0]?.toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{user.display_name || 'Utilisateur'}</p>
              <p className="text-sm text-muted-foreground">#{user.friend_code}</p>
              {user.email && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Mail className="w-3 h-3" />
                  {user.email}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              XP Total
            </Label>
            <Input 
              type="number" 
              value={xp} 
              onChange={(e) => setXp(parseInt(e.target.value) || 0)}
            />
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-500" />
              Streak actuel
            </Label>
            <Input 
              type="number" 
              value={streak} 
              onChange={(e) => setStreak(parseInt(e.target.value) || 0)}
            />
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-500" />
              Leçons terminées
            </Label>
            <Input 
              type="number" 
              value={lessons} 
              onChange={(e) => setLessons(parseInt(e.target.value) || 0)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button onClick={handleSave} disabled={updateStats.isPending}>
            {updateStats.isPending ? 'Sauvegarde...' : 'Sauvegarder'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
