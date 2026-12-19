import { EnsureAnonymousSession } from "@/components/auth/EnsureAnonymousSession";
import { ExperienceLibrary } from "@/components/experiences/ExperienceLibrary";
import { TopNav } from "@/components/layout/TopNav";
import { getSectionLibrary } from "@/services/section-library";

export default async function ExperiencesPage() {
  const library = await getSectionLibrary();
  return (
    <div className="min-h-screen">
      <EnsureAnonymousSession />
      <TopNav activeHref="/experiences" />
      <ExperienceLibrary initialLibrary={library} />
    </div>
  );
}
