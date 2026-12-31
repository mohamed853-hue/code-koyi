import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useConnectedUsers, useActivityHeatmap, useAdminAlerts } from '../hooks/useAdminData';
import { Activity, Bell, Clock, Users, Zap, Flame, X, AlertTriangle, Trophy, UserPlus } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const ALERT_ICONS = {
  xp_milestone: Zap,
  streak_milestone: Flame,
  suspicious_behavior: AlertTriangle,
  new_user: UserPlus,
};

const ALERT_COLORS = {
  xp_milestone: 'text-primary bg-primary/10',
  streak_milestone: 'text-orange-500 bg-orange-500/10',
  suspicious_behavior: 'text-destructive bg-destructive/10',
  new_user: 'text-blue-500 bg-blue-500/10',
};

export default function RealTimeDashboard() {
  const { data: connectedUsers, isLoading: loadingUsers } = useConnectedUsers();
  const { data: heatmapData, isLoading: loadingHeatmap } = useActivityHeatmap();
  const { alerts, markAsRead } = useAdminAlerts();

  const maxHeatmapValue = Math.max(...(heatmapData?.map(d => d.count) || [1]));

  const getHeatmapColor = (count: number) => {
    const intensity = count / maxHeatmapValue;
    if (intensity === 0) return 'bg-muted';
    if (intensity < 0.25) return 'bg-primary/20';
    if (intensity < 0.5) return 'bg-primary/40';
    if (intensity < 0.75) return 'bg-primary/60';
    return 'bg-primary';
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="shadow-soft bg-gradient-to-br from-primary/5 to-primary/10">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Utilisateurs connectés</p>
                <p className="text-3xl font-bold text-primary">{connectedUsers?.length || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Actifs ces 5 dernières minutes</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                <Users className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-soft bg-gradient-to-br from-orange-500/5 to-orange-500/10">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Alertes actives</p>
                <p className="text-3xl font-bold text-orange-500">{alerts.length}</p>
                <p className="text-xs text-muted-foreground mt-1">Seuils atteints / Comportements</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-orange-500/20 flex items-center justify-center">
                <Bell className="w-6 h-6 text-orange-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-soft bg-gradient-to-br from-accent/5 to-accent/10">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Heure de pointe</p>
                <p className="text-3xl font-bold text-accent">
                  {heatmapData?.reduce((max, curr) => curr.count > max.count ? curr : max, { hour: 0, count: 0, label: '--' }).label || '--'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Plus d'activité</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center">
                <Clock className="w-6 h-6 text-accent" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Connected Users */}
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Utilisateurs en ligne
              <Badge variant="secondary" className="ml-2">{connectedUsers?.length || 0}</Badge>
            </CardTitle>
            <CardDescription>Utilisateurs actifs ces 5 dernières minutes</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingUsers ? (
              <div className="text-center py-8 text-muted-foreground">Chargement...</div>
            ) : connectedUsers && connectedUsers.length > 0 ? (
              <ScrollArea className="h-[300px]">
                <div className="space-y-3">
                  {connectedUsers.map((user) => (
                    <div key={user.user_id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                      <div className="relative">
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={user.avatar_url || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {user.display_name?.[0]?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{user.display_name || 'Utilisateur'}</p>
                        <p className="text-xs text-muted-foreground">
                          Actif {user.last_activity_at && format(new Date(user.last_activity_at), 'HH:mm', { locale: fr })}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs bg-green-500/10 text-green-600 border-green-500/20">
                        En ligne
                      </Badge>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>Aucun utilisateur connecté</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Alerts */}
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-orange-500" />
              Alertes automatiques
              {alerts.length > 0 && (
                <Badge variant="destructive" className="ml-2">{alerts.length}</Badge>
              )}
            </CardTitle>
            <CardDescription>Seuils XP, Streak, Comportements suspects</CardDescription>
          </CardHeader>
          <CardContent>
            {alerts.length > 0 ? (
              <ScrollArea className="h-[300px]">
                <div className="space-y-3">
                  {alerts.map((alert) => {
                    const Icon = ALERT_ICONS[alert.type];
                    const colorClass = ALERT_COLORS[alert.type];
                    
                    return (
                      <div key={alert.id} className="flex items-start gap-3 p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors group">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${colorClass}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">
                            <span className="text-primary">{alert.user_name}</span> {alert.message}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(alert.created_at), 'dd MMM à HH:mm', { locale: fr })}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                          onClick={() => markAsRead(alert.id)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Bell className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>Aucune alerte pour le moment</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Activity Heatmap */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-accent" />
            Heatmap d'activité (7 derniers jours)
          </CardTitle>
          <CardDescription>Heures de pointe d'utilisation de l'application</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingHeatmap ? (
            <div className="text-center py-8 text-muted-foreground">Chargement...</div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Faible</span>
                  <div className="flex gap-1">
                    <div className="w-4 h-4 rounded bg-muted" />
                    <div className="w-4 h-4 rounded bg-primary/20" />
                    <div className="w-4 h-4 rounded bg-primary/40" />
                    <div className="w-4 h-4 rounded bg-primary/60" />
                    <div className="w-4 h-4 rounded bg-primary" />
                  </div>
                  <span className="text-xs text-muted-foreground">Élevé</span>
                </div>
              </div>
              
              <div className="grid grid-cols-12 gap-2">
                {heatmapData?.map((item) => (
                  <div key={item.hour} className="text-center">
                    <div
                      className={`w-full aspect-square rounded-lg ${getHeatmapColor(item.count)} transition-colors hover:ring-2 hover:ring-primary/50`}
                      title={`${item.label}: ${item.count} activités`}
                    />
                    <p className="text-xs text-muted-foreground mt-1">{item.label}</p>
                  </div>
                ))}
              </div>

              {/* Top hours */}
              <div className="flex flex-wrap gap-2 pt-4 border-t">
                {heatmapData?.sort((a, b) => b.count - a.count).slice(0, 3).map((item, index) => (
                  <Badge key={item.hour} variant="secondary" className="gap-1">
                    <Trophy className={`w-3 h-3 ${index === 0 ? 'text-yellow-500' : index === 1 ? 'text-gray-400' : 'text-amber-700'}`} />
                    {item.label}: {item.count} activités
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
