import { useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Login } from "./components/Login";
import { StudentDashboard } from "./components/StudentDashboard";

const queryClient = new QueryClient();

const App = () => {
  const [user, setUser] = useState<{ info: any } | null>(null);

  const handleLogin = (userType: 'student', userInfo: any) => {
    setUser({ info: userInfo });
  };

  const handleLogout = () => {
    setUser(null);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        {!user ? (
          <Login onLogin={handleLogin} />
        ) : (
          <StudentDashboard userInfo={user.info} onLogout={handleLogout} />
        )}
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
