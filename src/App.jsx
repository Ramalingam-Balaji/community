import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import { useLeader } from "./store/LeaderStore";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const CommunityProfile = lazy(() => import("./pages/CommunityProfile"));
const NewCommunity = lazy(() => import("./pages/NewCommunity"));
const Members = lazy(() => import("./pages/Members"));
const Posts = lazy(() => import("./pages/Posts"));
const Challenges = lazy(() => import("./pages/Challenges"));
const Events = lazy(() => import("./pages/Events"));
const Requests = lazy(() => import("./pages/Requests"));
const NoCommunity = lazy(() => import("./pages/NoCommunity"));
const Settings = lazy(() => import("./pages/Settings"));

const Loading = () => <div className="flex h-64 items-center justify-center text-theme-ink-muted">Loading…</div>;

export default function App() {
  const { leader, community } = useLeader();
  if (!leader) return <Login />;
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<Layout />}>
          {/* These pages are about a community, so they need one. */}
          {community ? (
            <>
              <Route index element={<Dashboard />} />
              <Route path="members" element={<Members />} />
              <Route path="posts" element={<Posts />} />
              <Route path="challenges" element={<Challenges />} />
              <Route path="events" element={<Events />} />
            </>
          ) : (
            <Route index element={<NoCommunity />} />
          )}
          <Route path="community" element={<CommunityProfile />} />
          <Route path="community/new" element={<NewCommunity />} />
          <Route path="requests" element={<Requests />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
