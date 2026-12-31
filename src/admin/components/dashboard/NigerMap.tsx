import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Loader2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface Hotspot {
  name: string;
  x: number;
  y: number;
  users: number;
}

// Positions géographiques des villes du Niger (statiques)
const CITY_POSITIONS: Record<string, { x: number; y: number }> = {
  'Niamey': { x: 25, y: 75 },
  'Zinder': { x: 65, y: 60 },
  'Maradi': { x: 50, y: 70 },
  'Agadez': { x: 55, y: 25 },
  'Tahoua': { x: 40, y: 50 },
};

export default function NigerMap() {
  // Pour l'instant, on affiche le nombre total d'utilisateurs par région
  // Dans une vraie implémentation, on ajouterait une colonne "region" dans user_profiles
  const { data: totalUsers, isLoading } = useQuery({
    queryKey: ['total-users-map'],
    queryFn: async () => {
      const { count } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });
      return count || 0;
    },
  });

  // Afficher les villes sans données utilisateurs fictives
  const cities = Object.entries(CITY_POSITIONS).map(([name, pos]) => ({
    name,
    ...pos,
  }));

  return (
    <Card className="bento-item-small animate-fade-in" style={{ animationDelay: '0.3s' }}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" />
          Carte du Niger
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative w-full h-[200px] bg-gradient-to-br from-primary/5 to-accent/5 rounded-2xl overflow-hidden">
          {/* Stylized Niger outline */}
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full opacity-20"
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="0.5"
          >
            <path d="M15,80 Q20,85 30,80 L40,75 Q50,70 60,72 L75,68 Q85,60 80,45 L70,25 Q60,15 45,20 L30,30 Q20,40 15,55 Z" />
          </svg>
          
          {/* Cities */}
          {cities.map((city, index) => (
            <div
              key={city.name}
              className="absolute group cursor-pointer"
              style={{ left: `${city.x}%`, top: `${city.y}%`, transform: 'translate(-50%, -50%)' }}
            >
              {/* Pulse effect */}
              <div 
                className="absolute w-4 h-4 rounded-full bg-primary/40 animate-pulse-soft"
                style={{ animationDelay: `${index * 0.3}s` }}
              />
              <div 
                className="absolute w-4 h-4 rounded-full bg-primary/20 hotspot"
                style={{ animationDelay: `${index * 0.5}s` }}
              />
              
              {/* Dot */}
              <div className="relative w-3 h-3 rounded-full bg-primary shadow-lg shadow-primary/30" />
              
              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-soft whitespace-nowrap">
                  <p className="text-sm font-medium">{city.name}</p>
                </div>
              </div>
            </div>
          ))}

          {/* Total users indicator */}
          <div className="absolute bottom-2 right-2 bg-card/90 backdrop-blur-sm rounded-lg px-3 py-1.5 shadow-sm">
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
            ) : (
              <p className="text-xs font-medium">
                <span className="text-primary">{totalUsers}</span> utilisateurs total
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
