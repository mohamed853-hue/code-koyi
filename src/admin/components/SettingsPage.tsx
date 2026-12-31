import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Settings, Globe, Bell, Shield, Loader2, Check } from 'lucide-react';
import { toast } from 'sonner';

export default function SettingsPage() {
  const [isSaving, setIsSaving] = useState(false);
  const [settings, setSettings] = useState({
    appName: 'Koyi',
    defaultLanguage: 'fr',
    notifyNewUsers: true,
    notifyDailyStats: true,
    notifyErrors: true,
    maintenanceMode: false,
  });

  const handleSave = async () => {
    setIsSaving(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsSaving(false);
    toast.success('Paramètres sauvegardés avec succès');
  };

  return (
    <div className="space-y-6 animate-slide-in max-w-2xl">
      {/* General Settings */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-primary" />
            Paramètres Généraux
          </CardTitle>
          <CardDescription>Configuration de base de l'application</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Nom de l'application</Label>
            <Input
              value={settings.appName}
              onChange={(e) => setSettings({ ...settings, appName: e.target.value })}
            />
          </div>
          
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Globe className="w-4 h-4" />
              Langue par défaut
            </Label>
            <Select
              value={settings.defaultLanguage}
              onValueChange={(value) => setSettings({ ...settings, defaultLanguage: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fr">🇫🇷 Français</SelectItem>
                <SelectItem value="en">🇬🇧 English</SelectItem>
                <SelectItem value="ha">🇳🇪 Haoussa</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-accent" />
            Notifications Admin
          </CardTitle>
          <CardDescription>Choisissez les alertes que vous souhaitez recevoir</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
            <div>
              <p className="font-medium">Nouveaux utilisateurs</p>
              <p className="text-sm text-muted-foreground">Recevoir une alerte pour chaque inscription</p>
            </div>
            <Switch
              checked={settings.notifyNewUsers}
              onCheckedChange={(checked) => setSettings({ ...settings, notifyNewUsers: checked })}
            />
          </div>
          
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
            <div>
              <p className="font-medium">Rapport quotidien</p>
              <p className="text-sm text-muted-foreground">Résumé des statistiques chaque matin</p>
            </div>
            <Switch
              checked={settings.notifyDailyStats}
              onCheckedChange={(checked) => setSettings({ ...settings, notifyDailyStats: checked })}
            />
          </div>
          
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
            <div>
              <p className="font-medium">Alertes d'erreurs</p>
              <p className="text-sm text-muted-foreground">Notification en cas de problème technique</p>
            </div>
            <Switch
              checked={settings.notifyErrors}
              onCheckedChange={(checked) => setSettings({ ...settings, notifyErrors: checked })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Security Settings */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-orange-500" />
            Sécurité
          </CardTitle>
          <CardDescription>Options de sécurité et maintenance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-3 rounded-xl bg-orange-500/10 border border-orange-500/20">
            <div>
              <p className="font-medium text-orange-700">Mode maintenance</p>
              <p className="text-sm text-muted-foreground">Désactiver temporairement l'accès à l'application</p>
            </div>
            <Switch
              checked={settings.maintenanceMode}
              onCheckedChange={(checked) => setSettings({ ...settings, maintenanceMode: checked })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <Button onClick={handleSave} disabled={isSaving} className="w-full gap-2" size="lg">
        {isSaving ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Sauvegarde en cours...
          </>
        ) : (
          <>
            <Check className="w-4 h-4" />
            Sauvegarder les paramètres
          </>
        )}
      </Button>
    </div>
  );
}
