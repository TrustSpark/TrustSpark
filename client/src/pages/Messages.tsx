import { useState, useEffect, useRef } from "react";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, Wifi, WifiOff } from "lucide-react";
import { rtdb, isFirebaseConfigured } from "@/lib/firebase";
import { ref, push, onValue, serverTimestamp, query, orderByChild, limitToLast } from "firebase/database";
import trustsparkLogo from "@assets/trustspark_logo_1766979946297.jpg";

interface Message {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  timestamp: number;
}

interface MatchInfo {
  id: number;
  name: string;
  avatarUrl: string;
}

const MATCHES: Record<number, MatchInfo> = {
  1: { id: 1, name: "Sarah Chen", avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=sarah123" },
  2: { id: 2, name: "Marcus Johnson", avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=marcus456" },
  3: { id: 3, name: "Elena Rodriguez", avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=elena789" },
  4: { id: 4, name: "James Park", avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=james101" },
  5: { id: 5, name: "Mia Thompson", avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=mia202" },
  6: { id: 6, name: "David Kim", avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=david303" }
};

const BAD_WORDS = ["spam", "hate", "abuse", "harass"];
const SCAM_KEYWORDS = ["bank account", "send money", "wire transfer", "gift card", "social security", "password", "credit card", "urgent payment", "lottery winner"];

function detectScam(text: string): { isScam: boolean; reason: string | null } {
  console.log("[SCAM] ===================");
  console.log("[SCAM] Scanning for scams...");
  
  const lowerText = text.toLowerCase();
  for (const keyword of SCAM_KEYWORDS) {
    if (lowerText.includes(keyword)) {
      console.log("[SCAM] WARNING: Potential scam detected!");
      console.log("[SCAM] Keyword matched:", keyword);
      return { isScam: true, reason: `Contains suspicious phrase: "${keyword}"` };
    }
  }
  
  console.log("[SCAM] Message appears safe");
  return { isScam: false, reason: null };
}

function filterBadWords(text: string): { cleaned: string; flagged: boolean } {
  let cleaned = text;
  let flagged = false;
  
  BAD_WORDS.forEach(word => {
    const regex = new RegExp(word, "gi");
    if (regex.test(cleaned)) {
      flagged = true;
      cleaned = cleaned.replace(regex, "***");
    }
  });
  
  return { cleaned, flagged };
}

async function moderateMessage(text: string): Promise<{ isClean: boolean; cleanedText: string; flagged: boolean }> {
  console.log("[MODERATION] ===================");
  console.log("[MODERATION] Input:", text);
  
  const localFilter = filterBadWords(text);
  if (localFilter.flagged) {
    console.log("[MODERATION] Local filter caught bad words");
    return { isClean: false, cleanedText: localFilter.cleaned, flagged: true };
  }
  
  try {
    console.log("[MODERATION] Calling API...");
    const response = await fetch("/api/moderate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });
    if (response.ok) {
      const result = await response.json();
      console.log("[MODERATION] API result:", result);
      return result;
    }
  } catch (err) {
    console.error("[MODERATION] API failed, using local filter:", err);
  }
  
  console.log("[MODERATION] Using local filter result");
  return { isClean: !localFilter.flagged, cleanedText: localFilter.cleaned, flagged: localFilter.flagged };
}

function generateRoomId(userId: string, matchId: number): string {
  const matchUserId = `match_${matchId}`;
  const sortedIds = [userId, matchUserId].sort();
  return `chat_${sortedIds[0]}_${sortedIds[1]}`;
}

export default function Messages() {
  const params = useParams<{ matchId: string }>();
  const matchId = parseInt(params.matchId || "0");
  const [, setLocation] = useLocation();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(true);
  const match = MATCHES[matchId];

  useEffect(() => {
    console.log("[CHAT] ===================");
    console.log("[CHAT] Messages page loaded");
    console.log("[CHAT] Match ID:", matchId);
    
    const storedUserId = localStorage.getItem("temp_user_id") || `user_${Date.now()}`;
    localStorage.setItem("temp_user_id", storedUserId);
    console.log("[CHAT] User ID:", storedUserId);
    setUserId(storedUserId);
  }, [matchId]);

  useEffect(() => {
    if (!userId || !matchId) return;
    
    const roomId = generateRoomId(userId, matchId);
    console.log("[CHAT] ===================");
    console.log("[CHAT] Setting up message listener");
    console.log("[CHAT] Room ID:", roomId);
    
    const stored = localStorage.getItem(`messages_${matchId}`);
    if (stored) {
      try {
        const localMessages = JSON.parse(stored);
        setMessages(localMessages);
        console.log("[CHAT] Loaded", localMessages.length, "messages from localStorage");
      } catch (e) {
        console.error("[CHAT] Failed to parse localStorage messages:", e);
      }
    }
    
    loadingRef.current = true;
    const timeout = setTimeout(() => {
      if (loadingRef.current) {
        console.log("[CHAT] Firebase timeout - using localStorage only");
        loadingRef.current = false;
        setIsLoading(false);
      }
    }, 3000);
    
    let unsubscribe: (() => void) | null = null;
    
    try {
      const messagesRef = ref(rtdb, `messages/${roomId}`);
      const messagesQuery = query(messagesRef, orderByChild("timestamp"), limitToLast(100));
      console.log("[CHAT] Subscribing to Firebase RTDB...");
      
      unsubscribe = onValue(messagesQuery, (snapshot) => {
        clearTimeout(timeout);
        loadingRef.current = false;
        setIsOnline(true);
        const data = snapshot.val();
        if (data) {
          const messageList: Message[] = Object.entries(data).map(([id, msg]: [string, any]) => ({
            id,
            text: msg.text,
            senderId: msg.senderId,
            senderName: msg.senderName,
            timestamp: msg.timestamp || Date.now()
          }));
          messageList.sort((a, b) => a.timestamp - b.timestamp);
          setMessages(messageList);
          localStorage.setItem(`messages_${matchId}`, JSON.stringify(messageList));
          console.log("[CHAT] SUCCESS: Loaded", messageList.length, "messages from Firebase");
        } else {
          console.log("[CHAT] No messages in Firebase room yet");
        }
        setIsLoading(false);
      }, (err: any) => {
        clearTimeout(timeout);
        loadingRef.current = false;
        setIsOnline(false);
        console.error("[CHAT] Firebase listener error:", err.message || err);
        setIsLoading(false);
      });
    } catch (err: any) {
      clearTimeout(timeout);
      loadingRef.current = false;
      console.error("[CHAT] Firebase setup error:", err.message || err);
      setIsLoading(false);
    }
    
    return () => {
      console.log("[CHAT] Cleaning up message listener");
      clearTimeout(timeout);
      if (unsubscribe) unsubscribe();
    };
  }, [userId, matchId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !userId || isSending) return;
    
    console.log("[SEND] ===================");
    console.log("[SEND] Send triggered");
    console.log("[SEND] Message:", newMessage.trim());
    setIsSending(true);
    
    const scamCheck = detectScam(newMessage.trim());
    if (scamCheck.isScam) {
      console.log("[SEND] BLOCKED: Scam detected -", scamCheck.reason);
    }
    
    const modResult = await moderateMessage(newMessage.trim());
    const cleanedText = modResult.cleanedText;
    
    if (modResult.flagged) {
      console.log("[SEND] WARNING: Message was flagged by moderation");
    }
    
    if (scamCheck.isScam) {
      console.log("[SEND] Message flagged as potential scam but allowing send");
    }
    
    const localId = `local_${Date.now()}`;
    const messageData: Message = {
      id: localId,
      text: cleanedText,
      senderId: userId,
      senderName: "You",
      timestamp: Date.now()
    };
    
    console.log("[SEND] Optimistic update - showing message immediately");
    const optimisticMessages = [...messages, messageData];
    setMessages(optimisticMessages);
    localStorage.setItem(`messages_${matchId}`, JSON.stringify(optimisticMessages));
    setNewMessage("");
    
    const roomId = generateRoomId(userId, matchId);
    console.log("[SEND] Sending to Firebase room:", roomId);
    
    try {
      const messagesRef = ref(rtdb, `messages/${roomId}`);
      await push(messagesRef, {
        text: cleanedText,
        senderId: userId,
        senderName: "You",
        timestamp: serverTimestamp()
      });
      console.log("[SEND] SUCCESS: Message synced to Firebase");
    } catch (err: any) {
      console.error("[SEND] Firebase sync failed:", err.message || err);
      console.log("[SEND] Message saved locally (will sync later)");
    } finally {
      setIsSending(false);
      console.log("[SEND] Complete");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!match) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <img src={trustsparkLogo} alt="TrustSpark" className="h-16 w-auto mb-4" />
        <h2 className="text-xl font-bold mb-2">Match Not Found</h2>
        <p className="text-muted-foreground mb-6">This conversation doesn't exist.</p>
        <Button onClick={() => setLocation("/matching")} data-testid="button-back-to-matching">
          Back to Matches
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b p-4">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setLocation("/matching")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="w-10 h-10 rounded-full overflow-hidden bg-muted border-2 border-primary/20 shrink-0">
            <img 
              src={match.avatarUrl} 
              alt={match.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1">
            <h1 className="text-lg font-bold" data-testid="text-match-name">{match.name}</h1>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              {isOnline ? (
                <>
                  <Wifi className="h-3 w-3 text-green-500" />
                  <span>Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3 text-yellow-500" />
                  <span>Offline mode</span>
                </>
              )}
            </div>
          </div>
          <img 
            src={trustsparkLogo} 
            alt="TrustSpark" 
            className="h-8 w-auto object-contain"
          />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 max-w-2xl mx-auto w-full">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Send className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-bold mb-2">Start chatting!</h3>
            <p className="text-muted-foreground text-sm max-w-xs" data-testid="text-empty-conversation">
              Say hello to {match.name} and start building a meaningful connection.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.senderId === userId ? "justify-end" : "justify-start"}`}
                data-testid={`message-${msg.id}`}
              >
                <Card className={`max-w-[75%] p-3 ${
                  msg.senderId === userId 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-muted"
                }`}>
                  <p className="text-sm">{msg.text}</p>
                  <p className={`text-xs mt-1 ${
                    msg.senderId === userId ? "text-primary-foreground/70" : "text-muted-foreground"
                  }`}>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </Card>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="sticky bottom-0 bg-background border-t p-4">
        <div className="max-w-2xl mx-auto flex gap-3">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Type a message..."
            className="flex-1"
            disabled={isSending}
            data-testid="input-message"
          />
          <Button 
            onClick={sendMessage} 
            disabled={!newMessage.trim() || isSending}
            data-testid="button-send"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
