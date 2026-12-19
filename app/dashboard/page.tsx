import { TopNav } from "@/components/layout/TopNav";
import { SearchBar } from "@/components/dashboard/SearchBar";
import { DashboardResumeList } from "@/components/dashboard/DashboardResumeList";
import { NewResumeButton } from "@/components/dashboard/NewResumeButton";
import { NewResumeDialogProvider } from "@/components/dashboard/NewResumeDialogProvider";
import { EnsureAnonymousSession } from "@/components/auth/EnsureAnonymousSession";
import { listResumesForCurrentUser } from "@/services/resumes";

export default async function DashboardPage() {
  const resumes = await listResumesForCurrentUser();

  return (
    <div className="min-h-screen">
      <EnsureAnonymousSession />
      <TopNav activeHref="/dashboard" />

      <NewResumeDialogProvider>
        <main className="mx-auto w-full max-w-[1120px] px-6 pb-24 pt-12">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h1 className="text-[28px] font-bold tracking-tight text-ink">
                我的简历
              </h1>
              <p className="mt-1.5 text-[13px] text-ink-muted">一份经历库,多种写法,为每个岗位定向组合</p>
            </div>

            <NewResumeButton />
          </div>

          <div className="mt-5">
            <SearchBar />
          </div>

          <DashboardResumeList serverResumes={resumes} />
        </main>
      </NewResumeDialogProvider>
    </div>
  );
}
