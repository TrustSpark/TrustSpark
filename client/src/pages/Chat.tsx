import { useState, useRef, useEffect } from "react";
import { useRoute } from "wouter";
import { useConversation, useChatStream } from "@/hooks/use-chat";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { ChevronLeft, Send, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { clsx } from "clsx";

export default function Chat() {
  const [, params] = useRoute("/messages/:id");
  const isAi = params?.id === 'ai';
  const conversationId = isAi ? 'ai' : parseInt(params?.id || "0");
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const { data: conversation, isLoading } = useConversation(typeof conversationId === 'number' ? conversationId : 0);
  const { messages, sendMessage, isStreaming } = useChatStream(conversationId as any);
  const [inputValue, setInputValue] = useState("");

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isStreaming) return;
    sendMessage(inputValue);
    setInputValue("");
  };

  if (isLoading && !isAi) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="h-screen bg-background flex flex-col">
      <header className="p-4 border-b border-border flex items-center gap-4 bg-white dark:bg-black">
        <Link href="/matches">
          <Button variant="ghost" size="icon" className="h-8 w-8 -ml-2">
            <ChevronLeft />
          </Button>
        </Link>
        <div className="flex-1">
          <h2 className="font-bold text-lg">{isAi ? "Sparky AI Assistant" : (conversation?.title || "Chat")}</h2>
          <span className="text-xs text-green-500 font-medium flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            Online
          </span>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={clsx(
              "flex flex-col max-w-[80%]",
              msg.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
            )}
          >
            <div
              className={clsx(
                "px-4 py-2 rounded-2xl text-sm shadow-sm",
                msg.role === "user"
                  ? "bg-primary text-primary-foreground rounded-tr-sm"
                  : "bg-muted text-foreground rounded-tl-sm"
              )}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {isStreaming && (
          <div className="flex mr-auto items-start max-w-[80%]">
             <div className="bg-muted px-4 py-2 rounded-2xl rounded-tl-sm text-sm flex gap-1 items-center">
               <span className="w-1.5 h-1.5 bg-foreground/40 rounded-full animate-bounce" />
               <span className="w-1.5 h-1.5 bg-foreground/40 rounded-full animate-bounce delay-75" />
               <span className="w-1.5 h-1.5 bg-foreground/40 rounded-full animate-bounce delay-150" />
             </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-border bg-white dark:bg-black safe-area-bottom">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Type a message..."
            className="rounded-full py-2 px-4 border-muted-foreground/20 focus:ring-0 bg-muted/30"
            disabled={isStreaming}
          />
          <Button 
            type="submit" 
            size="icon" 
            disabled={!inputValue.trim() || isStreaming}
            className="rounded-full shrink-0"
          >
            <Send size={18} />
          </Button>
        </form>
      </div>
    </div>
  );
}
