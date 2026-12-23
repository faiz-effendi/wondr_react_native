import { QueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth";

/** Data from the server. App state, such as the session, stays in Zustand. */
export const queryClient = new QueryClient({
  // The screens show their own "Coba lagi" button.
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

// Cached data belongs to one customer: it goes with the session, however the session ends.
useAuthStore.subscribe((state, previous) => {
  if (state.signedIn !== previous.signedIn) queryClient.clear();
});
