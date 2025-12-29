import { useEffect, useState } from "react";
import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, X, User, MessageCircle, MapPin, Sparkles } from "lucide-react";
import { useLocation } from "wouter";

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
  },
  {
    id: 4,
    name: "Jordan Kim",
    age: 29,
    location: "Palo Alto, CA",
    bio: "Software engineer by day, musician by night. I believe in work-life balance and making meaningful connections. Let's grab coffee and talk about life's big questions.",
    interests: ["Music", "Tech", "Coffee", "Gaming"],
    values: ["Ambition", "Creativity", "Honesty"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=jordan101"
  },
  {
    id: 5,
    name: "Taylor Brooks",
    age: 31,
    location: "Berkeley, CA",
    bio: "Environmental scientist passionate about sustainability. I love farmers markets, beach cleanups, and cozy nights in with a good book. Looking for someone who cares about our planet.",
    interests: ["Reading", "Hiking", "Cooking", "Travel"],
    values: ["Sustainability", "Empathy", "Family"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=taylor202"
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

interface SwipeableCardProps {
  match: DummyMatch;
  matchScore: number;
  onLike: () => void;
  onPass: () => void;
  onMessage: () => void;
}

function SwipeableCard({ match, matchScore, onLike, onPass, onMessage }: SwipeableCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-15, 15]);
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0.5, 1, 1, 1, 0.5]);
  
  const likeOpacity = useTransform(x, [0, 100], [0, 1]);
  const passOpacity = useTransform(x, [-100, 0], [1, 0]);

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (info.offset.x > 100) {
      onLike();
    } else if (info.offset.x < -100) {
      onPass();
    }
  };

  return (
    <motion.div
      style={{ x, rotate, opacity }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      onDragEnd={handleDragEnd}
      whileTap={{ cursor: "grabbing" }}
      className="cursor-grab touch-none"
    >
      <Card className="relative overflow-hidden" data-testid={`card-match-${match.id}`}>
        <motion.div 
          className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full font-bold z-10"
          style={{ opacity: likeOpacity }}
        >
          LIKE
        </motion.div>
        <motion.div 
          className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded-full font-bold z-10"
          style={{ opacity: passOpacity }}
        >
          PASS
        </motion.div>
        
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
    </motion.div>
  );
}

export default function Matching() {
  const [, setLocation] = useLocation();
  const [savedProfile, setSavedProfile] = useState<any>(null);
  const [visibleMatches, setVisibleMatches] = useState<DummyMatch[]>(DUMMY_MATCHES);
  const [matchScores, setMatchScores] = useState<Record<number, number>>({});

  useEffect(() => {
    console.log("=== MATCHING PAGE LOADED ===");
    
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

  const handleLike = (match: DummyMatch) => {
    console.log("=== LIKED ===");
    console.log("Match:", match.name);
    console.log("Match ID:", match.id);
    console.log("Match Score:", matchScores[match.id]);
  };

  const handlePass = (match: DummyMatch) => {
    console.log("=== PASSED ===");
    console.log("Match:", match.name);
    console.log("Match ID:", match.id);
    setVisibleMatches(prev => prev.filter(m => m.id !== match.id));
  };

  const handleMessage = (match: DummyMatch) => {
    console.log("=== MESSAGE ===");
    console.log("Opening messages for:", match.name);
    console.log("Match ID:", match.id);
    setLocation(`/messages/${match.id}`);
  };

  return (
    <div className="min-h-screen bg-background pb-8">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b p-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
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

            <div className="grid gap-6">
              {visibleMatches.map((match) => (
                <SwipeableCard
                  key={match.id}
                  match={match}
                  matchScore={matchScores[match.id] || 85}
                  onLike={() => handleLike(match)}
                  onPass={() => handlePass(match)}
                  onMessage={() => handleMessage(match)}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <Sparkles className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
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
