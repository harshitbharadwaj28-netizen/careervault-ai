import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  ShieldCheck,
  Database,
  Sparkles,
  FileText,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export default async function HomePage() {
  const session = await getSession();
  if (session) {
    redirect("/dashboard");
  }

  const steps = [
    {
      icon: Database,
      title: "1. Build Your Master Vault",
      desc: "Log real jobs, internships, projects, certifications, and STAR bullets once in a secure relational repository.",
    },
    {
      icon: Sparkles,
      title: "2. Analyze & Rank Mathematically",
      desc: "Paste any Job Description. Our 70/30 hybrid Cosine Similarity + Skill-Tag engine hand-picks your strongest real work.",
    },
    {
      icon: CheckCircle2,
      title: "3. Polish Without Fabrication",
      desc: "Fact-locked AI rewrites only your verified bullets and flags any potential invented metric or skill before you approve.",
    },
    {
      icon: FileText,
      title: "4. Design & Export ATS PDF",
      desc: "Customize spacing, sections, and typography in a live Resume Builder and download a 100% selectable-text ATS PDF.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg text-slate-900">
            <span className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
            CareerVault AI
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-slate-700 hover:text-slate-900 px-3 py-2"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-14 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700 mb-6">
            Zero-Fabrication • Hybrid Semantic Ranking • ATS-Safe PDF
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 max-w-3xl mx-auto leading-tight">
            One verified Career Vault. A tailored ATS resume for every job.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Stop rewriting resumes from scratch or risking hallucinated AI claims. Store your real
            achievements once, match every Job Description mathematically, and export crisp
            single-column ATS PDFs with full version tracking.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
            >
              Create Free Account
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Sign In to Existing Vault
            </Link>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-200 transition"
                >
                  <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 mb-2">
                    {step.title}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        CareerVault AI — Modular Career Repository &amp; Dynamic JD-Tailored Resume Engine
      </footer>
    </div>
  );
}
