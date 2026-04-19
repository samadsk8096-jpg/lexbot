import { useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Mic, Square } from "lucide-react";

interface VoiceInputProps {
  onTranscript: (text: string) => void;
  isListening: boolean;
  onListeningChange: (listening: boolean) => void;
}

export function VoiceInput({
  onTranscript,
  isListening,
  onListeningChange,
}: VoiceInputProps) {
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in your browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript;
        }
      }

      if (finalTranscript) {
        onTranscript(finalTranscript);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error("Speech recognition error:", event.error);
      if (event.error !== "aborted") {
        onListeningChange(false);
      }
    };

    recognition.onend = () => {
      if (isListening) {
        recognition.start();
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    onListeningChange(true);
  }, [onTranscript, onListeningChange, isListening]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    onListeningChange(false);
  }, [onListeningChange]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleListening}
      className={`relative rounded-xl transition-all ${
        isListening
          ? "bg-red-500/20 text-red-400 hover:bg-red-500/30 animate-pulse"
          : "text-white/40 hover:text-white hover:bg-white/10"
      }`}
    >
      {isListening ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
      {isListening && (
        <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping" />
      )}
    </Button>
  );
}

// Voice Output Component
interface VoiceOutputProps {
  isSpeaking: boolean;
  onSpeak: () => void;
  onStop: () => void;
}

export function VoiceOutput({
  isSpeaking,
  onSpeak,
  onStop,
}: VoiceOutputProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={isSpeaking ? onStop : onSpeak}
      className={`rounded-xl transition-all ${
        isSpeaking
          ? "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30"
          : "text-white/40 hover:text-white hover:bg-white/10"
      }`}
    >
      {/* Icon handled by parent */}
    </Button>
  );
}
