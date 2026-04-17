import { getResume } from "@/actions/resume";
import ResumeBuilder from "./_components/resume-builder";
import { checkUser } from "@/lib/checkUser";

export default async function ResumePage() {
  const [resume, user] = await Promise.all([getResume(), checkUser()]);

  return (
    <div className="container mx-auto py-6">
      <ResumeBuilder initialContent={resume?.content} displayName={user?.name} />
    </div>
  );
}
