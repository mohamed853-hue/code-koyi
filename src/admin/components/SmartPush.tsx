import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, Sparkles, Play, Pause, Send, Users, Clock, Mail, Zap } from 'lucide-react';
import { toast } from 'sonner';

interface Campaign {
  id: string;
  name: string;
  trigger: string;
  audience: string;
  message: string;
  isActive: boolean;
  sentCount: number;
  openRate: number;
}

const TRIGGERS = [
  { value: 'inactivity_3d', label: 'Inactivité 3 jours' },
  { value: 'inactivity_7d', label: 'Inactivité 7 jours' },
  { value: 'new_course', label: 'Nouveau cours disponible' },
  { value: 'streak_lost', label: 'Série perdue' },
  { value: 'achievement', label: 'Badge débloqué' },
];

const AUDIENCES = [
  { value: 'all', label: 'Tous les utilisateurs' },
  { value: 'beginners', label: 'Débutants' },
  { value: 'intermediate', label: 'Intermédiaires' },
  { value: 'advanced', label: 'Avancés' },
  { value: 'inactive', label: 'Utilisateurs inactifs' },
];

const AI_SUGGESTIONS = [
  "Tu nous manques ! 🥺 Reviens continuer ton aventure en Haoussa. Ta série de 5 jours t'attend !",
  "Hey champion ! 🏆 Nouveau cours dispo : Les salutations Zarma. Prêt à relever le défi ?",
  "Ta flamme s'éteint ! 🔥 Une petite leçon pour garder le rythme ?",
  "Félicitations ! 🎉 Tu as débloqué le badge 'Explorateur'. Continue comme ça !",
];

export default function SmartPush() {
  // Les campagnes sont initialement vides - pas de données fictives
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const [newCampaign, setNewCampaign] = useState({
    name: '',
    trigger: '',
    audience: '',
    message: '',
  });

  const [isGenerating, setIsGenerating] = useState(false);

  const handleMagicAI = async () => {
    setIsGenerating(true);
    // Simulate AI generation
    await new Promise(resolve => setTimeout(resolve, 1000));
    const randomSuggestion = AI_SUGGESTIONS[Math.floor(Math.random() * AI_SUGGESTIONS.length)];
    setNewCampaign({ ...newCampaign, message: randomSuggestion });
    setIsGenerating(false);
    toast.success('Message généré par l\'IA !');
  };

  const handleCreateCampaign = () => {
    if (!newCampaign.name || !newCampaign.trigger || !newCampaign.audience || !newCampaign.message) {
      toast.error('Veuillez remplir tous les champs');
      return;
    }
    
    const campaign: Campaign = {
      id: Date.now().toString(),
      ...newCampaign,
      isActive: false,
      sentCount: 0,
      openRate: 0,
    };
    
    setCampaigns([...campaigns, campaign]);
    setNewCampaign({ name: '', trigger: '', audience: '', message: '' });
    toast.success('Campagne créée avec succès !');
  };

  const toggleCampaign = (id: string) => {
    setCampaigns(campaigns.map(c => 
      c.id === id ? { ...c, isActive: !c.isActive } : c
    ));
    toast.success('Statut de la campagne mis à jour');
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Campaign Creator */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="w-5 h-5 text-primary" />
            Créer une Campagne
          </CardTitle>
          <CardDescription>Configurez des notifications automatiques pour engager vos utilisateurs</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nom de la campagne</Label>
              <Input
                value={newCampaign.name}
                onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
                placeholder="Ex: Rappel quotidien"
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Déclencheur
              </Label>
              <Select
                value={newCampaign.trigger}
                onValueChange={(value) => setNewCampaign({ ...newCampaign, trigger: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choisir un déclencheur" />
                </SelectTrigger>
                <SelectContent>
                  {TRIGGERS.map((trigger) => (
                    <SelectItem key={trigger.value} value={trigger.value}>
                      {trigger.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Audience cible
            </Label>
            <Select
              value={newCampaign.audience}
              onValueChange={(value) => setNewCampaign({ ...newCampaign, audience: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choisir une audience" />
              </SelectTrigger>
              <SelectContent>
                {AUDIENCES.map((audience) => (
                  <SelectItem key={audience.value} value={audience.value}>
                    {audience.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Message</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={handleMagicAI}
                disabled={isGenerating}
                className="gap-2"
              >
                <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                {isGenerating ? 'Génération...' : 'Magic AI'}
              </Button>
            </div>
            <Textarea
              value={newCampaign.message}
              onChange={(e) => setNewCampaign({ ...newCampaign, message: e.target.value })}
              placeholder="Écrivez votre message ou utilisez Magic AI..."
              rows={3}
            />
          </div>

          {/* Preview */}
          {newCampaign.message && (
            <div className="p-4 bg-muted rounded-xl">
              <p className="text-xs text-muted-foreground mb-2">Aperçu notification</p>
              <div className="bg-card rounded-xl p-4 shadow-sm flex items-start gap-3 max-w-sm">
                <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <p className="font-semibold text-sm">Koyi</p>
                  <p className="text-sm text-muted-foreground">{newCampaign.message}</p>
                </div>
              </div>
            </div>
          )}

          <Button onClick={handleCreateCampaign} className="w-full gap-2">
            <Send className="w-4 h-4" />
            Créer la campagne
          </Button>
        </CardContent>
      </Card>

      {/* Active Campaigns */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-accent" />
            Campagnes Actives
          </CardTitle>
          <CardDescription>Gérez vos campagnes de notifications</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {campaigns.map((campaign) => (
              <div
                key={campaign.id}
                className={`p-4 rounded-2xl border transition-all ${
                  campaign.isActive ? 'border-primary/30 bg-primary/5' : 'border-border'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold">{campaign.name}</h3>
                      <Badge variant={campaign.isActive ? 'default' : 'secondary'}>
                        {campaign.isActive ? 'Active' : 'Pause'}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{campaign.message}</p>
                    <div className="flex flex-wrap gap-4 text-sm">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <span>{TRIGGERS.find(t => t.value === campaign.trigger)?.label}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4 text-muted-foreground" />
                        <span>{AUDIENCES.find(a => a.value === campaign.audience)?.label}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                        <span>{campaign.sentCount.toLocaleString()} envoyés</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Zap className="w-4 h-4 text-primary" />
                        <span className="font-semibold text-primary">{campaign.openRate}% ouverture</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={campaign.isActive}
                      onCheckedChange={() => toggleCampaign(campaign.id)}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className={campaign.isActive ? 'text-orange-500' : 'text-primary'}
                    >
                      {campaign.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
