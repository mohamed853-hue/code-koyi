import { useState, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const { toast } = useToast();

  const getSupportedMimeType = () => {
    // Priorité : MP4/AAC (meilleure compatibilité Safari/iOS), puis WebM/Opus (Chrome/Firefox)
    const audioEl = document.createElement('audio');
    
    // Ordre de priorité : MP4 d'abord pour compatibilité universelle
    const candidates = [
      'audio/mp4',           // Meilleur pour Safari/iOS
      'audio/aac',           // Alternative AAC
      'audio/webm;codecs=opus', // Chrome/Firefox/Edge
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/ogg',
    ];

    const canPlay = (type: string) => {
      const result = audioEl.canPlayType(type);
      return result === 'probably' || result === 'maybe';
    };

    // Chercher un format qui peut être enregistré ET lu
    for (const type of candidates) {
      if (MediaRecorder.isTypeSupported(type) && canPlay(type)) {
        console.log(`🎙️ Format audio sélectionné: ${type}`);
        return type;
      }
    }

    // Fallback : juste enregistrable
    for (const type of candidates) {
      if (MediaRecorder.isTypeSupported(type)) {
        console.warn(`⚠️ Format audio (enregistrement seul): ${type} - Lecture Safari non garantie`);
        return type;
      }
    }

    console.warn('⚠️ Utilisation du format par défaut: audio/webm');
    return 'audio/webm';
  };

  const startRecording = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast({
          title: 'Erreur',
          description: 'Votre navigateur ne supporte pas l\'enregistrement audio.',
          variant: 'destructive',
        });
        return;
      }

      // Use default audio constraints for maximum compatibility (some devices record silence with aggressive processing)
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getAudioTracks().forEach(t => (t.enabled = true));
      
      streamRef.current = stream;
      const mimeType = getSupportedMimeType();
      
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        if (chunksRef.current.length > 0) {
          const blob = new Blob(chunksRef.current, { type: mimeType });
          setAudioBlob(blob);
          const url = URL.createObjectURL(blob);
          setAudioUrl(url);
        }
        
        // Stop all tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }
      };

      mediaRecorder.onerror = (e) => {
        console.error('MediaRecorder error:', e);
        toast({
          title: 'Erreur d\'enregistrement',
          description: 'Une erreur est survenue pendant l\'enregistrement.',
          variant: 'destructive',
        });
      };

      // Start without timeslice for better compatibility
      mediaRecorder.start();
      setIsRecording(true);
      
      toast({
        title: '🎙️ Enregistrement...',
        description: 'Parlez maintenant.',
      });
    } catch (error: any) {
      console.error('Recording error:', error);
      if (error.name === 'NotAllowedError') {
        toast({
          title: 'Permission refusée',
          description: 'Veuillez autoriser l\'accès au microphone.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Erreur',
          description: 'Impossible d\'accéder au microphone: ' + error.message,
          variant: 'destructive',
        });
      }
    }
  }, [toast]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      try {
        // Some browsers need requestData() to flush the last chunk
        if (mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.requestData();
        }
      } catch (e) {
        // ignore
      }

      mediaRecorderRef.current.stop();
      setIsRecording(false);

      toast({
        title: '✅ Enregistrement terminé',
        description: 'Vous pouvez écouter ou uploader l\'audio.',
      });
    }
  }, [isRecording, toast]);

  const uploadAudio = useCallback(async (fileName?: string): Promise<string | null> => {
    if (!audioBlob) {
      toast({
        title: 'Erreur',
        description: 'Aucun audio à uploader.',
        variant: 'destructive',
      });
      return null;
    }

    setIsUploading(true);
    
    try {
      const extension = audioBlob.type.includes('mp4')
        ? 'mp4'
        : audioBlob.type.includes('ogg')
          ? 'ogg'
          : 'webm';
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error('Vous devez être connecté pour envoyer un audio.');

      const requestedName = fileName?.split(/[\\/]/).pop();
      const finalFileName = requestedName || `audio_${Date.now()}.${extension}`;
      const filePath = `${user.id}/${finalFileName}`;
      
      const { data, error } = await supabase.storage
        .from('audio-files')
        .upload(filePath, audioBlob, {
          contentType: audioBlob.type,
          upsert: true,
        });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('audio-files')
        .getPublicUrl(data.path);

      toast({
        title: '✅ Upload réussi',
        description: 'L\'audio a été enregistré.',
      });

      return publicUrl;
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: 'Erreur d\'upload',
        description: error instanceof Error ? error.message : 'Erreur inconnue',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsUploading(false);
    }
  }, [audioBlob, toast]);

  const clearRecording = useCallback(() => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl(null);
    chunksRef.current = [];
  }, [audioUrl]);

  return {
    isRecording,
    audioBlob,
    audioUrl,
    isUploading,
    startRecording,
    stopRecording,
    uploadAudio,
    clearRecording,
  };
}
