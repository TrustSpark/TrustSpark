import { useState, useEffect, useRef } from "react";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send } from "lucide-react";
import { auth, rtdb } from "@/lib/firebase";
import { ref, push, onValue, off, serverTimestamp, query, orderByChild, limitToLast } from "firebase/database";
import { signInAnonymously } from "firebase/auth";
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
  3: { id: 3, name: "Elena Rodriguez", avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=elena789" }
};

async function moderateMessage(text: string): Promise<{ isClean: boolean; cleanedText: string; flagged: boolean }> {
  console.log("[CHAT] Calling moderation API for:", text);
  try {
    const response = await fetch("/api/moderate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });
    if (response.ok) {
      const result = await response.json();
      console.log("[CHAT] Moderation result:", result);
      return result;
    }
  } catch (err) {
    console.error("[CHAT] Moderation API failed:", err);
  }
  console.log("[CHAT] Using fallback - message approved");
  return { isClean: true, cleanedText: text, flagged: false };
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
  const [error, setError] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(true);
  const match = MATCHES[matchId];

  useEffect(() => {
    console.log("=== MESSAGES PAGE LOADED ===");
    console.log("Match ID:", matchId);
    
    const initAuth = async () => {
      try {
        let user = auth.currentUser;
        if (!user) {
          console.log("No user, signing in anonymously...");
          const cred = await signInAnonymously(auth);
          user = cred.user;
        }
        console.log("User ID:", user.uid);
        setUserId(user.uid);
      } catch (err: any) {
        console.error("Auth error:", err);
        const fallbackId = localStorage.getItem("temp_user_id") || `user_${Date.now()}`;
        localStorage.setItem("temp_user_id", fallbackId);
        setUserId(fallbackId);
      }
    };
    
    initAuth();
  }, [matchId]);

  useEffect(() => {
    if (!userId || !matchId) return;
    
    const roomId = generateRoomId(userId, matchId);
    console.log("Subscribing to room:", roomId);
    
    // Load from localStorage first as fallback
    const stored = localStorage.getItem(`messages_${matchId}`);
    if (stored) {
      try {
        const localMessages = JSON.parse(stored);
        setMessages(localMessages);
        console.log("Loaded", localMessages.length, "messages from localStorage");
      } catch (e) {
        console.error("Failed to parse localStorage messages:", e);
      }
    }
    
    // Set timeout - if Firebase doesn't respond in 3 seconds, stop loading
    loadingRef.current = true;
    const timeout = setTimeout(() => {
      if (loadingRef.current) {
        console.log("Firebase timeout - using localStorage fallback");
        loadingRef.current = false;
        setIsLoading(false);
      }
    }, 3000);
    
    let unsubscribe: (() => void) | null = null;
    
    try {
      const messagesRef = ref(rtdb, `messages/${roomId}`);
      const messagesQuery = query(messagesRef, orderByChild("timestamp"), limitToLast(100));
      
      unsubscribe = onValue(messagesQuery, (snapshot) => {
        clearTimeout(timeout);
        loadingRef.current = false;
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
          console.log("Loaded", messageList.length, "messages from Firebase");
        } else {
          console.log("No messages in Firebase");
        }
        setIsLoading(false);
      }, (err) => {
        clearTimeout(timeout);
        loadingRef.current = false;
        console.error("Firebase read error:", err);
        setIsLoading(false);
      });
    } catch (err) {
      clearTimeout(timeout);
      loadingRef.current = false;
      console.error("Firebase setup error:", err);
      setIsLoading(false);
    }
    
    return () => {
      clearTimeout(timeout);
      if (unsubscribe) unsubscribe();
    };
  }, [userId, matchId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !userId || isSending) return;
    
    console.log("[CHAT] Send button clicked");
    setIsSending(true);
    
    const modResult = await moderateMessage(newMessage.trim());
    const cleanedText = modResult.cleanedText;
    
    if (modResult.flagged) {
      console.log("[CHAT] Message was flagged by moderation");
    }
    
    console.log("[CHAT] Sending message:", cleanedText);
    
    const messageData = {
      text: cleanedText,
      senderId: userId,
      senderName: "You",
      timestamp: Date.now()
    };
    
    try {
      const roomId = generateRoomId(userId, matchId);
      const messagesRef = ref(rtdb, `messages/${roomId}`);
      await push(messagesRef, {
        ...messageData,
        timestamp: serverTimestamp()
      });
      console.log("Message sent to Firebase");
      setNewMessage("");
    } catch (err: any) {
      console.error("Send failed:", err);
      const localMessages = [...messages, { ...messageData, id: `local_${Date.now()}` }];
      setMessages(localMessages);
      localStorage.setItem(`messages_${matchId}`, JSON.stringify(localMessages));
      console.log("Message saved locally");
      setNewMessage("");
    } finally {
      setIsSending(false);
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
            <p className="text-xs text-muted-foreground">Chat</p>
          </div>
          <img 
            src={trustsparkLogo} 
            alt="TrustSpark" 
            className="h-8 w-auto object-contain"
          />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 max-w-2xl mx-auto w-full">
        {error && (
          <div className="p-3 mb-4 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
            {error}
          </div>
        )}
        
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground" data-testid="text-empty-conversation">Start the conversation!</p>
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
