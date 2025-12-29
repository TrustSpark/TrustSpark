import { useEffect, useState } from "react";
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
  matchScore: number;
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
    matchScore: 95,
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
    matchScore: 88,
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
    matchScore: 92,
    bio: "Artist and outdoor adventurer. I paint abstracts in my studio during the week and escape to nature on weekends. Seeking someone with depth who appreciates both art and authenticity.",
    interests: ["Art", "Hiking", "Yoga", "Reading"],
    values: ["Creativity", "Honesty", "Adventure"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=elena789"
  }
];

export default function Matching() {
  const [, setLocation] = useLocation();
  const [savedProfile, setSavedProfile] = useState<any>(null);

  useEffect(() => {
    console.log("=== MATCHING PAGE LOADED ===");
    
    const storedProfile = localStorage.getItem("temp_profile");
    if (storedProfile) {
      const parsed = JSON.parse(storedProfile);
      console.log("Found saved profile in localStorage:", parsed);
      setSavedProfile(parsed);
    } else {
      console.log("No profile found in localStorage");
    }
  }, []);

  const handleLike = (match: DummyMatch) => {
    console.log("Liked:", match.name);
  };

  const handlePass = (match: DummyMatch) => {
    console.log("Passed:", match.name);
  };

  const handleMessage = (match: DummyMatch) => {
    console.log("Opening messages for:", match.name);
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
              Profile saved! Welcome, {savedProfile.location ? `from ${savedProfile.location}` : "new user"}!
            </p>
          </div>
        )}

        <p className="text-muted-foreground text-center">
          We found {DUMMY_MATCHES.length} people who share your values
        </p>

        <div className="grid gap-6">
          {DUMMY_MATCHES.map((match) => (
            <Card key={match.id} className="overflow-hidden" data-testid={`card-match-${match.id}`}>
              <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden bg-muted border-2 border-primary/20">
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
                  {match.matchScore}% Match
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

                <div className="flex gap-3 pt-2">
                  <Button 
                    variant="outline" 
                    className="flex-1" 
                    onClick={() => handlePass(match)}
                    data-testid={`button-pass-${match.id}`}
                  >
                    <X className="mr-2 h-4 w-4" />
                    Pass
                  </Button>
                  <Button 
                    variant="outline"
                    className="flex-1"
                    onClick={() => handleMessage(match)}
                    data-testid={`button-message-${match.id}`}
                  >
                    <MessageCircle className="mr-2 h-4 w-4" />
                    Message
                  </Button>
                  <Button 
                    className="flex-1"
                    onClick={() => handleLike(match)}
                    data-testid={`button-like-${match.id}`}
                  >
                    <Heart className="mr-2 h-4 w-4 fill-current" />
                    Like
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
