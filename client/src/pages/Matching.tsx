import { useEffect, useState, useRef, useCallback } from "react";
import TinderCard from "react-tinder-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, X, User, MessageCircle, MapPin, RefreshCw } from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import trustsparkLogo from "@assets/trustspark_logo_1766979946297.jpg";

function checkFirebaseConfigured(): boolean {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const isConfigured = !!(apiKey && projectId && apiKey !== "" && projectId !== "");
  console.log("[FIREBASE] Configuration check:", isConfigured ? "CONFIGURED" : "NOT CONFIGURED");
  return isConfigured;
}

const isFirebaseConfigured = checkFirebaseConfigured();

interface DummyMatch {
  id: number;
  name: string;
  age: number;
  location: string;
  bio: string;
  interests: string[];
  values: string[];
  avatarUrl: string;
}

const DUMMY_MATCHES: DummyMatch[] = [
  {
    id: 1,
    name: "Sarah Chen",
    age: 28,
    location: "San Francisco, CA",
    bio: "Tech enthusiast and coffee lover. I spend my weekends hiking in Marin or trying new restaurants in the city. Looking for someone who values honesty and adventure.",
    interests: ["Hiking", "Coffee", "Tech", "Travel"],
    values: ["Honesty", "Adventure", "Creativity"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=sarah123"
  },
  {
    id: 2,
    name: "Marcus Johnson",
    age: 32,
    location: "Oakland, CA",
    bio: "Avid traveler and foodie. I've visited 30 countries and counting! When I'm not planning my next trip, you'll find me cooking elaborate meals or exploring local farmers markets.",
    interests: ["Travel", "Cooking", "Photography", "Music"],
    values: ["Family", "Empathy", "Sustainability"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=marcus456"
  },
  {
    id: 3,
    name: "Elena Rodriguez",
    age: 26,
    location: "San Jose, CA",
    bio: "Artist and outdoor adventurer. I paint abstracts in my studio during the week and escape to nature on weekends. Seeking someone with depth who appreciates both art and authenticity.",
    interests: ["Art", "Hiking", "Yoga", "Reading"],
    values: ["Creativity", "Honesty", "Adventure"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=elena789"
  }
];

function calculateMatchScore(userValues: string[], matchValues: string[]): number {
  if (!userValues.length || !matchValues.length) {
    return Math.floor(Math.random() * 20) + 75;
  }
  
  const sharedValues = userValues.filter(v => matchValues.includes(v));
  const baseScore = 60;
  const bonusPerMatch = 12;
  const score = Math.min(99, baseScore + (sharedValues.length * bonusPerMatch));
  return score;
}

interface MatchCardProps {
  match: DummyMatch;
  matchScore: number;
  onLike: () => void;
  onPass: () => void;
  onMessage: () => void;
}

function MatchCard({ match, matchScore, onLike, onPass, onMessage }: MatchCardProps) {
  return (
    <Card className="relative" data-testid={`card-match-${match.id}`}>
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full overflow-hidden bg-muted border-2 border-primary/20 shrink-0">
            <img 
              src={match.avatarUrl} 
              alt={match.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <CardTitle className="text-xl font-bold">
              {match.name}, {match.age}
            </CardTitle>
            <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
              <MapPin className="h-3 w-3" />
              {match.location}
            </div>
          </div>
        </div>
        <Badge className="bg-primary/10 text-primary border-primary/20" data-testid={`badge-score-${match.id}`}>
          {matchScore}% Match
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-foreground/80 leading-relaxed">{match.bio}</p>
        
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">Shared Values</p>
          <div className="flex flex-wrap gap-2">
            {match.values.map((value) => (
              <Badge key={value} variant="secondary" className="bg-secondary/10 text-secondary border-secondary/20">
                {value}
              </Badge>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">Interests</p>
          <div className="flex flex-wrap gap-2">
            {match.interests.map((interest) => (
              <Badge key={interest} variant="outline">
                {interest}
              </Badge>
            ))}
          </div>
        </div>

        <p className="text-xs text-center text-muted-foreground pt-2">
          Swipe right to like, left to pass
        </p>

        <div className="flex gap-3 pt-2">
          <Button 
            variant="outline" 
            className="flex-1" 
            onClick={(e) => { e.stopPropagation(); onPass(); }}
            data-testid={`button-pass-${match.id}`}
          >
            <X className="mr-2 h-4 w-4" />
            Pass
          </Button>
          <Button 
            variant="outline"
            className="flex-1"
            onClick={(e) => { e.stopPropagation(); onMessage(); }}
            data-testid={`button-message-${match.id}`}
          >
            <MessageCircle className="mr-2 h-4 w-4" />
            Message
          </Button>
          <Button 
            className="flex-1"
            onClick={(e) => { e.stopPropagation(); onLike(); }}
            data-testid={`button-like-${match.id}`}
          >
            <Heart className="mr-2 h-4 w-4 fill-current" />
            Like
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Matching() {
  const [, setLocation] = useLocation();
  const [savedProfile, setSavedProfile] = useState<any>(null);
  const [visibleMatches, setVisibleMatches] = useState<DummyMatch[]>(DUMMY_MATCHES);
  const [matchScores, setMatchScores] = useState<Record<number, number>>({});
  const [userId, setUserId] = useState<string | null>(null);
  const { toast } = useToast();
  const childRefs = useRef<Map<number, any>>(new Map());

  useEffect(() => {
    console.log("=== MATCHING PAGE LOADED ===");
    
    const storedUserId = localStorage.getItem("temp_user_id") || `user_${Date.now()}`;
    localStorage.setItem("temp_user_id", storedUserId);
    setUserId(storedUserId);
    
    const storedProfile = localStorage.getItem("temp_profile");
    if (storedProfile) {
      const parsed = JSON.parse(storedProfile);
      console.log("Found saved profile in localStorage:", parsed);
      setSavedProfile(parsed);
      
      const scores: Record<number, number> = {};
      DUMMY_MATCHES.forEach(match => {
        scores[match.id] = calculateMatchScore(parsed.values || [], match.values);
      });
      setMatchScores(scores);
    } else {
      console.log("No profile found in localStorage");
      const scores: Record<number, number> = {};
      DUMMY_MATCHES.forEach(match => {
        scores[match.id] = Math.floor(Math.random() * 20) + 75;
      });
      setMatchScores(scores);
    }
  }, []);

  const saveMatchToStorage = useCallback(async (match: DummyMatch, score: number): Promise<boolean> => {
    console.log("[MATCH] ===================");
    console.log("[MATCH] Saving match to storage");
    console.log("[MATCH] Current user ID:", userId);
    console.log("[MATCH] Match:", match.name, "(ID:", match.id, ")");
    console.log("[MATCH] Score:", score);
    
    if (!userId) {
      console.error("[MATCH] ERROR: No user ID - cannot save");
      return false;
    }
    
    const matchUserId = `match_${match.id}`;
    if (userId === matchUserId) {
      console.error("[MATCH] ERROR: Self-match prevented");
      return false;
    }
    
    const matchRecord = {
      matchId: match.id,
      matchedUserId: matchUserId,
      matchedUserName: match.name,
      matchScore: score,
      timestamp: Date.now(),
      status: "matched"
    };
    
    const localMatches = JSON.parse(localStorage.getItem("local_matches") || "[]");
    localMatches.push(matchRecord);
    localStorage.setItem("local_matches", JSON.stringify(localMatches));
    console.log("[MATCH] SUCCESS: Match saved to localStorage");
    console.log("[MATCH] Total local matches:", localMatches.length);
    
    if (isFirebaseConfigured) {
      try {
        console.log("[FIRESTORE] Attempting to sync to Firestore...");
        const firestoreData = {
          userId: userId,
          matchedUserId: matchUserId,
          matchedUserName: match.name,
          matchScore: score,
          timestamp: serverTimestamp(),
          status: "matched"
        };
        const docRef = await addDoc(collection(db, "matches"), firestoreData);
        console.log("[FIRESTORE] SUCCESS: Synced to Firestore with ID:", docRef.id);
      } catch (err: any) {
        console.warn("[FIRESTORE] Sync failed (localStorage backup exists):", err.message || err);
      }
    } else {
      console.log("[FIRESTORE] Skipped - Firebase not configured");
    }
    
    return true;
  }, [userId]);

  const handleLike = async (match: DummyMatch) => {
    console.log("[LIKE] ===================");
    console.log("[LIKE] LIKE ACTION TRIGGERED");
    console.log("[LIKE] User:", match.name);
    console.log("[LIKE] User ID:", match.id);
    console.log("[LIKE] Score:", matchScores[match.id]);
    console.log("[LIKE] Current visible matches:", visibleMatches.length);
    
    const saved = await saveMatchToStorage(match, matchScores[match.id] || 85);
    
    console.log("[LIKE] Removing card from deck...");
    setVisibleMatches(prev => {
      const updated = prev.filter(m => m.id !== match.id);
      console.log("[LIKE] Remaining matches:", updated.length);
      if (updated.length === 0) {
        console.log("[LIKE] Deck empty - will show refresh option");
      }
      return updated;
    });
    
    if (saved) {
      console.log("[LIKE] Showing toast notification and auto-opening chat");
      toast({
        title: "It's a Match!",
        description: `You matched with ${match.name}! Opening chat...`,
      });
      
      setTimeout(() => {
        console.log("[LIKE] Auto-navigating to chat with match ID:", match.id);
        setLocation(`/messages/${match.id}`);
      }, 1500);
    } else {
      console.log("[LIKE] Match not saved - showing error toast");
      toast({
        title: "Like recorded",
        description: `You liked ${match.name}`,
        variant: "default"
      });
    }
  };

  const handlePass = (match: DummyMatch) => {
    console.log("[PASS] ===================");
    console.log("[PASS] PASS ACTION TRIGGERED");
    console.log("[PASS] User:", match.name);
    console.log("[PASS] User ID:", match.id);
    console.log("[PASS] Current visible matches:", visibleMatches.length);
    
    console.log("[PASS] Removing card from deck (no match saved)...");
    setVisibleMatches(prev => {
      const updated = prev.filter(m => m.id !== match.id);
      console.log("[PASS] Remaining matches:", updated.length);
      if (updated.length === 0) {
        console.log("[PASS] Deck empty - will show refresh option");
      }
      return updated;
    });
  };

  const handleMessage = (match: DummyMatch) => {
    console.log("[MESSAGE] Opening chat with:", match.name);
    console.log("[MESSAGE] Match ID:", match.id);
    setLocation(`/messages/${match.id}`);
  };

  const refreshMatches = () => {
    console.log("[REFRESH] ===================");
    console.log("[REFRESH] Refreshing match deck");
    console.log("[REFRESH] Loading", DUMMY_MATCHES.length, "profiles");
    
    setVisibleMatches(DUMMY_MATCHES);
    
    if (savedProfile?.values) {
      const scores: Record<number, number> = {};
      DUMMY_MATCHES.forEach(match => {
        scores[match.id] = calculateMatchScore(savedProfile.values, match.values);
      });
      setMatchScores(scores);
      console.log("[REFRESH] Recalculated match scores");
    }
    
    toast({
      title: "Matches refreshed",
      description: `Found ${DUMMY_MATCHES.length} new profiles to explore!`,
    });
    console.log("[REFRESH] Complete");
  };

  const onSwipe = (direction: string, match: DummyMatch) => {
    console.log("[SWIPE] ===================");
    console.log("[SWIPE] Direction:", direction);
    console.log("[SWIPE] User:", match.name);
    
    if (direction === "right") {
      console.log("[SWIPE] Triggering LIKE action");
      handleLike(match);
    } else if (direction === "left") {
      console.log("[SWIPE] Triggering PASS action");
      handlePass(match);
    }
  };

  const onCardLeftScreen = (matchId: number) => {
    console.log("[SWIPE] Card animation complete, ID:", matchId);
  };

  return (
    <div className="min-h-screen bg-background pb-8">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b p-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img 
              src={trustsparkLogo} 
              alt="TrustSpark" 
              className="h-8 w-auto object-contain"
              data-testid="img-logo"
            />
            <h1 className="text-xl font-bold">Your Matches</h1>
          </div>
          <Button variant="outline" size="sm" onClick={() => setLocation("/profile")} data-testid="button-view-profile">
            <User className="mr-2 h-4 w-4" />
            Profile
          </Button>
        </div>
      </header>

      <div className="container mx-auto p-4 max-w-2xl space-y-6">
        {savedProfile && (
          <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
            <p className="text-sm text-primary font-medium">
              Profile saved! Welcome{savedProfile.location ? ` from ${savedProfile.location}` : ""}!
            </p>
          </div>
        )}

        {visibleMatches.length > 0 ? (
          <>
            <p className="text-muted-foreground text-center">
              {visibleMatches.length} {visibleMatches.length === 1 ? "person" : "people"} who share your values
            </p>

            <div className="space-y-6">
              {visibleMatches.map((match) => (
                <TinderCard
                  key={match.id}
                  ref={(ref: any) => childRefs.current.set(match.id, ref)}
                  onSwipe={(dir) => onSwipe(dir, match)}
                  onCardLeftScreen={() => onCardLeftScreen(match.id)}
                  preventSwipe={["up", "down"]}
                  swipeRequirementType="position"
                  swipeThreshold={100}
                  className="cursor-grab"
                >
                  <MatchCard
                    match={match}
                    matchScore={matchScores[match.id] || 85}
                    onLike={() => handleLike(match)}
                    onPass={() => handlePass(match)}
                    onMessage={() => handleMessage(match)}
                  />
                </TinderCard>
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <img 
              src={trustsparkLogo} 
              alt="TrustSpark" 
              className="h-16 w-auto object-contain mx-auto mb-4"
            />
            <h2 className="text-xl font-bold mb-2">No More Matches</h2>
            <p className="text-muted-foreground mb-6">
              You've seen everyone! Check back later for new people.
            </p>
            <Button onClick={refreshMatches} data-testid="button-refresh-matches">
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh Matches
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
