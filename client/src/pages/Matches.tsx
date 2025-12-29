import { useState, useEffect } from "react";
import { NavBar } from "@/components/NavBar";
import { Loader2, MessageCircle, Heart, Star, Users, RefreshCw, User } from "lucide-react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import trustsparkLogo from "@assets/trustspark_logo_1766979946297.jpg";

interface StoredMatch {
  matchId: number;
  matchedUserId: string;
  matchedUserName: string;
  matchScore: number;
  timestamp: number;
  status: string;
}

const MATCH_AVATARS: Record<number, string> = {
  1: "https://api.dicebear.com/7.x/avataaars/svg?seed=sarah123",
  2: "https://api.dicebear.com/7.x/avataaars/svg?seed=marcus456",
  3: "https://api.dicebear.com/7.x/avataaars/svg?seed=elena789"
};

export default function Matches() {
  const [, setLocation] = useLocation();
  const [matches, setMatches] = useState<StoredMatch[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    console.log("[MATCHES] Loading matches from localStorage");
    
    const mutualMatches = localStorage.getItem("mutual_matches");
    const localMatches = localStorage.getItem("local_matches");
    
    let allMatches: StoredMatch[] = [];
    
    if (mutualMatches) {
      const parsed = JSON.parse(mutualMatches);
      console.log("[MATCHES] Found mutual_matches:", parsed.length);
      allMatches = [...allMatches, ...parsed];
    }
    
    if (localMatches) {
      const parsed = JSON.parse(localMatches) as StoredMatch[];
      console.log("[MATCHES] Found local_matches:", parsed.length);
      allMatches = [...allMatches, ...parsed];
    }
    
    const uniqueMatches = allMatches.reduce((acc: StoredMatch[], match) => {
      const exists = acc.find(m => m.matchId === match.matchId);
      if (!exists) {
        acc.push(match);
      }
      return acc;
    }, []);
    
    uniqueMatches.sort((a, b) => b.timestamp - a.timestamp);
    
    console.log("[MATCHES] Total unique matches:", uniqueMatches.length);
    setMatches(uniqueMatches);
    setIsLoading(false);
  }, []);

  const handleOpenChat = (matchId: number) => {
    console.log("[MATCHES] Opening chat for match ID:", matchId);
    setLocation(`/messages/${matchId}`);
  };

  const handleFindMatches = () => {
    console.log("[MATCHES] Navigating to matching page");
    setLocation("/matching");
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b p-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img 
              src={trustsparkLogo} 
              alt="TrustSpark" 
              className="h-10 w-10 object-contain rounded-lg"
            />
            <div>
              <h1 className="text-xl font-bold">Your Matches</h1>
              <p className="text-xs text-muted-foreground">{matches.length} connections</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLocation("/profile")}
              data-testid="button-edit-profile"
            >
              <User className="h-5 w-5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleFindMatches}
              data-testid="button-find-matches"
            >
              <Users className="h-4 w-4 mr-2" />
              Find More
            </Button>
          </div>
        </div>
      </header>

      <div className="p-4 max-w-2xl mx-auto">
        {matches.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <Heart className="h-10 w-10 text-primary" />
            </div>
            <h2 className="text-xl font-bold mb-2" data-testid="text-no-matches">No Matches Yet</h2>
            <p className="text-muted-foreground mb-6">
              Start swiping to find your perfect match!
            </p>
            <Button onClick={handleFindMatches} data-testid="button-start-matching">
              <Users className="h-4 w-4 mr-2" />
              Start Matching
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {matches.map((match) => (
              <Card 
                key={match.matchId} 
                className="overflow-hidden cursor-pointer hover-elevate"
                onClick={() => handleOpenChat(match.matchId)}
                data-testid={`card-match-${match.matchId}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full overflow-hidden bg-muted border-2 border-primary/20 shrink-0">
                      <img 
                        src={MATCH_AVATARS[match.matchId] || `https://api.dicebear.com/7.x/avataaars/svg?seed=match${match.matchId}`}
                        alt={match.matchedUserName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-lg truncate" data-testid={`text-match-name-${match.matchId}`}>
                          {match.matchedUserName}
                        </h3>
                        <Badge className="bg-primary/10 text-primary border-primary/20 shrink-0">
                          <Heart className="h-3 w-3 mr-1 fill-current" />
                          {match.matchScore}%
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Matched {formatTime(match.timestamp)}
                      </p>
                    </div>
                    
                    <Button 
                      size="icon" 
                      variant="default"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenChat(match.matchId);
                      }}
                      data-testid={`button-chat-${match.matchId}`}
                    >
                      <MessageCircle className="h-5 w-5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      <NavBar />
    </div>
  );
}
