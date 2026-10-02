'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, X, Volume2, Sparkles, PhoneOff } from 'lucide-react';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendMessage: (text: string) => void;
  activeModelName?: string;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  onSendMessage,
  activeModelName = 'Dedsec AI'
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusMessage, setStatusMessage] = useState('Listening...');
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!isOpen) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setIsListening(false);
      setIsSpeaking(false);
      return;
    }

    startListening();

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isOpen]);

  const startListening = () => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatusMessage('Web Speech API not supported on this browser. Use Chrome or Edge.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = typeof navigator !== 'undefined' ? (navigator.language || 'en-US') : 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        setStatusMessage('Listening to your voice...');
      };

      recognition.onresult = (event: any) => {
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        const currentText = final || interim;
        setTranscript(currentText);

        if (final.trim().length > 3) {
          setStatusMessage('Processing voice prompt...');
          onSendMessage(final.trim());
          setTranscript('');
        }
      };

      recognition.onerror = (e: any) => {
        console.warn('Voice recognition notice:', e);
        setIsListening(false);
        setStatusMessage('Tap microphone to speak');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error(err);
      setIsListening(false);
      setStatusMessage('Voice recognition idle');
    }
  };

  const toggleMic = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setStatusMessage('Microphone paused');
    } else {
      startListening();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-white dark:bg-[#0d0d0d] text-neutral-900 dark:text-white rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-2xl p-8 flex flex-col items-center text-center space-y-8 overflow-hidden transition-colors"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Glow */}
        <div className="absolute -top-24 -left-24 w-64 h-64 bg-blue-600/10 dark:bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-indigo-600/10 dark:bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header */}
        <div className="w-full flex items-center justify-between z-10">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            <Sparkles className="w-4 h-4 text-blue-500 dark:text-blue-400" />
            <span>Dedsec Live Voice Assistant</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Animated Visualizer Orb (ChatGPT style) */}
        <div className="relative w-40 h-40 flex items-center justify-center my-4">
          <div
            className={`absolute inset-0 rounded-full bg-gradient-to-tr from-blue-600 via-sky-400 to-indigo-600 opacity-70 blur-xl transition-transform duration-500 ${
              isListening ? 'scale-125 animate-pulse' : 'scale-100'
            }`}
          />
          <div
            className={`relative w-32 h-32 rounded-full bg-gradient-to-br from-blue-500 to-indigo-700 shadow-2xl flex items-center justify-center transition-all duration-300 ${
              isListening ? 'scale-110 shadow-blue-500/50' : 'scale-100 shadow-neutral-900'
            }`}
          >
            {/* Animated sound bars */}
            <div className="flex items-center gap-1.5 h-12">
              <span className={`w-1.5 bg-white rounded-full transition-all duration-150 ${isListening ? 'h-8 animate-pulse' : 'h-3'}`} />
              <span className={`w-1.5 bg-white rounded-full transition-all duration-150 ${isListening ? 'h-12 animate-pulse' : 'h-6'}`} style={{ animationDelay: '100ms' }} />
              <span className={`w-1.5 bg-white rounded-full transition-all duration-150 ${isListening ? 'h-10 animate-pulse' : 'h-4'}`} style={{ animationDelay: '200ms' }} />
              <span className={`w-1.5 bg-white rounded-full transition-all duration-150 ${isListening ? 'h-14 animate-pulse' : 'h-8'}`} style={{ animationDelay: '150ms' }} />
              <span className={`w-1.5 bg-white rounded-full transition-all duration-150 ${isListening ? 'h-6 animate-pulse' : 'h-3'}`} style={{ animationDelay: '50ms' }} />
            </div>
          </div>
        </div>

        {/* Status & Live Speech Transcript */}
        <div className="space-y-2 z-10 w-full">
          <div className="text-sm font-medium text-blue-600 dark:text-blue-400">
            {statusMessage}
          </div>
          <div className="min-h-[48px] text-lg font-medium text-neutral-800 dark:text-neutral-200 px-4 line-clamp-2">
            {transcript ? `"${transcript}"` : `Connected to ${activeModelName}`}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-6 z-10">
          <button
            onClick={toggleMic}
            className={`w-14 h-14 rounded-full flex items-center justify-center text-white transition-all shadow-lg cursor-pointer ${
              isListening
                ? 'bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-800 dark:text-white border border-neutral-300 dark:border-neutral-700'
                : 'bg-blue-600 hover:bg-blue-500 shadow-blue-600/30'
            }`}
            title={isListening ? "Mute Microphone" : "Unmute Microphone"}
          >
            {isListening ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
          </button>

          <button
            onClick={onClose}
            className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center transition-all shadow-lg shadow-rose-600/30 cursor-pointer"
            title="End Voice Mode"
          >
            <PhoneOff className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};
