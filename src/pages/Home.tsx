import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { Sidebar } from "@/components/Sidebar";
import { ChatMessage } from "@/components/ChatMessage";
import { SuggestionChips } from "@/components/SuggestionChips";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Send,
  Mic,
  Square,
  Sparkles,
  Menu,
  Bot,
  User,
} from "lucide-react";

export default function Home() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  const convId = conversationId ? parseInt(conversationId) : undefined;

  // Fetch messages for current conversation
  const { data: messages, refetch: refetchMessages } =
    trpc.chat.getMessages.useQuery(
      { conversationId: convId! },
      { enabled: !!convId }
    );

  // Fetch suggestions
  const { data: suggestionData } = trpc.chat.getSuggestions.useQuery({
    context: message || undefined,
  });

  // Send message mutation
  const sendMessage = trpc.chat.sendMessage.useMutation({
    onSuccess: (data) => {
      setMessage("");
      setSuggestions(data.suggestions);
      if (data.conversationId && !conversationId) {
        navigate(`/chat/${data.conversationId}`);
      } else {
        refetchMessages();
      }
    },
  });

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        200
      )}px`;
    }
  }, [message]);

  // Initialize speech synthesis
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  const handleSend = useCallback(() => {
    if (!message.trim() || sendMessage.isPending) return;
    sendMessage.mutate({
      conversationId: convId,
      message: message.trim(),
    });
  }, [message, convId, sendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Voice Input (Speech-to-Text)
  const startRecording = () => {
    if (
      typeof window === "undefined" ||
      !("SpeechRecognition" in window || "webkitSpeechRecognition" in window)
    ) {
      alert("Speech recognition is not supported in your browser.");
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join("");
      setMessage(transcript);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error("Speech recognition error:", event.error);
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    setIsRecording(false);
  };

  // Voice Output (Text-to-Speech)
  const speakText = (text: string) => {
    if (!synthRef.current) return;

    // Stop any ongoing speech
    synthRef.current.cancel();

    // Strip markdown for cleaner speech
    const cleanText = text
      .replace(/\*\*/g, "")
      .replace(/\*/g, "")
      .replace(/#/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/`([^`]+)`/g, "$1");

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synthRef.current.speak(utterance);
  };

  const stopSpeaking = () => {
    synthRef.current?.cancel();
    setIsSpeaking(false);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setMessage(suggestion);
  };

  const isLoading = sendMessage.isPending;

  return (
    <div className="flex h-screen w-screen bg-[#0d0d0d] text-white overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        currentConversationId={convId}
      />

      {/* Main Chat Area */}
      <div className="flex flex-col flex-1 h-full relative">
        {/* Header */}
        <header className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#0d0d0d]/80 backdrop-blur-sm z-10">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-white/60 hover:text-white hover:bg-white/10"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <h1 className="font-semibold text-lg">LexBot</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5">
                <User className="h-4 w-4 text-emerald-400" />
                <span className="text-sm text-white/80">{user.name}</span>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/login")}
                className="text-white/60 hover:text-white hover:bg-white/10"
              >
                Sign In
              </Button>
            )}
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="max-w-3xl mx-auto px-4 py-6">
              {!convId || !messages || messages.length === 0 ? (
                /* Welcome Screen */
                <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 via-cyan-500 to-blue-500 flex items-center justify-center mb-6 shadow-lg shadow-cyan-500/20">
                    <Bot className="h-8 w-8 text-white" />
                  </div>
                  <h2 className="text-3xl font-bold mb-3 bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
                    LexBot AI
                  </h2>
                  <p className="text-white/50 max-w-md mb-8 text-lg">
                    Your intelligent legal assistant with LLB expertise.
                    Ask anything about law in any language.
                  </p>

                  {/* Feature Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl mb-8">
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-emerald-500/30 transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center mb-3">
                        <Sparkles className="h-4 w-4 text-emerald-400" />
                      </div>
                      <h3 className="font-medium text-sm mb-1">Legal Expertise</h3>
                      <p className="text-xs text-white/40">
                        Comprehensive LLB knowledge across all legal domains
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-500/30 transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center mb-3">
                        <Mic className="h-4 w-4 text-cyan-400" />
                      </div>
                      <h3 className="font-medium text-sm mb-1">Voice Chat</h3>
                      <p className="text-xs text-white/40">
                        Speak naturally with speech-to-text and text-to-speech
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-blue-500/30 transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center mb-3">
                        <Bot className="h-4 w-4 text-blue-400" />
                      </div>
                      <h3 className="font-medium text-sm mb-1">Multi-Language</h3>
                      <p className="text-xs text-white/40">
                        Communicate in any language with full legal accuracy
                      </p>
                    </div>
                  </div>

                  <SuggestionChips
                    suggestions={suggestionData || []}
                    onSuggestionClick={handleSuggestionClick}
                  />
                </div>
              ) : (
                /* Chat Messages */
                <div className="space-y-6">
                  {messages.map((msg) => (
                    <ChatMessage
                      key={msg.id}
                      role={msg.role as "user" | "assistant"}
                      content={msg.content}
                      onSpeak={speakText}
                      isSpeaking={isSpeaking}
                      onStopSpeaking={stopSpeaking}
                    />
                  ))}
                  {isLoading && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center flex-shrink-0">
                        <Sparkles className="h-4 w-4 text-white animate-pulse" />
                      </div>
                      <div className="flex items-center gap-1 mt-3">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" />
                        <div
                          className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce"
                          style={{ animationDelay: "0.1s" }}
                        />
                        <div
                          className="w-2 h-2 rounded-full bg-blue-400 animate-bounce"
                          style={{ animationDelay: "0.2s" }}
                        />
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Input Area */}
        <div className="border-t border-white/10 bg-[#0d0d0d] px-4 py-4">
          <div className="max-w-3xl mx-auto">
            {/* Suggestions */}
            {suggestions.length > 0 && convId && (
              <div className="mb-3">
                <SuggestionChips
                  suggestions={suggestions}
                  onSuggestionClick={handleSuggestionClick}
                />
              </div>
            )}

            <div className="relative flex items-end gap-2 bg-white/5 rounded-2xl border border-white/10 focus-within:border-emerald-500/50 transition-colors p-3">
              {/* Voice Input Button */}
              <Button
                variant="ghost"
                size="icon"
                onClick={isRecording ? stopRecording : startRecording}
                className={`flex-shrink-0 rounded-xl ${
                  isRecording
                    ? "bg-red-500/20 text-red-400 hover:bg-red-500/30 animate-pulse"
                    : "text-white/40 hover:text-white hover:bg-white/10"
                }`}
              >
                {isRecording ? (
                  <Square className="h-5 w-5" />
                ) : (
                  <Mic className="h-5 w-5" />
                )}
              </Button>

              {/* Text Input */}
              <Textarea
                ref={textareaRef}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isRecording
                    ? "Listening... speak now"
                    : "Ask anything about law..."
                }
                className="flex-1 min-h-[24px] max-h-[200px] bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 resize-none text-white placeholder:text-white/30 py-2"
                rows={1}
              />

              {/* Send Button */}
              <Button
                variant="ghost"
                size="icon"
                onClick={handleSend}
                disabled={!message.trim() || isLoading}
                className={`flex-shrink-0 rounded-xl ${
                  message.trim()
                    ? "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30"
                    : "text-white/20"
                }`}
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>

            <p className="text-center text-xs text-white/20 mt-2">
              LexBot AI - Your Legal Assistant. Voice input supported.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
