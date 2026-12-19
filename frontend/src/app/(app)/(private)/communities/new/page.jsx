import CommunityForm from "@/components/communities/CommunityForm";

export const metadata = { title: "Start a community" };

export default function NewCommunityPage() {
  return (
    <>
      <h1 className="mb-6 text-[1.75rem] font-bold">Start a community</h1>
      <CommunityForm />
    </>
  );
}
