import { useState, useEffect } from "react";
import { NavBar } from "@/components/NavBar";
import { Loader2, MessageCircle, Heart, Users, User } from "lucide-react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import trustsparkLogo from "@assets/trustspark_logo_1766979946297.jpg";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { collection, query, where, onSnapshot, orderBy, doc, getDoc } from "firebase/firestore";

interface MatchData {
  matchId: string;
  matchedUserId: string;
  matchedUserName: string;
  matchedUserAvatar: string;
  matchScore: number;
  timestamp: number;
  status: string;
}

export default function Matches() {
  const [, setLocation] = useLocation();
  const [matches, setMatches] = useState<MatchData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    console.log("[MATCHES] ===================");
    console.log("[MATCHES] Setting up matches listener");
    const currentUserId = localStorage.getItem("temp_user_id");
    console.log("[MATCHES] Current user ID:", currentUserId);
    
    if (!currentUserId) {
      console.log("[MATCHES] No user ID found");
      setIsLoading(false);
      return;
    }

    const loadLocalMatches = (): MatchData[] => {
      const mutualMatches = localStorage.getItem("mutual_matches");
      const localMatches = localStorage.getItem("local_matches");
      
      console.log("[MATCHES] Raw mutual_matches from localStorage:", mutualMatches);
      console.log("[MATCHES] Raw local_matches from localStorage:", localMatches);
      
      let allMatches: MatchData[] = [];
      
      if (mutualMatches) {
        try {
          const parsed = JSON.parse(mutualMatches);
          allMatches = [...allMatches, ...parsed.map((m: any) => ({
            matchId: String(m.matchId || m.id),
            matchedUserId: m.matchedUserId || m.userId || "",
            matchedUserName: m.matchedUserName || m.name || "Unknown",
            matchedUserAvatar: m.matchedUserAvatar || m.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.matchId}`,
            matchScore: m.matchScore || 85,
            timestamp: m.timestamp || Date.now(),
            status: m.status || "matched"
          }))];
        } catch (e) {
          console.warn("[MATCHES] Error parsing mutual_matches:", e);
        }
      }
      
      if (localMatches) {
        try {
          const parsed = JSON.parse(localMatches);
          console.log("[MATCHES] Parsed local_matches count:", parsed.length);
          allMatches = [...allMatches, ...parsed.map((m: any) => ({
            matchId: String(m.matchId || m.id),
            matchedUserId: m.matchedUserId || m.userId || "",
            matchedUserName: m.matchedUserName || m.name || "Unknown",
            matchedUserAvatar: m.matchedUserAvatar || m.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.matchId}`,
            matchScore: m.matchScore || 85,
            timestamp: m.timestamp || Date.now(),
            status: m.status || "matched"
          }))];
        } catch (e) {
          console.warn("[MATCHES] Error parsing local_matches:", e);
        }
      }

      console.log("[MATCHES] Parsed matches:", allMatches.length, "total");
      allMatches.forEach((m, i) => {
        console.log(`[MATCHES] Match ${i + 1}:`, m.matchedUserName, "| ID:", m.matchId, "| Score:", m.matchScore);
      });
      
      return allMatches;
    };

    if (!isFirebaseConfigured()) {
      console.log("[MATCHES] Firebase not configured, using localStorage only");
      const localMatches = loadLocalMatches();
      console.log("[MATCHES] Final matches to display:", localMatches.length);
      setMatches(localMatches);
      setIsLoading(false);
      return;
    }

    const matchesRef = collection(db, "matches");
    const q = query(
      matchesRef,
      where("users", "array-contains", currentUserId),
      where("status", "==", "mutual")
    );

    const unsubscribe = onSnapshot(q, 
      async (snapshot) => {
        console.log("[MATCHES] Firestore snapshot received:", snapshot.docs.length, "matches");
        
        const firestoreMatches: MatchData[] = [];
        
        for (const docSnap of snapshot.docs) {
          const data = docSnap.data();
          const otherUserId = data.users?.find((id: string) => id !== currentUserId);
          
          let matchedUserName = data.matchedUserName || "Unknown";
          let matchedUserAvatar = data.matchedUserAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${otherUserId}`;
          
          if (otherUserId && (!data.matchedUserName || !data.matchedUserAvatar)) {
            try {
              const profileRef = doc(db, "profiles", otherUserId);
              const profileSnap = await getDoc(profileRef);
              if (profileSnap.exists()) {
                const profileData = profileSnap.data();
                matchedUserName = profileData.name || matchedUserName;
                matchedUserAvatar = profileData.avatarUrl || matchedUserAvatar;
              }
            } catch (err) {
              console.warn("[MATCHES] Could not fetch profile for", otherUserId);
            }
          }
          
          firestoreMatches.push({
            matchId: docSnap.id,
            matchedUserId: otherUserId || "",
            matchedUserName,
            matchedUserAvatar,
            matchScore: data.matchScore || 85,
            timestamp: data.createdAt?.toMillis?.() || data.timestamp || Date.now(),
            status: data.status || "mutual"
          });
        }
        
        const localMatches = loadLocalMatches();
        
        const allMatches = [...firestoreMatches, ...localMatches];
        const uniqueMatches = allMatches.reduce((acc: MatchData[], match) => {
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
      },
      (error) => {
        console.error("[MATCHES] Firestore listener error:", error);
        const localMatches = loadLocalMatches();
        setMatches(localMatches);
        setIsLoading(false);
      }
    );

    return () => {
      console.log("[MATCHES] Cleaning up listener");
      unsubscribe();
    };
  }, []);

  const handleOpenChat = (matchId: string) => {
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
                className="overflow-visible cursor-pointer hover-elevate"
                onClick={() => handleOpenChat(match.matchId)}
                data-testid={`card-match-${match.matchId}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full overflow-hidden bg-muted border-2 border-primary/20 shrink-0">
                      <img 
                        src={match.matchedUserAvatar}
                        alt={match.matchedUserName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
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
                    
                    <div className="flex gap-2 shrink-0">
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLocation(`/profile/${match.matchId}`);
                        }}
                        data-testid={`button-view-profile-${match.matchId}`}
                      >
                        <User className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button 
                        size="sm" 
                        variant="default"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenChat(match.matchId);
                        }}
                        data-testid={`button-chat-${match.matchId}`}
                      >
                        <MessageCircle className="h-4 w-4 mr-1" />
                        Chat
                      </Button>
                    </div>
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
