import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, Volume2, CheckCircle, AlertCircle, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface MicrophoneTestProps {
  onDeviceSelect?: (deviceId: string) => void;
  selectedDeviceId?: string;
  compact?: boolean;
}

export function MicrophoneTest({ onDeviceSelect, selectedDeviceId, compact = false }: MicrophoneTestProps) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [currentDeviceId, setCurrentDeviceId] = useState<string>(selectedDeviceId || '');
  const [isTesting, setIsTesting] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Fetch available audio input devices
  const fetchDevices = useCallback(async () => {
    try {
      // Request permission first to get device labels
      const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      tempStream.getTracks().forEach(track => track.stop());
      
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = allDevices.filter(device => device.kind === 'audioinput');
      setDevices(audioInputs);
      setHasPermission(true);
      
      // Set default device if not already set
      if (!currentDeviceId && audioInputs.length > 0) {
        setCurrentDeviceId(audioInputs[0].deviceId);
      }
    } catch (err: any) {
      console.error('Error fetching devices:', err);
      setHasPermission(false);
      if (err.name === 'NotAllowedError') {
        setError('Permission micro refusée');
      } else {
        setError('Impossible d\'accéder aux périphériques audio');
      }
    }
  }, [currentDeviceId]);

  useEffect(() => {
    fetchDevices();
    
    // Listen for device changes
    navigator.mediaDevices.addEventListener('devicechange', fetchDevices);
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', fetchDevices);
      stopTesting();
    };
  }, [fetchDevices]);

  const startTesting = async () => {
    try {
      setError(null);
      
      // Stop any existing stream
      stopTesting();
      
      const constraints: MediaStreamConstraints = {
        audio: currentDeviceId ? { deviceId: { exact: currentDeviceId } } : true
      };
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      
      // Create audio context and analyser
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioContext;
      
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      analyserRef.current = analyser;
      
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      
      setIsTesting(true);
      
      // Start level monitoring
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      
      const updateLevel = () => {
        if (!analyserRef.current) return;
        
        analyserRef.current.getByteFrequencyData(dataArray);
        
        // Calculate RMS level
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i] * dataArray[i];
        }
        const rms = Math.sqrt(sum / dataArray.length);
        const level = Math.min(100, (rms / 128) * 100);
        
        setAudioLevel(level);
        animationRef.current = requestAnimationFrame(updateLevel);
      };
      
      updateLevel();
    } catch (err: any) {
      console.error('Error starting mic test:', err);
      setError(err.name === 'NotAllowedError' 
        ? 'Permission micro refusée' 
        : 'Erreur d\'accès au micro');
      setIsTesting(false);
    }
  };

  const stopTesting = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    
    analyserRef.current = null;
    setIsTesting(false);
    setAudioLevel(0);
  };

  const handleDeviceChange = (deviceId: string) => {
    setCurrentDeviceId(deviceId);
    onDeviceSelect?.(deviceId);
    
    // Restart testing with new device if currently testing
    if (isTesting) {
      stopTesting();
      setTimeout(() => startTesting(), 100);
    }
  };

  const getLevelColor = () => {
    if (audioLevel < 10) return 'bg-muted';
    if (audioLevel < 30) return 'bg-yellow-500';
    if (audioLevel < 70) return 'bg-primary';
    return 'bg-green-500';
  };

  const getLevelStatus = () => {
    if (!isTesting) return null;
    if (audioLevel < 5) return { text: 'Aucun son détecté', icon: AlertCircle, color: 'text-destructive' };
    if (audioLevel < 20) return { text: 'Son faible', icon: Volume2, color: 'text-yellow-500' };
    return { text: 'Micro OK !', icon: CheckCircle, color: 'text-green-500' };
  };

  const status = getLevelStatus();

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={isTesting ? stopTesting : startTesting}
          className={cn(
            "gap-2",
            isTesting && "border-primary text-primary"
          )}
        >
          {isTesting ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          {isTesting ? 'Stop' : 'Test'}
        </Button>
        
        {isTesting && (
          <div className="flex items-center gap-2">
            {/* Mini VU meter */}
            <div className="flex items-end gap-0.5 h-5">
              {[...Array(10)].map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "w-1 rounded-full transition-all duration-75",
                    audioLevel > i * 10 ? getLevelColor() : 'bg-muted'
                  )}
                  style={{ height: `${Math.min(20, 8 + i * 1.2)}px` }}
                />
              ))}
            </div>
            {status && (
              <status.icon className={cn("w-4 h-4", status.color)} />
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 bg-muted/30 rounded-xl border border-border">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings2 className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Test du microphone</span>
        </div>
        {hasPermission === false && (
          <Button variant="link" size="sm" onClick={fetchDevices}>
            Réessayer
          </Button>
        )}
      </div>

      {/* Device selector */}
      {devices.length > 0 && (
        <div className="space-y-2">
          <label className="text-xs text-muted-foreground">Périphérique audio</label>
          <Select value={currentDeviceId} onValueChange={handleDeviceChange}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Sélectionner un micro" />
            </SelectTrigger>
            <SelectContent>
              {devices.map((device) => (
                <SelectItem key={device.deviceId} value={device.deviceId}>
                  {device.label || `Microphone ${devices.indexOf(device) + 1}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* VU Meter */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Niveau audio</span>
          {status && (
            <div className={cn("flex items-center gap-1 text-xs", status.color)}>
              <status.icon className="w-3 h-3" />
              <span>{status.text}</span>
            </div>
          )}
        </div>
        
        {/* Main VU meter bar */}
        <div className="h-4 bg-muted rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full transition-all duration-75 rounded-full",
              getLevelColor()
            )}
            style={{ width: `${audioLevel}%` }}
          />
        </div>
        
        {/* Segmented meter */}
        <div className="flex items-center gap-1">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className={cn(
                "flex-1 h-2 rounded-sm transition-all duration-75",
                audioLevel > i * 5 
                  ? i < 6 ? 'bg-yellow-500' : i < 14 ? 'bg-primary' : 'bg-green-500'
                  : 'bg-muted'
              )}
            />
          ))}
        </div>
      </div>

      {/* Error display */}
      {error && (
        <div className="flex items-center gap-2 text-sm text-destructive">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Test button */}
      <Button
        type="button"
        onClick={isTesting ? stopTesting : startTesting}
        variant={isTesting ? "destructive" : "default"}
        className="w-full gap-2"
      >
        {isTesting ? (
          <>
            <MicOff className="w-4 h-4" />
            Arrêter le test
          </>
        ) : (
          <>
            <Mic className="w-4 h-4" />
            Tester le micro
          </>
        )}
      </Button>

      {/* Help text */}
      <p className="text-xs text-muted-foreground text-center">
        {isTesting 
          ? 'Parlez dans le micro pour voir le niveau audio'
          : 'Testez votre micro avant d\'enregistrer'}
      </p>
    </div>
  );
}
