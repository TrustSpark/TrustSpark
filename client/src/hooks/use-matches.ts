import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useAuth } from "./use-auth";

export function useMatches() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: [api.matches.list.path],
    queryFn: async () => {
      const res = await fetch(api.matches.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch matches");
      return api.matches.list.responses[200].parse(await res.json());
    },
    enabled: isAuthenticated,
  });
}

export function useSwipe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ targetId, action }: { targetId: string; action: 'like' | 'pass' }) => {
      const res = await fetch(api.matches.swipe.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetId, action }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to swipe");
      return api.matches.swipe.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      if (data.matched) {
        // We could trigger a match modal or notification here
        queryClient.invalidateQueries({ queryKey: [api.matches.list.path] });
      }
      // Also invalidate feed to remove swiped person if needed, 
      // though typically client-side filtering handles this optimistically
      queryClient.invalidateQueries({ queryKey: [api.profiles.feed.path] });
    },
  });
}
