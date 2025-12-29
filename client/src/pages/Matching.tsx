import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Heart, X, User, MessageCircle, MapPin, RefreshCw, Sparkles, Flame, ThumbsDown, Globe, Languages, Undo2, Play, Pause, Volume2 } from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp, getDocs, query, where, doc, getDoc, setDoc } from "firebase/firestore";
import trustsparkLogo from "@assets/trustspark_logo_1766979946297.jpg";

interface DuelProfile {
  id: number;
  name: string;
  age: number;
  location: string;
  bio: string;
  interests: string[];
  values: string[];
  avatarUrl: string;
  country: string;
  languages: string[];
  gender?: string;
  genderPreference?: string[];
  voiceIntroUrl?: string;
}

const ALL_PROFILES: DuelProfile[] = [
  {
    id: 1,
    name: "Sarah Chen",
    age: 28,
    location: "San Francisco, CA",
    bio: "Tech enthusiast and coffee lover. Hiking in Marin or trying new restaurants.",
    interests: ["Hiking", "Coffee", "Tech", "Travel"],
    values: ["Honesty", "Adventure", "Creativity"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=sarah123",
    country: "United States",
    languages: ["English", "Mandarin"],
    gender: "women",
    genderPreference: ["men"]
  },
  {
    id: 2,
    name: "Marcus Johnson",
    age: 32,
    location: "Oakland, CA",
    bio: "Avid traveler and foodie. 30 countries and counting!",
    interests: ["Travel", "Cooking", "Photography", "Music"],
    values: ["Family", "Empathy", "Sustainability"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=marcus456",
    country: "United States",
    languages: ["English", "Spanish", "French"],
    gender: "men",
    genderPreference: ["women"]
  },
  {
    id: 3,
    name: "Elena Rodriguez",
    age: 26,
    location: "San Jose, CA",
    bio: "Artist and outdoor adventurer. Abstracts by week, nature on weekends.",
    interests: ["Art", "Hiking", "Yoga", "Reading"],
    values: ["Creativity", "Honesty", "Adventure"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=elena789",
    country: "Mexico",
    languages: ["Spanish", "English"],
    gender: "women",
    genderPreference: ["men", "women"]
  },
  {
    id: 4,
    name: "James Park",
    age: 29,
    location: "Berkeley, CA",
    bio: "Software engineer who loves hiking and board games.",
    interests: ["Tech", "Hiking", "Gaming", "Coffee"],
    values: ["Honesty", "Growth", "Family"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=james101",
    country: "United States",
    languages: ["English", "Korean"],
    gender: "men",
    genderPreference: ["women"]
  },
  {
    id: 5,
    name: "Mia Thompson",
    age: 27,
    location: "Palo Alto, CA",
    bio: "Startup founder passionate about sustainability and yoga.",
    interests: ["Yoga", "Sustainability", "Travel", "Reading"],
    values: ["Sustainability", "Ambition", "Empathy"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=mia202",
    country: "Canada",
    languages: ["English", "French"],
    gender: "women",
    genderPreference: ["men"]
  },
  {
    id: 6,
    name: "David Kim",
    age: 31,
    location: "Mountain View, CA",
    bio: "Photographer capturing moments and cooking Korean food.",
    interests: ["Photography", "Cooking", "Music", "Art"],
    values: ["Creativity", "Family", "Trust"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=david303",
    country: "Japan",
    languages: ["Japanese", "English", "Korean"],
    gender: "men",
    genderPreference: ["women"]
  },
  {
    id: 7,
    name: "Olivia Martinez",
    age: 25,
    location: "San Diego, CA",
    bio: "Beach lover and marine biologist. Saving the oceans one dive at a time.",
    interests: ["Diving", "Travel", "Science", "Photography"],
    values: ["Sustainability", "Curiosity", "Honesty"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=olivia707",
    country: "United States",
    languages: ["English", "Spanish"],
    gender: "women",
    genderPreference: ["men"]
  },
  {
    id: 8,
    name: "Ryan Mitchell",
    age: 30,
    location: "Portland, OR",
    bio: "Craft beer enthusiast and weekend hiker. Dog dad to a golden retriever.",
    interests: ["Hiking", "Craft Beer", "Dogs", "Music"],
    values: ["Adventure", "Loyalty", "Humor"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=ryan808",
    country: "United States",
    languages: ["English"],
    gender: "men",
    genderPreference: ["women"]
  },
  {
    id: 9,
    name: "Sophia Williams",
    age: 29,
    location: "Seattle, WA",
    bio: "UX designer who loves rainy days and good coffee. Always reading something new.",
    interests: ["Design", "Coffee", "Reading", "Art"],
    values: ["Creativity", "Empathy", "Growth"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=sophia909",
    country: "United States",
    languages: ["English", "German"],
    gender: "women",
    genderPreference: ["all"]
  },
  {
    id: 10,
    name: "Daniel Garcia",
    age: 33,
    location: "Los Angeles, CA",
    bio: "Film producer and aspiring chef. Making movies and meals with passion.",
    interests: ["Film", "Cooking", "Travel", "Music"],
    values: ["Creativity", "Ambition", "Family"],
    avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=daniel1010",
    country: "United States",
    languages: ["English", "Spanish"],
    gender: "men",
    genderPreference: ["women"]
  }
];

interface UserProfile {
  values: string[];
  interests: string[];
  location: string;
  country?: string;
  languages?: string[];
  gender?: string[];
  genderPreference?: string[];
}

function getSharedLanguages(userLangs: string[], profileLangs: string[]): string[] {
  return userLangs.filter(l => profileLangs.includes(l));
}

function filterProfilesByPreferences(
  profiles: DuelProfile[], 
  userProfile: UserProfile | null,
  excludeIds: (number | string)[] = [],
  currentUserId?: string | null
): DuelProfile[] {
  console.log("[FILTER] ========================================");
  console.log("[FILTER] Input profiles:", profiles.length);
  console.log("[FILTER] Exclude IDs:", excludeIds);
  console.log("[FILTER] Current user ID:", currentUserId || "not set");
  
  if (!userProfile) {
    console.log("[FILTER] No user profile, returning all profiles");
    return profiles;
  }
  
  console.log("[FILTER] User country:", userProfile.country || "not set");
  console.log("[FILTER] User languages:", userProfile.languages || []);
  console.log("[FILTER] User gender:", userProfile.gender || []);
  console.log("[FILTER] User gender preference (showMe):", userProfile.genderPreference || ["all"]);
  
  let filtered = [...profiles];
  
  if (currentUserId) {
    const beforeSelf = filtered.length;
    filtered = filtered.filter(p => String(p.id) !== currentUserId);
    console.log("[FILTER] After self exclusion:", filtered.length, "(removed", beforeSelf - filtered.length, ")");
  }
  
  if (excludeIds.length > 0) {
    const beforeExclude = filtered.length;
    filtered = filtered.filter(p => !excludeIds.includes(p.id) && !excludeIds.includes(String(p.id)));
    console.log("[FILTER] After matched/excluded:", filtered.length, "(removed", beforeExclude - filtered.length, ")");
  }
  
  const genderPref = userProfile.genderPreference || ["all"];
  if (!genderPref.includes("all") && genderPref.length > 0) {
    console.log("[FILTER] Applying gender filter for:", genderPref);
    filtered = filtered.filter(p => {
      const match = !p.gender || genderPref.includes(p.gender);
      console.log(`[FILTER]   - ${p.name} (${p.gender || "unknown"}): ${match ? "PASS" : "FAIL"}`);
      return match;
    });
    console.log("[FILTER] After gender filter:", filtered.length, "profiles");
  } else {
    console.log("[FILTER] Gender preference is 'all', skipping gender filter");
  }
  
  const userGenders = userProfile.gender || [];
  if (userGenders.length > 0) {
    console.log("[FILTER] Applying mutual compatibility filter for user genders:", userGenders);
    const beforeMutual = filtered.length;
    filtered = filtered.filter(p => {
      const profileShowMe = p.genderPreference || ["all"];
      if (profileShowMe.includes("all")) {
        console.log(`[FILTER]   - ${p.name} showMe: all -> MUTUAL PASS`);
        return true;
      }
      const isMutual = userGenders.some(g => profileShowMe.includes(g));
      console.log(`[FILTER]   - ${p.name} showMe: [${profileShowMe.join(",")}] -> ${isMutual ? "MUTUAL PASS" : "MUTUAL FAIL"}`);
      return isMutual;
    });
    console.log("[FILTER] After mutual compatibility filter:", filtered.length, "(removed", beforeMutual - filtered.length, ")");
  } else {
    console.log("[FILTER] User has no gender set, skipping mutual compatibility filter");
  }
  
  if (userProfile.languages && userProfile.languages.length > 0) {
    const langFiltered = filtered.filter(p => {
      const shared = getSharedLanguages(userProfile.languages!, p.languages);
      return shared.length > 0;
    });
    if (langFiltered.length >= 2) {
      filtered = langFiltered;
      console.log("[FILTER] After language filter:", filtered.length, "profiles");
    } else {
      console.log("[FILTER] Language filter would leave <2 profiles, skipping");
    }
  }
  
  console.log("[FILTER] Final result:", filtered.length, "profiles");
  filtered.forEach(p => console.log(`[FILTER]   - ${p.name} (${p.gender}, ${p.location})`));
  console.log("[FILTER] ========================================");
  
  return filtered;
}

function getSharedValues(userValues: string[], profileValues: string[]): string[] {
  return userValues.filter(v => profileValues.includes(v));
}

function calculateMatchScore(userValues: string[], profileValues: string[]): number {
  if (!userValues.length || !profileValues.length) {
    return Math.floor(Math.random() * 20) + 75;
  }
  const shared = getSharedValues(userValues, profileValues);
  const baseScore = 60;
  const bonusPerMatch = 12;
  return Math.min(99, baseScore + (shared.length * bonusPerMatch));
}

interface DuelCardProps {
  profile: DuelProfile;
  userProfile: UserProfile | null;
  onSpark: () => void;
  onFizzle: () => void;
  onViewProfile: () => void;
  isSelected: "spark" | "fizzle" | null;
  side: "left" | "right";
}

function DuelCard({ profile, userProfile, onSpark, onFizzle, onViewProfile, isSelected, side }: DuelCardProps) {
  const sharedValues = userProfile ? getSharedValues(userProfile.values, profile.values) : [];
  const matchScore = userProfile ? calculateMatchScore(userProfile.values, profile.values) : 85;

  return (
    <Card 
      className={`relative flex flex-col h-full transition-all duration-500 ${
        isSelected === "spark" 
          ? "ring-4 ring-green-500 bg-green-500/10 scale-[1.02] shadow-lg shadow-green-500/20" 
          : isSelected === "fizzle" 
            ? "ring-2 ring-red-500/60 bg-red-500/10 opacity-50 scale-95" 
            : ""
      }`}
      style={{
        animation: isSelected === "spark" ? "sparkPulse 0.6s ease-out" : 
                   isSelected === "fizzle" ? "fizzleFade 0.4s ease-out" : "none"
      }}
      data-testid={`card-duel-${side}`}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center gap-3">
          <button
            onClick={onViewProfile}
            className="w-14 h-14 rounded-full overflow-hidden bg-muted border-2 border-primary/20 shrink-0 cursor-pointer hover:border-primary transition-colors"
            data-testid={`button-view-profile-${side}`}
          >
            <img 
              src={profile.avatarUrl} 
              alt={profile.name}
              className="w-full h-full object-cover"
            />
          </button>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg font-bold truncate">
              {profile.name}, {profile.age}
            </CardTitle>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" />
              <span className="truncate">{profile.location}</span>
            </div>
          </div>
          <Badge className="bg-primary/10 text-primary border-primary/20 shrink-0">
            {matchScore}%
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col gap-3 pt-0">
        <p className="text-sm text-muted-foreground line-clamp-2">{profile.bio}</p>
        
        {sharedValues.length > 0 && (
          <div>
            <p className="text-xs font-medium text-green-600 dark:text-green-400 mb-1 flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              Shared Values
            </p>
            <div className="flex flex-wrap gap-1">
              {sharedValues.map((value) => (
                <Badge 
                  key={value} 
                  variant="secondary" 
                  className="bg-green-500/10 text-green-700 dark:text-green-300 border-green-500/20 text-xs"
                >
                  {value}
                </Badge>
              ))}
            </div>
          </div>
        )}
        
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1">Values</p>
          <div className="flex flex-wrap gap-1">
            {profile.values.filter(v => !sharedValues.includes(v)).map((value) => (
              <Badge key={value} variant="outline" className="text-xs">
                {value}
              </Badge>
            ))}
          </div>
        </div>

        <div className="mt-auto pt-2 flex gap-2">
          <Button 
            variant={isSelected === "spark" ? "default" : "outline"}
            className={`flex-1 ${isSelected === "spark" ? "bg-green-600 hover:bg-green-700" : ""}`}
            onClick={onSpark}
            data-testid={`button-spark-${side}`}
          >
            <Flame className="h-4 w-4 mr-1" />
            Spark
          </Button>
          <Button 
            variant={isSelected === "fizzle" ? "destructive" : "outline"}
            className="flex-1"
            onClick={onFizzle}
            data-testid={`button-fizzle-${side}`}
          >
            <ThumbsDown className="h-4 w-4 mr-1" />
            Fizzle
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

interface UndoState {
  action: "spark" | "fizzle";
  profile: DuelProfile;
  side: "left" | "right";
  previousPair: [DuelProfile, DuelProfile];
  timestamp: number;
}

export default function Matching() {
  const [, setLocation] = useLocation();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [duelPair, setDuelPair] = useState<[DuelProfile, DuelProfile] | null>(null);
  const [availableProfiles, setAvailableProfiles] = useState<DuelProfile[]>([]);
  const [processedIds, setProcessedIds] = useState<Set<number>>(new Set());
  const [userId, setUserId] = useState<string | null>(null);
  const [leftSelection, setLeftSelection] = useState<"spark" | "fizzle" | null>(null);
  const [rightSelection, setRightSelection] = useState<"spark" | "fizzle" | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [keptProfile, setKeptProfile] = useState<DuelProfile | null>(null);
  const [viewingProfile, setViewingProfile] = useState<DuelProfile | null>(null);
  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const [showUndo, setShowUndo] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioRef, setAudioRef] = useState<HTMLAudioElement | null>(null);
  const [matchesCount, setMatchesCount] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    const updateMatchesCount = () => {
      const mutualMatches = localStorage.getItem("mutual_matches");
      const localMatches = localStorage.getItem("local_matches");
      const matchSet = new Set<string>();
      
      if (mutualMatches) {
        try {
          JSON.parse(mutualMatches).forEach((m: any) => matchSet.add(String(m.matchId)));
        } catch (e) {}
      }
      if (localMatches) {
        try {
          JSON.parse(localMatches).forEach((m: any) => matchSet.add(String(m.matchId)));
        } catch (e) {}
      }
      
      setMatchesCount(matchSet.size);
    };
    
    updateMatchesCount();
    const interval = setInterval(updateMatchesCount, 2000);
    return () => clearInterval(interval);
  }, []);

  const handlePlayVoiceIntro = (url: string) => {
    if (audioRef) {
      audioRef.pause();
      setAudioRef(null);
      setIsPlayingAudio(false);
      return;
    }
    
    const audio = new Audio(url);
    audio.onended = () => {
      setIsPlayingAudio(false);
      setAudioRef(null);
    };
    audio.onerror = () => {
      toast({
        title: "Playback Error",
        description: "Could not play voice intro",
        variant: "destructive"
      });
      setIsPlayingAudio(false);
      setAudioRef(null);
    };
    audio.play();
    setAudioRef(audio);
    setIsPlayingAudio(true);
  };

  useEffect(() => {
    if (!viewingProfile && audioRef) {
      audioRef.pause();
      setAudioRef(null);
      setIsPlayingAudio(false);
    }
  }, [viewingProfile]);

  const loadProfilesFromFirestore = async (): Promise<DuelProfile[]> => {
    console.log("[FIRESTORE] Loading profiles...");
    
    if (!isFirebaseConfigured()) {
      console.log("[FIRESTORE] Firebase not configured or auth failed, using fallback profiles");
      return ALL_PROFILES;
    }
    
    try {
      const timeoutPromise = new Promise<null>((_, reject) => 
        setTimeout(() => reject(new Error("Firestore timeout")), 500)
      );
      
      const profilesRef = collection(db, "profiles");
      const snapshotPromise = getDocs(profilesRef);
      
      const snapshot = await Promise.race([snapshotPromise, timeoutPromise]) as any;
      
      if (!snapshot || snapshot.empty) {
        console.log("[FIRESTORE] No profiles found, using fallback");
        return ALL_PROFILES;
      }
      
      const firestoreProfiles: DuelProfile[] = [];
      const currentUserId = localStorage.getItem("temp_user_id");
      
      snapshot.forEach((doc: any) => {
        const data = doc.data();
        if (doc.id !== currentUserId) {
          firestoreProfiles.push({
            id: parseInt(doc.id.replace(/\D/g, '')) || Math.floor(Math.random() * 10000),
            name: data.name || "Anonymous",
            age: data.age || 25,
            location: data.location || "Unknown",
            bio: data.bio || "",
            interests: data.interests || [],
            values: data.values || [],
            avatarUrl: data.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${doc.id}`,
            country: data.country || "",
            languages: data.languages || ["English"],
            voiceIntroUrl: data.voiceIntroUrl || undefined
          });
        }
      });
      
      console.log("[FIRESTORE] Loaded", firestoreProfiles.length, "profiles from Firestore");
      
      if (firestoreProfiles.length < 2) {
        console.log("[FIRESTORE] Not enough Firestore profiles, merging with fallback");
        const combined = [...firestoreProfiles, ...ALL_PROFILES];
        const uniqueById = combined.filter((p, i, arr) => 
          arr.findIndex(x => x.id === p.id) === i
        );
        return uniqueById;
      }
      
      return firestoreProfiles;
    } catch (err: any) {
      console.warn("[FIRESTORE] Failed to load profiles:", err.message);
      return ALL_PROFILES;
    }
  };

  useEffect(() => {
    console.log("[DUEL] ===================");
    console.log("[DUEL] Matching page loaded");
    
    const storedUserId = localStorage.getItem("temp_user_id") || `user_${Date.now()}`;
    localStorage.setItem("temp_user_id", storedUserId);
    setUserId(storedUserId);
    
    const storedProfile = localStorage.getItem("temp_profile");
    let loadedProfile: UserProfile | null = null;
    if (storedProfile) {
      const parsed = JSON.parse(storedProfile);
      console.log("[DUEL] User profile loaded:", parsed);
      const genderVal = parsed.gender;
      let genderArray: string[] = [];
      if (Array.isArray(genderVal)) {
        genderArray = genderVal;
      } else if (typeof genderVal === "string" && genderVal) {
        genderArray = [genderVal];
      }
      loadedProfile = {
        values: parsed.values || [],
        interests: parsed.interests || [],
        location: parsed.location || "",
        country: parsed.country,
        languages: parsed.languages || [],
        gender: genderArray,
        genderPreference: parsed.genderPreference || ["all"]
      };
      setUserProfile(loadedProfile);
    }

    const processed = JSON.parse(localStorage.getItem("processed_profiles") || "[]");
    
    const getMatchedProfileIds = (): number[] => {
      const matchedIdSet = new Set<number>();
      const mutualMatches = localStorage.getItem("mutual_matches");
      const localMatches = localStorage.getItem("local_matches");
      
      if (mutualMatches) {
        try {
          const parsed = JSON.parse(mutualMatches);
          parsed.forEach((m: any) => {
            if (m.matchId) matchedIdSet.add(Number(m.matchId));
          });
        } catch (e) {}
      }
      
      if (localMatches) {
        try {
          const parsed = JSON.parse(localMatches);
          parsed.forEach((m: any) => {
            if (m.matchId) matchedIdSet.add(Number(m.matchId));
          });
        } catch (e) {}
      }
      
      const matchedIds = Array.from(matchedIdSet);
      console.log("[DUEL] Already matched profile IDs (unique):", matchedIds);
      return matchedIds;
    };
    
    const matchedIds = getMatchedProfileIds();
    const allExcluded = new Set([...processed, ...matchedIds]);
    setProcessedIds(allExcluded);
    
    const initProfiles = async () => {
      console.log("[DUEL] Initializing profiles...");
      const profiles = await loadProfilesFromFirestore();
      console.log("[DUEL] Total profiles loaded:", profiles.length);
      profiles.forEach(p => console.log(`[DUEL] Profile: ${p.name} (ID: ${p.id}, Gender: ${p.gender})`));
      
      const currentUserId = localStorage.getItem("temp_user_id");
      const filteredProfiles = filterProfilesByPreferences(profiles, loadedProfile, matchedIds, currentUserId);
      console.log("[DUEL] After filtering by preferences:", filteredProfiles.length);
      
      setAvailableProfiles(filteredProfiles);
      setIsLoading(false);
      
      if (filteredProfiles.length < 2) {
        toast({
          title: "No duels available",
          description: "Adjust preferences or invite friends?",
          variant: "destructive"
        });
      }
    };
    
    initProfiles();
  }, []);

  useEffect(() => {
    if (!isLoading && availableProfiles.length > 0 && !duelPair) {
      loadNextPair();
    }
  }, [isLoading, availableProfiles, duelPair]);

  useEffect(() => {
    if (!userProfile || isLoading) return;
    
    const checkForPreferenceChanges = () => {
      const storedProfile = localStorage.getItem("temp_profile");
      if (storedProfile) {
        const parsed = JSON.parse(storedProfile);
        const storedPref = JSON.stringify(parsed.genderPreference || ["all"]);
        const currentPref = JSON.stringify(userProfile.genderPreference || ["all"]);
        
        if (storedPref !== currentPref) {
          console.log("[DUEL] Gender preference changed, refreshing deck...");
          setUserProfile({
            ...userProfile,
            genderPreference: parsed.genderPreference || ["all"]
          });
          
          const refreshDeck = async () => {
            const profiles = await loadProfilesFromFirestore();
            const updatedUserProfile = {
              ...userProfile,
              genderPreference: parsed.genderPreference || ["all"]
            };
            const currentUserId = localStorage.getItem("temp_user_id");
            const matchedIds = JSON.parse(localStorage.getItem("mutual_matches") || "[]").map((m: any) => Number(m.matchId));
            const filteredProfiles = filterProfilesByPreferences(profiles, updatedUserProfile, matchedIds, currentUserId);
            console.log("[DUEL] Refreshed with", filteredProfiles.length, "profiles after preference change");
            setAvailableProfiles(filteredProfiles);
            setProcessedIds(new Set());
            setDuelPair(null);
            localStorage.setItem("processed_profiles", "[]");
            
            if (filteredProfiles.length < 2) {
              toast({
                title: "No duels available",
                description: "Adjust preferences or invite friends?",
                variant: "destructive"
              });
            }
          };
          refreshDeck();
        }
      }
    };

    const intervalId = setInterval(checkForPreferenceChanges, 2000);
    return () => clearInterval(intervalId);
  }, [userProfile, isLoading]);

  const loadNextPair = useCallback((keepProfile?: DuelProfile, excludeIds?: number[]) => {
    console.log("[DUEL] Loading next pair...");
    console.log("[DUEL] Kept profile:", keepProfile?.name || "none");
    console.log("[DUEL] Exclude IDs:", excludeIds || []);
    
    setProcessedIds(currentProcessed => {
      const effectiveProcessed = excludeIds 
        ? new Set([...Array.from(currentProcessed), ...excludeIds])
        : currentProcessed;
      
      const unprocessed = availableProfiles.filter(p => !effectiveProcessed.has(p.id));
      console.log("[DUEL] Unprocessed count:", unprocessed.length);
      
      if (keepProfile) {
        const others = unprocessed.filter(p => p.id !== keepProfile.id);
        if (others.length > 0) {
          const shuffled = [...others].sort(() => Math.random() - 0.5);
          const pair: [DuelProfile, DuelProfile] = [keepProfile, shuffled[0]];
          console.log("[DUEL] New pair with kept:", pair[0].name, "vs", pair[1].name);
          setDuelPair(pair);
          setLeftSelection(null);
          setRightSelection(null);
          setKeptProfile(null);
          localStorage.setItem("processed_profiles", JSON.stringify(Array.from(effectiveProcessed)));
          return effectiveProcessed;
        }
      }
      
      if (unprocessed.length < 2) {
        console.log("[DUEL] Not enough profiles, resetting pool");
        localStorage.setItem("processed_profiles", "[]");
        const shuffled = [...availableProfiles].sort(() => Math.random() - 0.5);
        if (shuffled.length >= 2) {
          setDuelPair([shuffled[0], shuffled[1]]);
        }
        setKeptProfile(null);
        setLeftSelection(null);
        setRightSelection(null);
        return new Set<number>();
      }

      const shuffled = [...unprocessed].sort(() => Math.random() - 0.5);
      const pair: [DuelProfile, DuelProfile] = [shuffled[0], shuffled[1]];
      console.log("[DUEL] New pair:", pair[0].name, "vs", pair[1].name);
      setDuelPair(pair);
      setLeftSelection(null);
      setRightSelection(null);
      setKeptProfile(null);
      
      localStorage.setItem("processed_profiles", JSON.stringify(Array.from(effectiveProcessed)));
      return effectiveProcessed;
    });
  }, [availableProfiles]);

  const saveMatch = async (profile: DuelProfile, score: number): Promise<boolean> => {
    console.log("[MATCH] ===================");
    console.log("[MATCH] Saving match:", profile.name);
    
    if (!userId) return false;
    
    const matchRecord = {
      matchId: profile.id,
      matchedUserId: `match_${profile.id}`,
      matchedUserName: profile.name,
      matchScore: score,
      timestamp: Date.now(),
      status: "matched"
    };
    
    const localMatches = JSON.parse(localStorage.getItem("local_matches") || "[]");
    const exists = localMatches.find((m: any) => m.matchId === profile.id);
    if (!exists) {
      localMatches.push(matchRecord);
      localStorage.setItem("local_matches", JSON.stringify(localMatches));
      console.log("[MATCH] Saved to localStorage");
    }
    
    if (isFirebaseConfigured()) {
      try {
        await addDoc(collection(db, "matches"), {
          userId,
          matchedUserId: `match_${profile.id}`,
          matchedUserName: profile.name,
          matchScore: score,
          timestamp: serverTimestamp(),
          status: "matched"
        });
        console.log("[FIRESTORE] Synced match");
      } catch (err: any) {
        console.warn("[FIRESTORE] Sync failed:", err.message);
      }
    }
    
    return true;
  };

  const checkMutualSpark = async (profileId: number): Promise<boolean> => {
    console.log("[MUTUAL] Checking for mutual spark from profile:", profileId);
    
    const mutualChance = 0.7;
    const isMutual = Math.random() < mutualChance;
    console.log("[MUTUAL] Simulated mutual spark:", isMutual);
    
    if (isFirebaseConfigured()) {
      try {
        const matchesRef = collection(db, "matches");
        const q = query(
          matchesRef, 
          where("userId", "==", `match_${profileId}`),
          where("matchedUserId", "==", userId)
        );
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          console.log("[MUTUAL] Found mutual match in Firestore!");
          return true;
        }
      } catch (err: any) {
        console.warn("[MUTUAL] Firestore check failed:", err.message);
      }
    }
    
    return isMutual;
  };

  const handleSpark = async (profile: DuelProfile, side: "left" | "right") => {
    console.log("[SPARK] ===================");
    console.log("[SPARK] Sparked:", profile.name, "(ID:", profile.id, ")");
    console.log("[SPARK] Side:", side);
    
    const otherProfile = side === "left" ? duelPair?.[1] : duelPair?.[0];
    const idsToExclude = otherProfile ? [profile.id, otherProfile.id] : [profile.id];
    console.log("[SPARK] Both profiles will be removed. IDs:", idsToExclude);
    
    if (duelPair) {
      setUndoState({
        action: "spark",
        profile,
        side,
        previousPair: duelPair,
        timestamp: Date.now()
      });
      setShowUndo(true);
      setTimeout(() => setShowUndo(false), 3000);
    }
    
    if (side === "left") {
      setLeftSelection("spark");
      if (duelPair) {
        setRightSelection("fizzle");
      }
    } else {
      setRightSelection("spark");
      if (duelPair) {
        setLeftSelection("fizzle");
      }
    }
    
    const score = userProfile ? calculateMatchScore(userProfile.values, profile.values) : 85;
    console.log("[SPARK] Match score:", score);
    
    const saved = await saveMatch(profile, score);
    console.log("[SPARK] Match saved:", saved);
    
    const isMutual = await checkMutualSpark(profile.id);
    console.log("[SPARK] Mutual check result:", isMutual);
    
    if (saved && isMutual) {
      console.log("[SPARK] MUTUAL MATCH! Creating in Firestore...");
      
      if (isFirebaseConfigured() && userId) {
        try {
          const matchedUserId = `match_${profile.id}`;
          const matchDocId = `${userId}_${profile.id}_${Date.now()}`;
          
          await setDoc(doc(db, "matches", matchDocId), {
            users: [userId, matchedUserId],
            userId,
            matchedUserId,
            matchedUserName: profile.name,
            matchedUserAvatar: profile.avatarUrl,
            matchScore: score,
            isMutual: true,
            createdAt: serverTimestamp(),
            status: "mutual"
          });
          console.log("[FIRESTORE] Created mutual match in 'matches' collection:", matchDocId);
          
          const reverseMatchDocId = `${matchedUserId}_${userId}_${Date.now()}`;
          await setDoc(doc(db, "matches", reverseMatchDocId), {
            users: [matchedUserId, userId],
            userId: matchedUserId,
            matchedUserId: userId,
            matchedUserName: userProfile ? "You" : "User",
            matchedUserAvatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`,
            matchScore: score,
            isMutual: true,
            createdAt: serverTimestamp(),
            status: "mutual"
          });
          console.log("[FIRESTORE] Created reverse match for other user:", reverseMatchDocId);
        } catch (err: any) {
          console.warn("[FIRESTORE] Match creation failed:", err.message);
        }
      }
      
      const localMutualMatches = JSON.parse(localStorage.getItem("mutual_matches") || "[]");
      localMutualMatches.push({
        matchId: profile.id,
        matchedUserName: profile.name,
        matchedUserAvatar: profile.avatarUrl,
        matchScore: score,
        timestamp: Date.now()
      });
      localStorage.setItem("mutual_matches", JSON.stringify(localMutualMatches));
      console.log("[SPARK] Saved mutual match to localStorage");
      
      toast({
        title: "Matched!",
        description: `You and ${profile.name} sparked each other!`,
        action: (
          <ToastAction altText="Check Matches" onClick={() => setLocation("/matches")}>
            Check Matches
          </ToastAction>
        ),
      });
      
      console.log("[SPARK] Removing both cards and loading new pair...");
      setTimeout(() => {
        loadNextPair(undefined, idsToExclude);
      }, 1500);
    } else if (saved) {
      console.log("[SPARK] Not mutual yet, spark sent");
      toast({
        title: "Spark Sent!",
        description: `Waiting for ${profile.name} to spark back...`,
      });
      
      console.log("[SPARK] Removing both cards and loading new pair...");
      setTimeout(() => {
        loadNextPair(undefined, idsToExclude);
      }, 1000);
    }
  };

  const handleFizzle = (profile: DuelProfile, side: "left" | "right") => {
    console.log("[FIZZLE] ===================");
    console.log("[FIZZLE] Fizzled:", profile.name, "(ID:", profile.id, ")");
    console.log("[FIZZLE] Side:", side);
    
    if (duelPair) {
      setUndoState({
        action: "fizzle",
        profile,
        side,
        previousPair: duelPair,
        timestamp: Date.now()
      });
      setShowUndo(true);
      setTimeout(() => setShowUndo(false), 3000);
    }
    
    if (side === "left") {
      setLeftSelection("fizzle");
    } else {
      setRightSelection("fizzle");
    }
    
    const otherProfile = side === "left" ? duelPair?.[1] : duelPair?.[0];
    console.log("[FIZZLE] Other profile (to keep):", otherProfile?.name || "none");
    console.log("[FIZZLE] Only removing fizzled profile ID:", profile.id);
    
    toast({
      title: "Fizzled",
      description: `Passed on ${profile.name}`,
      variant: "default"
    });
    
    setTimeout(() => {
      if (otherProfile) {
        console.log("[FIZZLE] Loading next pair with kept profile:", otherProfile.name);
        loadNextPair(otherProfile, [profile.id]);
      } else {
        console.log("[FIZZLE] No other profile, loading fresh pair");
        loadNextPair(undefined, [profile.id]);
      }
    }, 600);
  };

  const handleUndo = () => {
    if (!undoState) return;
    
    console.log("[UNDO] Restoring previous pair");
    setDuelPair(undoState.previousPair);
    setLeftSelection(null);
    setRightSelection(null);
    setShowUndo(false);
    setUndoState(null);
    
    toast({
      title: "Undone",
      description: "Action reversed",
    });
  };

  const markProcessed = (profileId: number) => {
    setProcessedIds(prev => {
      const updated = new Set(prev);
      updated.add(profileId);
      localStorage.setItem("processed_profiles", JSON.stringify(Array.from(updated)));
      return updated;
    });
  };

  const handleRefresh = async () => {
    console.log("[DUEL] Manual refresh - reloading all profiles");
    setIsLoading(true);
    
    const profiles = await loadProfilesFromFirestore();
    console.log("[DUEL] Refresh: loaded", profiles.length, "profiles");
    profiles.forEach(p => console.log(`[DUEL] Refresh Profile: ${p.name} (ID: ${p.id}, Gender: ${p.gender})`));
    
    const matchedIds = new Set<number>();
    const mutualMatches = localStorage.getItem("mutual_matches");
    if (mutualMatches) {
      try {
        JSON.parse(mutualMatches).forEach((m: any) => {
          if (m.matchId) matchedIds.add(Number(m.matchId));
        });
      } catch (e) {}
    }
    
    const currentUserId = localStorage.getItem("temp_user_id");
    const matchedIdArray = Array.from(matchedIds);
    const filteredProfiles = filterProfilesByPreferences(profiles, userProfile, matchedIdArray, currentUserId);
    console.log("[DUEL] Refresh: filtered to", filteredProfiles.length, "profiles");
    
    setAvailableProfiles(filteredProfiles);
    setProcessedIds(new Set());
    localStorage.setItem("processed_profiles", "[]");
    setDuelPair(null);
    setIsLoading(false);
    
    if (filteredProfiles.length < 2) {
      toast({
        title: "No duels available",
        description: "Adjust preferences or invite friends?",
        variant: "destructive"
      });
    } else {
      toast({
        title: "Profiles Loaded",
        description: `Found ${filteredProfiles.length} potential matches!`,
      });
    }
  };
  
  const handleClearMatches = () => {
    console.log("[DUEL] Clearing all matches for debugging");
    localStorage.removeItem("mutual_matches");
    localStorage.removeItem("local_matches");
    localStorage.setItem("processed_profiles", "[]");
    toast({
      title: "Matches Cleared",
      description: "All match data has been reset",
    });
    handleRefresh();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col overflow-hidden">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b p-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img 
              src={trustsparkLogo} 
              alt="TrustSpark" 
              className="h-8 w-8 object-contain rounded"
            />
            <div>
              <h1 className="text-lg font-bold">Spark vs Fizzle</h1>
              <p className="text-xs text-muted-foreground">Choose your spark</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLocation("/matches")}
              className="relative"
              data-testid="button-matches"
            >
              <MessageCircle className="h-5 w-5" />
              {matchesCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold" data-testid="badge-matches-count">
                  {matchesCount}
                </span>
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLocation("/profile")}
              data-testid="button-profile"
            >
              <User className="h-5 w-5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleRefresh}
              data-testid="button-refresh"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 max-w-4xl mx-auto w-full overflow-hidden">
        {duelPair ? (
          <div className="h-full flex flex-col">
            <div className="text-center mb-4">
              <Badge variant="outline" className="px-4 py-1">
                <Sparkles className="h-3 w-3 mr-2" />
                Who sparks your interest?
              </Badge>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
              <DuelCard
                profile={duelPair[0]}
                userProfile={userProfile}
                onSpark={() => handleSpark(duelPair[0], "left")}
                onFizzle={() => handleFizzle(duelPair[0], "left")}
                onViewProfile={() => setViewingProfile(duelPair[0])}
                isSelected={leftSelection}
                side="left"
              />
              <DuelCard
                profile={duelPair[1]}
                userProfile={userProfile}
                onSpark={() => handleSpark(duelPair[1], "right")}
                onFizzle={() => handleFizzle(duelPair[1], "right")}
                onViewProfile={() => setViewingProfile(duelPair[1])}
                isSelected={rightSelection}
                side="right"
              />
            </div>

            <div className="mt-4 flex justify-center gap-3 flex-wrap">
              {showUndo && undoState && (
                <Button
                  variant="secondary"
                  onClick={handleUndo}
                  className="animate-pulse"
                  data-testid="button-undo"
                >
                  <Undo2 className="h-4 w-4 mr-2" />
                  Undo
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => {
                  if (duelPair) {
                    setLeftSelection("fizzle");
                    setRightSelection("fizzle");
                    toast({
                      title: "Passed Both",
                      description: "Moving to the next pair",
                    });
                    setTimeout(() => loadNextPair(undefined, [duelPair[0].id, duelPair[1].id]), 600);
                  }
                }}
                data-testid="button-pass-both"
              >
                <X className="h-4 w-4 mr-2" />
                Pass Both
              </Button>
              <Button
                variant="outline"
                onClick={() => loadNextPair()}
                data-testid="button-skip"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Skip Pair
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center py-8">
            <Sparkles className="h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-xl font-bold mb-2" data-testid="text-no-duels-title">
              {availableProfiles.length < 2 ? "No Duels Available" : "Loading Profiles..."}
            </h2>
            <p className="text-muted-foreground mb-6 max-w-sm" data-testid="text-no-duels-desc">
              {availableProfiles.length < 2 
                ? "Adjust preferences or invite friends to find more matches!" 
                : "Finding your next duel pair..."}
            </p>
            <div className="flex flex-col gap-3">
              <Button onClick={handleRefresh} data-testid="button-load-profiles">
                <RefreshCw className="h-4 w-4 mr-2" />
                Load Profiles
              </Button>
              <Button variant="outline" onClick={() => setLocation("/profile")} data-testid="button-adjust-prefs">
                <User className="h-4 w-4 mr-2" />
                Adjust Preferences
              </Button>
              <Button 
                variant="secondary" 
                onClick={() => {
                  toast({
                    title: "Join the Waitlist",
                    description: "Invite friends to grow the community!",
                  });
                }} 
                data-testid="button-invite-friends"
              >
                <Heart className="h-4 w-4 mr-2" />
                Invite Friends
              </Button>
              <Button variant="ghost" size="sm" onClick={handleClearMatches} data-testid="button-clear-matches">
                Reset Match History
              </Button>
            </div>
          </div>
        )}
      </main>

      <Dialog open={!!viewingProfile} onOpenChange={() => setViewingProfile(null)}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
          {viewingProfile && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-full overflow-hidden bg-muted border-2 border-primary/20">
                    <img 
                      src={viewingProfile.avatarUrl} 
                      alt={viewingProfile.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <DialogTitle className="text-xl">
                      {viewingProfile.name}, {viewingProfile.age}
                    </DialogTitle>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                      <MapPin className="h-4 w-4" />
                      {viewingProfile.location}
                    </div>
                  </div>
                </div>
              </DialogHeader>
              
              <div className="space-y-4 mt-4">
                {viewingProfile.voiceIntroUrl && (
                  <div className="bg-muted/50 rounded-lg p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Volume2 className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium">Voice Intro</span>
                      </div>
                      <Button
                        size="sm"
                        variant={isPlayingAudio ? "default" : "outline"}
                        onClick={() => handlePlayVoiceIntro(viewingProfile.voiceIntroUrl!)}
                        data-testid="button-play-voice"
                      >
                        {isPlayingAudio ? (
                          <>
                            <Pause className="h-4 w-4 mr-1" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4 mr-1" />
                            Play
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="font-semibold mb-2">About</h4>
                  <p className="text-muted-foreground">{viewingProfile.bio}</p>
                </div>
                
                {viewingProfile.country && (
                  <div>
                    <h4 className="font-semibold mb-2 flex items-center gap-2">
                      <Globe className="h-4 w-4" />
                      Country
                    </h4>
                    <Badge variant="outline">{viewingProfile.country}</Badge>
                  </div>
                )}
                
                {viewingProfile.languages && viewingProfile.languages.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2 flex items-center gap-2">
                      <Languages className="h-4 w-4" />
                      Languages
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {viewingProfile.languages.map((lang) => (
                        <Badge key={lang} variant="secondary">{lang}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                <div>
                  <h4 className="font-semibold mb-2">Values</h4>
                  <div className="flex flex-wrap gap-2">
                    {viewingProfile.values.map((value) => (
                      <Badge 
                        key={value} 
                        variant="outline"
                        className={userProfile?.values.includes(value) ? "bg-green-500/10 text-green-700 dark:text-green-300 border-green-500/20" : ""}
                      >
                        {value}
                        {userProfile?.values.includes(value) && <Sparkles className="h-3 w-3 ml-1" />}
                      </Badge>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h4 className="font-semibold mb-2">Interests</h4>
                  <div className="flex flex-wrap gap-2">
                    {viewingProfile.interests.map((interest) => (
                      <Badge key={interest} variant="secondary">{interest}</Badge>
                    ))}
                  </div>
                </div>
                
                <div className="flex gap-2 pt-4">
                  <Button 
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    onClick={() => {
                      const side = duelPair?.[0].id === viewingProfile.id ? "left" : "right";
                      setViewingProfile(null);
                      handleSpark(viewingProfile, side);
                    }}
                    data-testid="button-spark-modal"
                  >
                    <Flame className="h-4 w-4 mr-2" />
                    Spark
                  </Button>
                  <Button 
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      const side = duelPair?.[0].id === viewingProfile.id ? "left" : "right";
                      setViewingProfile(null);
                      handleFizzle(viewingProfile, side);
                    }}
                    data-testid="button-fizzle-modal"
                  >
                    <ThumbsDown className="h-4 w-4 mr-2" />
                    Fizzle
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
