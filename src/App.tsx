import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import UserLayout from "./components/UserLayout";
import DashboardHome from "./pages/dashboard/DashboardHome";
import LiveGames from "./pages/dashboard/LiveGames";
import TodayGames from "./pages/dashboard/TodayGames";
import UpcomingGames from "./pages/dashboard/UpcomingGames";
import FeaturedGames from "./pages/dashboard/FeaturedGames";
import BettingSlips from "./pages/dashboard/BettingSlips";
import VipZone from "./pages/dashboard/VipZone";
import ProfilePage from "./pages/dashboard/ProfilePage";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<UserLayout />}>
              <Route index element={<DashboardHome />} />
              <Route path="live" element={<LiveGames />} />
              <Route path="today" element={<TodayGames />} />
              <Route path="upcoming" element={<UpcomingGames />} />
              <Route path="featured" element={<FeaturedGames />} />
              <Route path="slips" element={<BettingSlips />} />
              <Route path="vip" element={<VipZone />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
