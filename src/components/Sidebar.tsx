import { useNavigate } from "react-router";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  Plus,
  MessageSquare,
  Trash2,
  Pin,
  LogOut,
  LogIn,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  BookOpen,
  Scale,
  Gavel,
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  currentConversationId?: number;
}

export function Sidebar({ isOpen, onToggle, currentConversationId }: SidebarProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const { data: conversations, refetch } = trpc.chat.getConversations.useQuery();

  const deleteConversation = trpc.chat.deleteConversation.useMutation({
    onSuccess: () => {
      refetch();
      if (currentConversationId) navigate("/");
    },
  });

  const pinConversation = trpc.chat.updateConversation.useMutation({
    onSuccess: () => refetch(),
  });

  const handleNewChat = () => {
    navigate("/");
  };

  const pinnedConvs = conversations?.filter((c) => c.isPinned) || [];
  const recentConvs = conversations?.filter((c) => !c.isPinned) || [];

  if (!isOpen) {
    return (
      <div className="w-12 h-full bg-[#111111] border-r border-white/10 flex flex-col items-center py-4 gap-2 flex-shrink-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          className="text-white/40 hover:text-white hover:bg-white/10 mb-2"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleNewChat}
          className="text-white/40 hover:text-white hover:bg-white/10"
        >
          <Plus className="h-5 w-5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="w-72 h-full bg-[#111111] border-r border-white/10 flex flex-col flex-shrink-0 transition-all duration-200">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-semibold text-sm">LexBot</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleNewChat}
            className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/10"
          >
            <Plus className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/10"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-3 grid grid-cols-2 gap-2">
        <button
          onClick={() => navigate("/?topic=constitutional")}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-xs text-white/70"
        >
          <Scale className="h-3.5 w-3.5 text-emerald-400" />
          Constitutional
        </button>
        <button
          onClick={() => navigate("/?topic=criminal")}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-xs text-white/70"
        >
          <Gavel className="h-3.5 w-3.5 text-cyan-400" />
          Criminal
        </button>
        <button
          onClick={() => navigate("/?topic=contracts")}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-xs text-white/70"
        >
          <BookOpen className="h-3.5 w-3.5 text-blue-400" />
          Contracts
        </button>
        <button
          onClick={() => navigate("/?topic=corporate")}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-xs text-white/70"
        >
          <Sparkles className="h-3.5 w-3.5 text-purple-400" />
          Corporate
        </button>
      </div>

      {/* Conversations */}
      <ScrollArea className="flex-1 px-2">
        {/* Pinned */}
        {pinnedConvs.length > 0 && (
          <div className="mb-3">
            <p className="text-xs text-white/30 px-3 py-1 uppercase tracking-wider">
              Pinned
            </p>
            {pinnedConvs.map((conv) => (
              <ConversationItem
                key={conv.id}
                conv={conv}
                isActive={conv.id === currentConversationId}
                onClick={() => navigate(`/chat/${conv.id}`)}
                onDelete={() => deleteConversation.mutate({ id: conv.id })}
                onPin={() =>
                  pinConversation.mutate({
                    id: conv.id,
                    isPinned: false,
                  })
                }
              />
            ))}
          </div>
        )}

        {/* Recent */}
        <div>
          <p className="text-xs text-white/30 px-3 py-1 uppercase tracking-wider">
            Recent
          </p>
          {recentConvs.length === 0 && (
            <p className="text-xs text-white/20 px-3 py-4 text-center">
              No conversations yet
            </p>
          )}
          {recentConvs.map((conv) => (
            <ConversationItem
              key={conv.id}
              conv={conv}
              isActive={conv.id === currentConversationId}
              onClick={() => navigate(`/chat/${conv.id}`)}
              onDelete={() => deleteConversation.mutate({ id: conv.id })}
              onPin={() =>
                pinConversation.mutate({
                  id: conv.id,
                  isPinned: true,
                })
              }
            />
          ))}
        </div>
      </ScrollArea>

      {/* User Section */}
      <div className="p-3 border-t border-white/10">
        {user ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center">
                <span className="text-xs font-bold text-white">
                  {user.name?.charAt(0)?.toUpperCase() || "U"}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm truncate">{user.name}</p>
                <p className="text-xs text-white/30 truncate">{user.email}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={logout}
              className="h-8 w-8 text-white/40 hover:text-red-400 hover:bg-red-500/10"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Button
            variant="ghost"
            className="w-full justify-start gap-2 text-white/60 hover:text-white hover:bg-white/10"
            onClick={() => navigate("/login")}
          >
            <LogIn className="h-4 w-4" />
            Sign in to save conversations
          </Button>
        )}
      </div>
    </div>
  );
}

interface ConversationItemProps {
  conv: {
    id: number;
    title: string;
    isPinned: boolean | null;
    updatedAt: Date;
  };
  isActive: boolean;
  onClick: () => void;
  onDelete: () => void;
  onPin: () => void;
}

function ConversationItem({
  conv,
  isActive,
  onClick,
  onDelete,
  onPin,
}: ConversationItemProps) {
  return (
    <div
      className={`group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
        isActive
          ? "bg-emerald-500/10 border border-emerald-500/20"
          : "hover:bg-white/5 border border-transparent"
      }`}
      onClick={onClick}
    >
      <MessageSquare
        className={`h-4 w-4 flex-shrink-0 ${
          isActive ? "text-emerald-400" : "text-white/30"
        }`}
      />
      <span
        className={`flex-1 text-sm truncate ${
          isActive ? "text-emerald-400" : "text-white/70"
        }`}
      >
        {conv.title}
      </span>
      <div className="flex items-center gap-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="ghost"
          size="icon"
          onClick={(e) => {
            e.stopPropagation();
            onPin();
          }}
          className="h-6 w-6 text-white/30 hover:text-yellow-400 hover:bg-yellow-500/10"
        >
          <Pin className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="h-6 w-6 text-white/30 hover:text-red-400 hover:bg-red-500/10"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}
