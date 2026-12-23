import { QueryClientProvider } from "@tanstack/react-query";
import { initialWindowMetrics, SafeAreaProvider } from "react-native-safe-area-context";
import { CallProvider } from "@/features/call";
import GuestTicketSaver from "./GuestTicketSaver";
import AppNavigator from "./navigation/AppNavigator";
import { queryClient } from "./queryClient";

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <QueryClientProvider client={queryClient}>
          <CallProvider>
            <GuestTicketSaver />
            <AppNavigator />
          </CallProvider>
        </QueryClientProvider>
    </SafeAreaProvider>
  );
}
