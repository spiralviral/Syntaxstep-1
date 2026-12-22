import { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import { SyntaxstepAudioEngine } from '../audio/engine';
import { DEFAULT_TRACK_SETTINGS, SyntaxstepTrackPlayer } from '../audio/trackPlayer';
import {
  AudioSourceMode,
  StudioPatch,
  TrackAnalysis,
  TrackReactiveSettings,
} from '../types';

export interface UseTrackControllerArgs {
  engineRef: MutableRefObject<SyntaxstepAudioEngine | null>;
  setIsPlaying: (v: boolean) => void;
  onSyncPatchBpm: (bpm: number) => void;
}

export function useTrackController({
  engineRef,
  setIsPlaying,
  onSyncPatchBpm,
}: UseTrackControllerArgs) {
  const [sourceMode, setSourceMode] = useState<AudioSourceMode>('synth');
  const [trackAnalysis, setTrackAnalysis] = useState<TrackAnalysis | null>(null);
  const [trackSettings, setTrackSettings] = useState<TrackReactiveSettings>({
    ...DEFAULT_TRACK_SETTINGS,
  });
  const [isTrackPlaying, setIsTrackPlaying] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisStage, setAnalysisStage] = useState('');
  const [trackError, setTrackError] = useState<string | null>(null);

  const trackPlayerRef = useRef<SyntaxstepTrackPlayer | null>(null);
  if (!trackPlayerRef.current && engineRef.current) {
    trackPlayerRef.current = new SyntaxstepTrackPlayer(engineRef.current);
  }

  const sourceModeRef = useRef(sourceMode);
  sourceModeRef.current = sourceMode;

  useEffect(() => {
    trackPlayerRef.current?.setOnEnded(() => {
      setIsTrackPlaying(false);
      if (sourceModeRef.current === 'track') setIsPlaying(false);
    });
    return () => {
      trackPlayerRef.current?.dispose();
    };
  }, [setIsPlaying]);

  const togglePlay = useCallback(() => {
    const engine = engineRef.current!;
    const tp = trackPlayerRef.current!;
    if (sourceMode === 'track') {
      if (tp.getIsPlaying()) {
        tp.pause();
        setIsTrackPlaying(false);
        setIsPlaying(false);
      } else if (tp.hasTrack()) {
        engine.stop();
        tp.play();
        setIsTrackPlaying(true);
        setIsPlaying(true);
      }
      return;
    }
    if (sourceMode === 'hybrid') {
      const active = engine.getIsPlaying() || tp.getIsPlaying();
      if (active) {
        engine.stop();
        tp.pause();
        setIsTrackPlaying(false);
        setIsPlaying(false);
      } else {
        engine.start();
        if (tp.hasTrack()) {
          tp.play();
          setIsTrackPlaying(true);
        }
        setIsPlaying(true);
      }
      return;
    }
    if (engine.getIsPlaying()) {
      engine.stop();
      setIsPlaying(false);
    } else {
      engine.start();
      setIsPlaying(true);
    }
  }, [engineRef, setIsPlaying, sourceMode]);

  const startAudioForExport = useCallback(() => {
    const engine = engineRef.current!;
    const tp = trackPlayerRef.current!;
    if (sourceMode === 'track' && tp.hasTrack()) {
      if (engine.getIsPlaying()) engine.stop();
      if (!tp.getIsPlaying()) {
        tp.play(0);
        setIsTrackPlaying(true);
      }
      setIsPlaying(true);
    } else if (sourceMode === 'hybrid') {
      if (!engine.getIsPlaying()) engine.start(true);
      if (tp.hasTrack() && !tp.getIsPlaying()) {
        tp.play(0);
        setIsTrackPlaying(true);
      }
      setIsPlaying(true);
    } else {
      if (tp.getIsPlaying()) {
        tp.pause();
        setIsTrackPlaying(false);
      }
      if (!engine.getIsPlaying()) engine.start(true);
      setIsPlaying(true);
    }
  }, [engineRef, setIsPlaying, sourceMode]);

  const handleSourceModeChange = useCallback(
    (next: AudioSourceMode) => {
      const engine = engineRef.current!;
      const tp = trackPlayerRef.current!;
      setSourceMode(next);
      if (next === 'synth') {
        tp.pause();
        setIsTrackPlaying(false);
        setIsPlaying(engine.getIsPlaying());
      } else if (next === 'track' && tp.hasTrack()) {
        engine.stop();
        if (engine.getIsPlaying() || tp.getIsPlaying()) {
          tp.play();
          setIsTrackPlaying(true);
          setIsPlaying(true);
        } else {
          setIsPlaying(false);
        }
      }
    },
    [engineRef, setIsPlaying]
  );

  const handleUploadFile = useCallback(
    async (file: File) => {
      setTrackError(null);
      setIsAnalyzing(true);
      setAnalysisProgress(4);
      setAnalysisStage('Reading audio file');
      try {
        const result = await trackPlayerRef.current!.loadFile(file, (pct, stage) => {
          setAnalysisProgress(pct);
          setAnalysisStage(stage);
        });
        setTrackAnalysis(result);
        setSourceMode('track');
        engineRef.current?.stop();
        trackPlayerRef.current!.play(0);
        setIsTrackPlaying(true);
        setIsPlaying(true);
        onSyncPatchBpm(Math.round(result.bpm));
      } catch {
        setTrackError('Could not decode this audio file. Try MP3, WAV, OGG, FLAC, or M4A.');
      } finally {
        setIsAnalyzing(false);
      }
    },
    [engineRef, onSyncPatchBpm, setIsPlaying]
  );

  const handleClearTrack = useCallback(() => {
    trackPlayerRef.current?.clear();
    setTrackAnalysis(null);
    setIsTrackPlaying(false);
    setTrackError(null);
    if (sourceMode === 'track' || sourceMode === 'hybrid') {
      setSourceMode('synth');
      setIsPlaying(engineRef.current?.getIsPlaying() ?? false);
    }
  }, [engineRef, setIsPlaying, sourceMode]);

  const handleToggleTrackPlay = useCallback(() => {
    const tp = trackPlayerRef.current!;
    if (!tp.hasTrack()) return;
    if (tp.getIsPlaying()) {
      tp.pause();
      setIsTrackPlaying(false);
      if (sourceMode === 'track') setIsPlaying(false);
    } else {
      if (sourceMode === 'track') engineRef.current?.stop();
      tp.play();
      setIsTrackPlaying(true);
      setIsPlaying(true);
    }
  }, [engineRef, setIsPlaying, sourceMode]);

  const handleStopTrack = useCallback(() => {
    trackPlayerRef.current?.stop();
    setIsTrackPlaying(false);
    if (sourceMode === 'track') setIsPlaying(false);
  }, [setIsPlaying, sourceMode]);

  const handleUpdateTrackSettings = useCallback((next: Partial<TrackReactiveSettings>) => {
    setTrackSettings((prev) => {
      const merged = { ...prev, ...next };
      trackPlayerRef.current?.updateSettings(next);
      return merged;
    });
  }, []);

  const handleSeekTrack = useCallback((sec: number) => {
    trackPlayerRef.current?.seek(sec);
  }, []);

  return {
    trackPlayerRef,
    sourceMode,
    trackAnalysis,
    trackSettings,
    isTrackPlaying,
    isAnalyzing,
    analysisProgress,
    analysisStage,
    trackError,
    togglePlay,
    startAudioForExport,
    handleSourceModeChange,
    handleUploadFile,
    handleClearTrack,
    handleToggleTrackPlay,
    handleStopTrack,
    handleUpdateTrackSettings,
    handleSeekTrack,
  };
}

export type PatchBpmUpdater = (bpm: StudioPatch['bpm']) => void;
