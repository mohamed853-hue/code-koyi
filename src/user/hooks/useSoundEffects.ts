import { useCallback, useRef } from 'react';

// Pre-create audio context for better performance
const createAudioContext = () => {
  if (typeof window !== 'undefined') {
    return new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return null;
};

// Vibration patterns
const vibrateDevice = (pattern: number | number[]) => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(pattern);
  }
};

export function useSoundEffects() {
  const audioContextRef = useRef<AudioContext | null>(null);

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = createAudioContext();
    }
    return audioContextRef.current;
  }, []);

  const playCorrectSound = useCallback(() => {
    // Vibrate on mobile - short pleasant pulse
    vibrateDevice([50, 30, 50]);
    
    const audioContext = getAudioContext();
    if (!audioContext) return;

    // Resume audio context if suspended (browser policy)
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    // Create a pleasant "ding" sound
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // Pleasant high-pitched ding
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime); // A5
    oscillator.frequency.setValueAtTime(1320, audioContext.currentTime + 0.1); // E6
    
    oscillator.type = 'sine';
    
    // Quick fade in and out
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + 0.05);
    gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + 0.3);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
  }, [getAudioContext]);

  const playErrorSound = useCallback(() => {
    // Vibrate on mobile - longer buzz for error
    vibrateDevice([100, 50, 100]);
    
    const audioContext = getAudioContext();
    if (!audioContext) return;

    // Resume audio context if suspended (browser policy)
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    // Create a "buzzer" error sound
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // Lower pitched buzzer
    oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
    oscillator.frequency.setValueAtTime(150, audioContext.currentTime + 0.1);
    
    oscillator.type = 'sawtooth'; // Harsher sound for error
    
    // Quick buzz
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.2, audioContext.currentTime + 0.02);
    gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + 0.25);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.25);
  }, [getAudioContext]);

  const playSuccessSound = useCallback(() => {
    // Vibrate on mobile - celebratory pattern
    vibrateDevice([100, 50, 100, 50, 200]);
    
    const audioContext = getAudioContext();
    if (!audioContext) return;

    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    // Victory fanfare - multiple notes
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    
    notes.forEach((freq, i) => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.setValueAtTime(freq, audioContext.currentTime + i * 0.15);
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0, audioContext.currentTime + i * 0.15);
      gainNode.gain.linearRampToValueAtTime(0.2, audioContext.currentTime + i * 0.15 + 0.05);
      gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + i * 0.15 + 0.3);

      oscillator.start(audioContext.currentTime + i * 0.15);
      oscillator.stop(audioContext.currentTime + i * 0.15 + 0.3);
    });
  }, [getAudioContext]);

  const playVraiSound = useCallback(() => {
    // Vibrate on mobile - cheerful pattern
    vibrateDevice([30, 20, 30, 20, 50]);
    
    const audioContext = getAudioContext();
    if (!audioContext) return;

    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    // Bright ascending "ding" for Vrai
    const notes = [659.25, 880]; // E5 to A5 - uplifting
    
    notes.forEach((freq, i) => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.setValueAtTime(freq, audioContext.currentTime + i * 0.1);
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0, audioContext.currentTime + i * 0.1);
      gainNode.gain.linearRampToValueAtTime(0.35, audioContext.currentTime + i * 0.1 + 0.03);
      gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + i * 0.1 + 0.25);

      oscillator.start(audioContext.currentTime + i * 0.1);
      oscillator.stop(audioContext.currentTime + i * 0.1 + 0.25);
    });
  }, [getAudioContext]);

  const playFauxSound = useCallback(() => {
    // Vibrate on mobile - soft double tap
    vibrateDevice([40, 30, 40]);
    
    const audioContext = getAudioContext();
    if (!audioContext) return;

    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    // Soft descending "buzz" for Faux - not harsh
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // Soft low tone descending
    oscillator.frequency.setValueAtTime(330, audioContext.currentTime); // E4
    oscillator.frequency.linearRampToValueAtTime(220, audioContext.currentTime + 0.15); // A3
    
    oscillator.type = 'triangle'; // Softer than sawtooth

    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.2, audioContext.currentTime + 0.02);
    gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + 0.2);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.2);
  }, [getAudioContext]);

  return {
    playCorrectSound,
    playErrorSound,
    playSuccessSound,
    playVraiSound,
    playFauxSound,
  };
}
