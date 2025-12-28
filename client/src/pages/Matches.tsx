import { useMatches } from "@/hooks/use-matches";
import { NavBar } from "@/components/NavBar";
import { Loader2, MessageCircle } from "lucide-react";
import { Link } from "wouter";
import { useCreateConversation } from "@/hooks/use-chat";

export default function Matches() {
  const { data: matches, isLoading } = useMatches();
  const createConversation = useCreateConversation();

  const handleChatStart = (name: string) => {
    // In a real app, check if convo exists first
    createConversation.mutate(name, {
      onSuccess: (data) => {
        window.location.href = `/messages/${data.id}`;
      }
    });
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="p-6 sticky top-0 bg-background/80 backdrop-blur z-10 border-b border-border/50">
        <h1 className="text-2xl font-bold font-display">Matches</h1>
      </header>

      <main className="p-4 grid grid-cols-2 gap-4">
        {matches?.length === 0 ? (
          <div className="col-span-2 text-center py-20 text-muted-foreground">
            No matches yet. Keep swiping!
          </div>
        ) : (
          matches?.map((match) => (
            <div 
              key={match.id} 
              className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-muted shadow-md hover:shadow-xl transition-all duration-300"
            >
              <img 
                src={match.avatarUrl || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&q=80"} 
                alt="Match" 
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80" />
              
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <h3 className="text-white font-bold text-lg">{match.user?.firstName}, {match.age}</h3>
                <p className="text-white/80 text-xs truncate">{match.location}</p>
                
                <button 
                  onClick={() => handleChatStart(match.user?.firstName || "Chat")}
                  className="mt-3 w-full py-2 bg-primary text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors"
                >
                  <MessageCircle size={14} />
                  Say Hi
                </button>
              </div>
            </div>
          ))
        )}
      </main>

      <NavBar />
    </div>
  );
}
