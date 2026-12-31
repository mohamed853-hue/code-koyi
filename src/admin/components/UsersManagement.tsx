import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useUsers, useBanUser, UserProfile } from '@/hooks/useUsers';
import { Users, Crown, Eye, Ban, UserCheck, Zap, Flame, Trophy, Calendar, Search, ChevronLeft, ChevronRight, Filter, X } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const LEAGUE_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  bronze: { label: 'Bronze', color: 'bg-amber-700', icon: '🥉' },
  silver: { label: 'Argent', color: 'bg-gray-400', icon: '🥈' },
  gold: { label: 'Or', color: 'bg-yellow-500', icon: '🥇' },
  diamond: { label: 'Diamant', color: 'bg-cyan-400', icon: '💎' },
};

const ITEMS_PER_PAGE = 10;

export default function UsersManagement() {
  const { data: users, isLoading } = useUsers();
  const banUser = useBanUser();
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  
  // Search and filters
  const [searchQuery, setSearchQuery] = useState('');
  const [leagueFilter, setLeagueFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Filter and search logic
  const filteredUsers = useMemo(() => {
    if (!users) return [];
    
    return users.filter(user => {
      // Search filter
      const matchesSearch = searchQuery === '' || 
        user.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.friend_code?.toLowerCase().includes(searchQuery.toLowerCase());
      
      // League filter
      const matchesLeague = leagueFilter === 'all' || user.league === leagueFilter;
      
      // Status filter
      const matchesStatus = statusFilter === 'all' || 
        (statusFilter === 'banned' && user.is_banned) ||
        (statusFilter === 'active' && !user.is_banned);
      
      return matchesSearch && matchesLeague && matchesStatus;
    });
  }, [users, searchQuery, leagueFilter, statusFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredUsers.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredUsers, currentPage]);

  // Reset page when filters change
  const handleFilterChange = () => {
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setLeagueFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const hasActiveFilters = searchQuery !== '' || leagueFilter !== 'all' || statusFilter !== 'all';

  const getLeagueInfo = (league: string | null) => {
    return LEAGUE_CONFIG[league || 'bronze'] || LEAGUE_CONFIG.bronze;
  };

  const getInitials = (name: string | null) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <div className="space-y-6 animate-slide-in">
      <Card className="shadow-soft">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-yellow-500" />
                Gestion des Utilisateurs
              </CardTitle>
              <CardDescription>
                {filteredUsers.length} utilisateur{filteredUsers.length > 1 ? 's' : ''} 
                {hasActiveFilters && ` (filtrés sur ${users?.length || 0})`}
              </CardDescription>
            </div>
            
            {/* Stats rapides */}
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
          {/* Search and Filters Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher par nom ou code ami..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  handleFilterChange();
                }}
                className="pl-10"
              />
            </div>
            
            {/* League Filter */}
            <Select 
              value={leagueFilter} 
              onValueChange={(value) => {
                setLeagueFilter(value);
                handleFilterChange();
              }}
            >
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
            
            {/* Status Filter */}
            <Select 
              value={statusFilter} 
              onValueChange={(value) => {
                setStatusFilter(value);
                handleFilterChange();
              }}
            >
              <SelectTrigger className="w-full sm:w-36">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous</SelectItem>
                <SelectItem value="active">Actifs</SelectItem>
                <SelectItem value="banned">Bannis</SelectItem>
              </SelectContent>
            </Select>
            
            {/* Clear Filters */}
            {hasActiveFilters && (
              <Button 
                variant="outline" 
                size="icon"
                onClick={clearFilters}
                className="shrink-0"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* Table */}
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Chargement...</div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>Aucun utilisateur trouvé</p>
              {hasActiveFilters && (
                <Button variant="link" onClick={clearFilters} className="mt-2">
                  Effacer les filtres
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="w-16">Rang</TableHead>
                      <TableHead>Utilisateur</TableHead>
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
                      const isTopThree = globalIndex < 3;
                      
                      return (
                        <TableRow
                          key={user.id}
                          className={`transition-colors ${user.is_banned ? 'opacity-50 bg-destructive/5' : ''} ${isTopThree ? 'bg-primary/5' : ''}`}
                        >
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
                                  {user.lessons_completed} leçons
                                </p>
                              </div>
                              {user.is_banned && (
                                <Badge variant="destructive" className="text-xs">Banni</Badge>
                              )}
                            </div>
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
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setSelectedUser(user)}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className={user.is_banned ? 'text-primary hover:text-primary' : 'text-destructive hover:text-destructive'}
                                onClick={() => banUser.mutate({ userId: user.user_id, banned: !user.is_banned })}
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
                  <p className="text-sm text-muted-foreground">
                    Page {currentPage} sur {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="w-4 h-4 mr-1" />
                      Précédent
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Suivant
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* User Detail Dialog */}
      <Dialog open={!!selectedUser} onOpenChange={() => setSelectedUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Profil Utilisateur</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-6">
              {/* Avatar & Name */}
              <div className="flex flex-col items-center text-center">
                <Avatar className="w-24 h-24 mb-4">
                  <AvatarImage src={selectedUser.avatar_url || undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary text-2xl">
                    {getInitials(selectedUser.display_name)}
                  </AvatarFallback>
                </Avatar>
                <h3 className="text-xl font-bold">{selectedUser.display_name || 'Utilisateur'}</h3>
                {selectedUser.friend_code && (
                  <p className="text-sm text-muted-foreground">#{selectedUser.friend_code}</p>
                )}
                <Badge className={`${getLeagueInfo(selectedUser.league).color} text-white mt-2`}>
                  {getLeagueInfo(selectedUser.league).icon} Ligue {getLeagueInfo(selectedUser.league).label}
                </Badge>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-primary/10 rounded-xl p-4 text-center">
                  <Zap className="w-6 h-6 text-primary mx-auto mb-2" />
                  <p className="text-2xl font-bold text-primary">{selectedUser.xp_total?.toLocaleString() || 0}</p>
                  <p className="text-xs text-muted-foreground">XP Total</p>
                </div>
                <div className="bg-orange-500/10 rounded-xl p-4 text-center">
                  <Flame className="w-6 h-6 text-orange-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-orange-500">{selectedUser.current_streak || 0}</p>
                  <p className="text-xs text-muted-foreground">Streak actuel</p>
                </div>
                <div className="bg-accent/10 rounded-xl p-4 text-center">
                  <Trophy className="w-6 h-6 text-accent mx-auto mb-2" />
                  <p className="text-2xl font-bold text-accent">{selectedUser.longest_streak || 0}</p>
                  <p className="text-xs text-muted-foreground">Meilleur streak</p>
                </div>
                <div className="bg-blue-500/10 rounded-xl p-4 text-center">
                  <Users className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-blue-500">{selectedUser.lessons_completed || 0}</p>
                  <p className="text-xs text-muted-foreground">Leçons</p>
                </div>
              </div>

              {/* Activity */}
              <div className="text-sm text-muted-foreground flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>
                  Inscrit le {format(new Date(selectedUser.created_at), 'dd MMMM yyyy', { locale: fr })}
                </span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
