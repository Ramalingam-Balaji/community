import { Plus, UsersRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLeader } from "../store/LeaderStore";
import { Button, Card, PageHeader } from "../components/ui";

/** Home page of an approved ambassador the admin has not given a community yet. */
export default function NoCommunity() {
  const { leader } = useLeader();
  const navigate = useNavigate();
  return (
    <>
      <PageHeader title="Welcome," highlight={`${leader.name.split(" ")[0]}!`} sub="You are now an EatProtein Protein Ambassador." />
      <Card className="mx-auto max-w-2xl p-6 text-center sm:p-10">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-theme-sparkle-soft text-theme-primary"><UsersRound size={30} /></span>
        <h2 className="mt-4 text-xl font-extrabold">Your community is being set up</h2>
        <p className="mt-2 text-theme-ink-muted">The EatProtein team will assign you a community. It appears here by itself, with its members, posts, challenges and events. You can also start a new one yourself.</p>
        <Button className="mt-5" icon={Plus} onClick={() => navigate("/community/new")}>Add New Community</Button>
      </Card>
    </>
  );
}
