import { useEffect, useState, useRef } from "react";
import TinderCard from "react-tinder-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, X, User, MessageCircle, MapPin } from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import trustsparkLogo from "@assets/trustspark_logo_1766979946297.jpg";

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

  const saveMatchToFirestore = async (match: DummyMatch, score: number) => {
    console.log("[FIRESTORE] ===================");
    console.log("[FIRESTORE] Saving match to Firestore");
    console.log("[FIRESTORE] Current user ID:", userId);
    
    if (!userId) {
      console.error("[FIRESTORE] No user ID - cannot save");
      return;
    }
    
    const matchUserId = `match_${match.id}`;
    if (userId === matchUserId) {
      console.error("[FIRESTORE] Self-match prevented");
      return;
    }
    
    const matchData = {
      userId: userId,
      matchedUserId: matchUserId,
      matchedUserName: match.name,
      matchScore: score,
      timestamp: serverTimestamp(),
      status: "matched"
    };
    console.log("[FIRESTORE] Match data:", { ...matchData, timestamp: "serverTimestamp()" });
    
    try {
      const docRef = await addDoc(collection(db, "matches"), matchData);
      console.log("[FIRESTORE] SUCCESS - Match saved with ID:", docRef.id);
    } catch (err: any) {
      console.error("[FIRESTORE] FAILED:", err.message || err);
      console.log("[FIRESTORE] Using localStorage fallback...");
      const localMatches = JSON.parse(localStorage.getItem("local_matches") || "[]");
      localMatches.push({
        matchId: match.id,
        matchName: match.name,
        matchScore: score,
        timestamp: Date.now()
      });
      localStorage.setItem("local_matches", JSON.stringify(localMatches));
      console.log("[FIRESTORE] Match saved to localStorage");
    }
  };

  const handleLike = async (match: DummyMatch) => {
    console.log("[MATCH] ===================");
    console.log("[MATCH] LIKE ACTION TRIGGERED");
    console.log("[MATCH] User:", match.name);
    console.log("[MATCH] User ID:", match.id);
    console.log("[MATCH] Score:", matchScores[match.id]);
    console.log("[MATCH] Current visible matches:", visibleMatches.length);
    
    await saveMatchToFirestore(match, matchScores[match.id] || 85);
    
    console.log("[MATCH] Removing card from deck...");
    setVisibleMatches(prev => {
      const updated = prev.filter(m => m.id !== match.id);
      console.log("[MATCH] Remaining matches:", updated.length);
      return updated;
    });
    
    console.log("[MATCH] Showing toast notification");
    toast({
      title: "Matched!",
      description: `You matched with ${match.name}!`,
    });
  };

  const handlePass = (match: DummyMatch) => {
    console.log("[MATCH] ===================");
    console.log("[MATCH] PASS ACTION TRIGGERED");
    console.log("[MATCH] User:", match.name);
    console.log("[MATCH] User ID:", match.id);
    console.log("[MATCH] Current visible matches:", visibleMatches.length);
    
    console.log("[MATCH] Removing card from deck (no match saved)...");
    setVisibleMatches(prev => {
      const updated = prev.filter(m => m.id !== match.id);
      console.log("[MATCH] Remaining matches:", updated.length);
      return updated;
    });
  };

  const handleMessage = (match: DummyMatch) => {
    console.log("=== MESSAGE ===");
    console.log("Opening messages for:", match.name);
    console.log("Match ID:", match.id);
    setLocation(`/messages/${match.id}`);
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
            <Button onClick={() => setVisibleMatches(DUMMY_MATCHES)} data-testid="button-refresh-matches">
              Refresh Matches
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
