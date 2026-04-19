import { Button } from "@/components/ui/button";
import { Lightbulb, ArrowRight } from "lucide-react";

interface SuggestionChipsProps {
  suggestions: string[];
  onSuggestionClick: (suggestion: string) => void;
}

const ICON_COLORS = [
  "from-emerald-400 to-teal-500",
  "from-cyan-400 to-blue-500",
  "from-blue-400 to-indigo-500",
  "from-violet-400 to-purple-500",
  "from-fuchsia-400 to-pink-500",
  "from-rose-400 to-red-500",
];

export function SuggestionChips({
  suggestions,
  onSuggestionClick,
}: SuggestionChipsProps) {
  if (!suggestions || suggestions.length === 0) return null;

  return (
    <div className="w-full">
      <div className="flex items-center gap-2 mb-3">
        <Lightbulb className="h-4 w-4 text-yellow-400" />
        <span className="text-sm text-white/50">Suggested questions</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion, index) => (
          <Button
            key={index}
            variant="ghost"
            onClick={() => onSuggestionClick(suggestion)}
            className="group relative overflow-hidden rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 transition-all duration-200 px-4 py-2 h-auto text-left"
          >
            <div className="flex items-center gap-2">
              <div
                className={`w-6 h-6 rounded-md bg-gradient-to-br ${
                  ICON_COLORS[index % ICON_COLORS.length]
                } flex items-center justify-center flex-shrink-0`}
              >
                <ArrowRight className="h-3 w-3 text-white" />
              </div>
              <span className="text-sm text-white/70 group-hover:text-white transition-colors">
                {suggestion}
              </span>
            </div>
          </Button>
        ))}
      </div>
    </div>
  );
}
