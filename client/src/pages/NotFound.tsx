import { Link } from "wouter";
import { Button } from "@/components/Button";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background p-4 text-center">
      <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
        <AlertCircle className="w-10 h-10 text-muted-foreground" />
      </div>
      <h1 className="text-4xl font-bold font-display mb-2">404</h1>
      <p className="text-xl text-muted-foreground mb-8">Oops! Page not found.</p>
      
      <Link href="/">
        <Button size="lg">Return Home</Button>
      </Link>
    </div>
  );
}
