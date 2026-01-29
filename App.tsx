
import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { AppStatus, Composition, MixerState, MixerTrackSettings, EffectsState, SavedComposition } from './types';
import { composeMusic } from './services/geminiService';
import { Visualizer } from './components/Visualizer';
import { MusicEngine, MusicEngineHandle } from './components/MusicEngine';

const DEFAULT_TRACK_SETTINGS: MixerTrackSettings = {
  volume: -6,
  pan: 0,
  muted: false,
  soloed: false,
  detune: 0
};

const DEFAULT_EFFECTS: EffectsState = {
  reverb: {
    enabled: true,
    wet: 0.3,
    decay: 2.5
  },
  delay: {
    enabled: true,
    wet: 0.2,
    feedback: 0.4,
    delayTime: "8n"
  }
};

const STORAGE_KEY = 'sonic_architect_library';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [prompt, setPrompt] = useState<string>('Futuristic Cyberpunk Techno at 125 BPM');
  const [composition, setComposition] = useState<Composition | null>(null);
  const [mixerSettings, setMixerSettings] = useState<MixerState>({});
  const [effectsSettings, setEffectsSettings] = useState<EffectsState>(DEFAULT_EFFECTS);
  const [library, setLibrary] = useState<SavedComposition[]>([]);
  const engineRef = useRef<MusicEngineHandle>(null);

  // Load library from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setLibrary(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse library", e);
      }
    }
  }, []);

  // Sync library to local storage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
  }, [library]);

  // Initialize mixer settings when composition changes
  useEffect(() => {
    if (composition) {
      const initialSettings: MixerState = {};
      composition.tracks.forEach((_, index) => {
        initialSettings[index] = { ...DEFAULT_TRACK_SETTINGS };
      });
      setMixerSettings(initialSettings);
    }
  }, [composition]);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    setStatus(AppStatus.COMPOSING);
    try {
      const result = await composeMusic(prompt);
      setComposition(result);
      setStatus(AppStatus.IDLE);
    } catch (error) {
      console.error(error);
      setStatus(AppStatus.ERROR);
    }
  };

  const togglePlayback = useCallback(async () => {
    if (status === AppStatus.PLAYING) {
      engineRef.current?.stop();
    } else {
      await engineRef.current?.play();
    }
  }, [status]);

  const updateTrackSetting = (index: number, updates: Partial<MixerTrackSettings>) => {
    setMixerSettings(prev => ({
      ...prev,
      [index]: { ...prev[index], ...updates }
    }));
  };

  const updateEffects = (updates: Partial<EffectsState>) => {
    setEffectsSettings(prev => ({ ...prev, ...updates }));
  };

  const saveToLibrary = () => {
    if (!composition) return;
    const newSave: SavedComposition = {
      ...composition,
      id: crypto.randomUUID(),
      timestamp: Date.now()
    };
    setLibrary(prev => [newSave, ...prev]);
  };

  const loadFromLibrary = (saved: SavedComposition) => {
    // Stop playback if playing
    if (status === AppStatus.PLAYING) {
      engineRef.current?.stop();
    }
    setComposition(saved);
    setPrompt(`${saved.genre} in ${saved.key} at ${saved.bpm} BPM`);
  };

  const deleteFromLibrary = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setLibrary(prev => prev.filter(item => item.id !== id));
  };

  const clearSolos = () => {
    setMixerSettings(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(key => {
        next[parseInt(key)] = { ...next[parseInt(key)], soloed: false };
      });
      return next;
    });
  };

  const muteAll = () => {
    setMixerSettings(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(key => {
        next[parseInt(key)] = { ...next[parseInt(key)], muted: true };
      });
      return next;
    });
  };

  const unmuteAll = () => {
    setMixerSettings(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(key => {
        next[parseInt(key)] = { ...next[parseInt(key)], muted: false };
      });
      return next;
    });
  };

  const hasAnySolo = useMemo(() => {
    return Object.values(mixerSettings).some(s => s.soloed);
  }, [mixerSettings]);

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col items-center py-12 px-4 md:px-8 bg-slate-950">
      {/* Background decoration */}
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(15,23,42,1)_0%,rgba(2,6,23,1)_100%)] -z-10" />
      <div className="fixed inset-0 scanline opacity-30 pointer-events-none"></div>
      
      {/* Main Container */}
      <main className="max-w-4xl w-full flex flex-col gap-6 relative z-10">
        
        {/* Header */}
        <header className="text-center space-y-2 mb-4">
          <div className="inline-block px-3 py-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 text-[10px] font-bold tracking-widest uppercase mb-4">
            AI Generative Synthesis Laboratory
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-500 leading-none">
            SONIC ARCHITECT
          </h1>
          <p className="text-slate-400 text-sm md:text-base max-w-xl mx-auto uppercase tracking-wide opacity-80">
            Real-time loop generation & performance engine
          </p>
        </header>

        {/* Console */}
        <div className="glass rounded-3xl p-6 md:p-8 space-y-8 neon-glow border-t border-white/5">
          
          {/* Input Area */}
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="E.g. Dark industrial techno at 135 BPM..."
                className="flex-1 bg-slate-950/80 border border-slate-800 rounded-2xl px-6 py-4 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 text-white placeholder-slate-600 transition-all font-light"
                disabled={status === AppStatus.COMPOSING}
              />
              <button
                onClick={handleGenerate}
                disabled={status === AppStatus.COMPOSING}
                className="px-8 py-4 bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 text-slate-950 font-black uppercase text-xs tracking-widest rounded-2xl transition-all flex items-center justify-center gap-2 group min-w-[160px]"
              >
                {status === AppStatus.COMPOSING ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4 text-slate-950" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Synthesizing
                  </span>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transition-transform group-hover:scale-125" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                    </svg>
                    Generate
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Visualizer and Status */}
          {composition && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="flex items-center justify-between bg-slate-900/40 p-4 rounded-2xl border border-white/5">
                <div className="flex flex-col">
                  <div className="flex items-center gap-3">
                    <h3 className="text-xl font-bold text-cyan-400 tracking-tight">{composition.name}</h3>
                    <button 
                      onClick={saveToLibrary}
                      className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[9px] font-bold uppercase tracking-widest rounded-md border border-white/5 transition-colors"
                    >
                      Save to Library
                    </button>
                  </div>
                  <p className="text-slate-500 text-[10px] uppercase font-bold tracking-[0.2em] mt-1">
                    {composition.genre} • {composition.bpm} BPM • {composition.key}
                  </p>
                </div>
                <button
                  onClick={togglePlayback}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                    status === AppStatus.PLAYING 
                    ? 'bg-rose-500 hover:bg-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.3)]' 
                    : 'bg-cyan-500 hover:bg-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.3)]'
                  } text-slate-950`}
                >
                  {status === AppStatus.PLAYING ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 20 20" fill="currentColor">
                      <rect x="6" y="6" width="3" height="8" rx="1" />
                      <rect x="11" y="6" width="3" height="8" rx="1" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 ml-1" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.333-5.89a1.5 1.5 0 000-2.538L6.3 2.841z" />
                    </svg>
                  )}
                </button>
              </div>

              <Visualizer />

              {/* Mixer Controls */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Mixing Console</span>
                <div className="flex gap-2">
                  <button 
                    onClick={clearSolos}
                    className="text-[9px] px-2 py-1 bg-slate-900/80 hover:bg-slate-800 rounded text-slate-500 uppercase font-black transition-colors border border-white/5"
                  >
                    Clear Solo
                  </button>
                  <button 
                    onClick={muteAll}
                    className="text-[9px] px-2 py-1 bg-slate-900/80 hover:bg-rose-950/30 rounded text-slate-500 uppercase font-black transition-colors border border-white/5"
                  >
                    Mute All
                  </button>
                  <button 
                    onClick={unmuteAll}
                    className="text-[9px] px-2 py-1 bg-slate-900/80 hover:bg-cyan-950/30 rounded text-slate-500 uppercase font-black transition-colors border border-white/5"
                  >
                    Unmute All
                  </button>
                </div>
              </div>

              {/* Track Mixer */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {composition.tracks.map((track, i) => {
                  const settings = mixerSettings[i] || DEFAULT_TRACK_SETTINGS;
                  const isSilencedBySolo = hasAnySolo && !settings.soloed;
                  const isActive = !settings.muted && !isSilencedBySolo;

                  return (
                    <div 
                      key={i} 
                      className={`bg-slate-950/40 border border-slate-800/50 rounded-2xl p-4 flex flex-col gap-4 transition-all duration-300 ${
                        !isActive ? 'opacity-40' : 'opacity-100'
                      } hover:border-slate-700/50`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex flex-col">
                          <span className="text-[9px] text-slate-500 uppercase font-bold tracking-widest mb-1">Source</span>
                          <span className="text-slate-200 font-bold capitalize tracking-tight">{track.instrument}</span>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => updateTrackSetting(i, { soloed: !settings.soloed })}
                            className={`w-7 h-7 rounded-lg text-[9px] font-black border transition-all ${
                              settings.soloed ? 'bg-yellow-500 border-yellow-400 text-slate-950 shadow-[0_0_10px_rgba(234,179,8,0.2)]' : 'bg-slate-900/80 border-slate-800 text-slate-500'
                            }`}
                          >
                            S
                          </button>
                          <button
                            onClick={() => updateTrackSetting(i, { muted: !settings.muted })}
                            className={`w-7 h-7 rounded-lg text-[9px] font-black border transition-all ${
                              settings.muted ? 'bg-rose-600 border-rose-500 text-slate-500' : 'bg-slate-900/80 border-slate-800 text-slate-500'
                            }`}
                          >
                            M
                          </button>
                        </div>
                      </div>

                      {/* Pitch Bend (Lead only) */}
                      {track.instrument === 'lead' && (
                        <div className="space-y-1 bg-cyan-500/5 p-2 rounded-xl border border-cyan-500/10">
                          <div className="flex justify-between text-[8px] text-cyan-500 uppercase font-black tracking-widest">
                            <span>Pitch Shift</span>
                            <span>{settings.detune > 0 ? '+' : ''}{settings.detune}</span>
                          </div>
                          <input
                            type="range"
                            min="-1200"
                            max="1200"
                            step="10"
                            value={settings.detune}
                            onChange={(e) => updateTrackSetting(i, { detune: parseInt(e.target.value) })}
                            onMouseUp={() => updateTrackSetting(i, { detune: 0 })}
                            onTouchEnd={() => updateTrackSetting(i, { detune: 0 })}
                            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                          />
                        </div>
                      )}

                      {/* Pan Slider */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[8px] text-slate-500 uppercase font-black tracking-widest">
                          <span>Panning</span>
                          <span>{settings.pan < 0 ? 'L' : settings.pan > 0 ? 'R' : 'C'}</span>
                        </div>
                        <input
                          type="range"
                          min="-1"
                          max="1"
                          step="0.01"
                          value={settings.pan}
                          onChange={(e) => updateTrackSetting(i, { pan: parseFloat(e.target.value) })}
                          className="w-full h-1 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-slate-600"
                        />
                      </div>

                      {/* Volume Slider */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[8px] text-slate-500 uppercase font-black tracking-widest">
                          <span>Level</span>
                          <span>{settings.volume} dB</span>
                        </div>
                        <input
                          type="range"
                          min="-60"
                          max="0"
                          step="1"
                          value={settings.volume}
                          onChange={(e) => updateTrackSetting(i, { volume: parseInt(e.target.value) })}
                          className="w-full h-1.5 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Master Effects Panel */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-3xl p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">FX Rack</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  {/* Reverb Controls */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black text-slate-300 tracking-widest uppercase">Atmosphere (Reverb)</h4>
                      <button 
                        onClick={() => updateEffects({ reverb: { ...effectsSettings.reverb, enabled: !effectsSettings.reverb.enabled } })}
                        className={`text-[8px] px-3 py-1 rounded-full border transition-all font-black tracking-widest ${
                          effectsSettings.reverb.enabled ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-400' : 'bg-slate-900 border-slate-800 text-slate-600'
                        }`}
                      >
                        {effectsSettings.reverb.enabled ? 'ON' : 'BYP'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <div className="flex justify-between text-[8px] text-slate-500 font-black uppercase tracking-widest">
                          <span>Mix</span>
                          <span>{Math.round(effectsSettings.reverb.wet * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={effectsSettings.reverb.wet}
                          onChange={(e) => updateEffects({ reverb: { ...effectsSettings.reverb, wet: parseFloat(e.target.value) } })}
                          className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-[8px] text-slate-500 font-black uppercase tracking-widest">
                          <span>Size</span>
                          <span>{effectsSettings.reverb.decay}s</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          step="0.5"
                          value={effectsSettings.reverb.decay}
                          onChange={(e) => updateEffects({ reverb: { ...effectsSettings.reverb, decay: parseFloat(e.target.value) } })}
                          className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Delay Controls */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black text-slate-300 tracking-widest uppercase">Echo (Delay)</h4>
                      <button 
                        onClick={() => updateEffects({ delay: { ...effectsSettings.delay, enabled: !effectsSettings.delay.enabled } })}
                        className={`text-[8px] px-3 py-1 rounded-full border transition-all font-black tracking-widest ${
                          effectsSettings.delay.enabled ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-400' : 'bg-slate-900 border-slate-800 text-slate-600'
                        }`}
                      >
                        {effectsSettings.delay.enabled ? 'ON' : 'BYP'}
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-6">
                      <div className="space-y-2">
                        <div className="flex justify-between text-[8px] text-slate-500 font-black uppercase tracking-widest">
                          <span>Mix</span>
                          <span>{Math.round(effectsSettings.delay.wet * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={effectsSettings.delay.wet}
                          onChange={(e) => updateEffects({ delay: { ...effectsSettings.delay, wet: parseFloat(e.target.value) } })}
                          className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-[8px] text-slate-500 font-black uppercase tracking-widest">
                          <span>Feedback</span>
                          <span>{Math.round(effectsSettings.delay.feedback * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="0.9"
                          step="0.01"
                          value={effectsSettings.delay.feedback}
                          onChange={(e) => updateEffects({ delay: { ...effectsSettings.delay, feedback: parseFloat(e.target.value) } })}
                          className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="text-[8px] text-slate-500 font-black uppercase tracking-widest">Time</div>
                        <select 
                          value={effectsSettings.delay.delayTime}
                          onChange={(e) => updateEffects({ delay: { ...effectsSettings.delay, delayTime: e.target.value } })}
                          className="w-full bg-slate-900 border border-slate-800 text-cyan-500 text-[9px] font-bold rounded-lg p-1 outline-none"
                        >
                          <option value="16n">1/16</option>
                          <option value="8n">1/8</option>
                          <option value="4n">1/4</option>
                          <option value="2n">1/2</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!composition && status === AppStatus.IDLE && (
            <div className="h-64 flex flex-col items-center justify-center text-slate-700 border border-dashed border-slate-800 rounded-3xl bg-slate-950/20">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mb-4 opacity-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
              <p className="text-[10px] font-bold uppercase tracking-[0.4em]">Awaiting generative input</p>
            </div>
          )}
        </div>

        {/* Library Section */}
        {library.length > 0 && (
          <div className="glass rounded-3xl p-6 md:p-8 space-y-6 border border-white/5 bg-slate-900/40">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Saved Compositions</span>
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">{library.length} items</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {library.map((item) => (
                <div 
                  key={item.id}
                  onClick={() => loadFromLibrary(item)}
                  className="bg-slate-950/60 hover:bg-slate-900/80 border border-slate-800/50 rounded-2xl p-4 transition-all group cursor-pointer flex justify-between items-center"
                >
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-slate-200 group-hover:text-cyan-400 transition-colors tracking-tight">{item.name}</span>
                    <span className="text-[9px] text-slate-500 uppercase font-black tracking-widest mt-1">
                      {item.genre} • {item.bpm} BPM • {new Date(item.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <button 
                    onClick={(e) => deleteFromLibrary(item.id, e)}
                    className="p-2 text-slate-600 hover:text-rose-500 transition-colors rounded-lg hover:bg-rose-500/10"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Info */}
        <footer className="flex flex-col md:flex-row justify-between items-center text-[9px] uppercase font-black tracking-[0.3em] text-slate-600 px-4 gap-4 mt-8 pb-12">
          <div className="flex gap-6">
            <span>Kernel: Gemini-3-Flash</span>
            <span>Engine: Tone.js v14</span>
          </div>
          <div className="flex gap-2 items-center">
            <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></span>
            <span>System Active</span>
          </div>
        </footer>
      </main>

      {/* Logic Components */}
      <MusicEngine 
        ref={engineRef} 
        composition={composition} 
        mixerSettings={mixerSettings}
        effectsSettings={effectsSettings}
        onStatusChange={setStatus} 
      />
    </div>
  );
};

export default App;
