import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, X, User } from "lucide-react";
import { useLocation } from "wouter";

const DUMMY_MATCHES = [
  {
    id: 1,
    name: "Sarah Chen",
    age: 28,
    location: "San Francisco, CA",
    matchScore: 95,
    bio: "Tech enthusiast and coffee lover.",
    interests: ["Reading", "Coffee", "Hiking"]
  },
  {
    id: 2,
    name: "Marcus Johnson",
    age: 32,
    location: "Oakland, CA",
    matchScore: 88,
    bio: "Avid traveler and foodie.",
    interests: ["Travel", "Cooking", "Photography"]
  },
  {
    id: 3,
    name: "Elena Rodriguez",
    age: 26,
    location: "San Jose, CA",
    matchScore: 92,
    bio: "Artist and outdoor adventurer.",
    interests: ["Art", "Hiking", "Yoga"]
  }
];

export default function Matching() {
  const [, setLocation] = useLocation();

  console.log("Rendering Matching page with dummy data");

  return (
    <div className="container mx-auto p-4 max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Your Matches</h1>
        <Button variant="outline" onClick={() => setLocation("/profile")}>
          <User className="mr-2 h-4 w-4" />
          Profile
        </Button>
      </div>

      <div className="grid gap-6">
        {DUMMY_MATCHES.map((match) => (
          <Card key={match.id} className="hover-elevate">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
              <CardTitle className="text-xl font-bold">
                {match.name}, {match.age}
              </CardTitle>
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                {match.matchScore}% Match
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground mb-4">
                {match.location}
              </div>
              <p className="text-sm mb-4">{match.bio}</p>
              <div className="flex flex-wrap gap-2 mb-6">
                {match.interests.map((interest) => (
                  <Badge key={interest} variant="outline">
                    {interest}
                  </Badge>
                ))}
              </div>
              <div className="flex gap-4">
                <Button variant="outline" className="flex-1" size="lg">
                  <X className="mr-2 h-4 w-4" />
                  Pass
                </Button>
                <Button className="flex-1" size="lg">
                  <Heart className="mr-2 h-4 w-4 fill-current" />
                  Like
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
