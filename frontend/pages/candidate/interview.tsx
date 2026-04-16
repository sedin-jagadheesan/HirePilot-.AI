import { useRouter } from "next/router";
import { InterviewPanel } from "@/components/interview/InterviewPanel";

export default function CandidateInterviewPage() {
  const router = useRouter();
  const token = typeof router.query.token === "string" ? router.query.token : null;

  return <InterviewPanel token={token} />;
}

