import { useMatches } from "@/hooks/use-matches";
import { NavBar } from "@/components/NavBar";
import { Loader2, MessageCircle, Heart, Star, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { useCreateConversation } from "@/hooks/use-chat";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// Placeholder data for dashboard
const PLACEHOLDER_MATCHES = [
  {
    id: "p1",
    user: { firstName: "Aria", lastName: "Stone" },
    age: 24,
    location: "Brooklyn, NY",
    bio: "Passionate about sustainable living and mountain biking. Looking for someone to share morning coffee and weekend adventures with.",
    values: ["Sustainability", "Adventure", "Honesty"],
    isVerified: true,
    matchScore: 94,
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Aria"
  },
  {
    id: "p2",
    user: { firstName: "Julian", lastName: "Park" },
    age: 28,
    location: "Manhattan, NY",
    bio: "Classical pianist by day, amateur chef by night. I value deep conversations, intellectual curiosity, and kindness above all else.",
    values: ["Creativity", "Empathy", "Family"],
    isVerified: true,
    matchScore: 88,
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Julian"
  },
  {
    id: "p3",
    user: { firstName: "Elena", lastName: "Vaz" },
    age: 26,
    location: "Queens, NY",
    bio: "Tech optimist and sci-fi nerd. I'm building the future and looking for a partner-in-crime who values growth and integrity.",
    values: ["Tech", "Ambition", "Trust"],
    isVerified: false,
    matchScore: 82,
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Elena"
  }
];

export default function Matches() {
  const { data: realMatches, isLoading } = useMatches();
  const createConversation = useCreateConversation();

  const handleChatStart = (name: string) => {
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

  // Combine real matches with placeholders if real list is empty
  const allMatches = realMatches && realMatches.length > 0 ? realMatches : PLACEHOLDER_MATCHES;

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="p-6 max-w-2xl mx-auto">
        <header className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold font-display">Your Matches</h1>
            <p className="text-muted-foreground mt-1">Based on shared values & trust</p>
          </div>
          <Badge variant="outline" className="px-3 py-1 border-primary/20 text-primary bg-primary/5">
            <Star className="w-3 h-3 mr-1 fill-current" />
            Top Picks
          </Badge>
        </header>

        <div className="grid gap-6">
          {allMatches.map((match: any) => (
            <Card key={match.id} className="overflow-hidden border-none shadow-xl shadow-primary/5 hover:translate-y-[-2px] transition-transform duration-300">
              <CardContent className="p-0">
                <div className="flex flex-col sm:flex-row">
                  <div className="w-full sm:w-48 h-48 sm:h-auto relative overflow-hidden bg-muted">
                    <img 
                      src={match.avatarUrl} 
                      alt={match.user.firstName}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 left-3">
                      <div className="bg-white/90 backdrop-blur px-2 py-1 rounded-full text-xs font-bold text-primary flex items-center shadow-sm">
                        <Heart className="w-3 h-3 mr-1 fill-current" />
                        {match.matchScore || 85}% Match
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex-1 p-6 flex flex-col">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-xl font-bold font-display">
                        {match.user.firstName}, {match.age}
                      </h3>
                      {match.isVerified && (
                        <ShieldCheck className="w-5 h-5 text-blue-500 fill-blue-500/10" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{match.location}</p>
                    
                    <p className="text-sm line-clamp-2 mb-4 italic text-muted-foreground/80">
                      "{match.bio}"
                    </p>

                    <div className="flex flex-wrap gap-2 mb-6">
                      {match.values.slice(0, 3).map((value: string) => (
                        <Badge key={value} variant="secondary" className="text-[10px] uppercase tracking-wider font-bold px-2">
                          {value}
                        </Badge>
                      ))}
                    </div>

                    <div className="mt-auto flex gap-3">
                      <Button 
                        onClick={() => handleChatStart(match.user.firstName)}
                        className="flex-1 rounded-xl gap-2 h-11" 
                        variant="default"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Chat Now
                      </Button>
                      <Button size="icon" variant="outline" className="rounded-xl border-primary/20 text-primary h-11 w-11">
                        <Heart className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <NavBar />
    </div>
  );
}
