import {
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

function scrollToSection(sectionId: string) {
  const section = document.getElementById(sectionId);

  if (section) {
    section.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }
}

function Hero() {
  return (
    <section className="bg-slate-100 px-6 pb-20 pt-24 lg:px-8 lg:pb-28 lg:pt-32">
      <div className="mx-auto max-w-7xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-sm font-bold text-indigo-700 sm:text-base">
          <Sparkles size={20} />
          Built with Midnight
        </div>

        <h1 className="mx-auto mt-10 max-w-7xl text-5xl font-black tracking-tight text-slate-950 sm:text-6xl lg:text-7xl">
          Understand your documents.
          <span className="mt-2 block text-indigo-600">
            Protect your personal information.
          </span>
        </h1>

        <p className="mx-auto mt-10 max-w-4xl text-lg leading-8 text-slate-600 sm:text-xl">
          Upload a legal or personal document, automatically hide sensitive
          information, and receive an AI-powered explanation without exposing
          your identity.
        </p>

        <div className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <button
            className="inline-flex min-w-72 items-center justify-center gap-3 rounded-2xl bg-indigo-600 px-8 py-4 text-lg font-bold text-white shadow-xl shadow-indigo-200 transition hover:-translate-y-0.5 hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200"
            onClick={() => scrollToSection("upload-document")}
            type="button"
          >
            Analyze a document
            <ArrowRight size={22} />
          </button>

          <button
            className="inline-flex min-w-72 items-center justify-center rounded-2xl border border-slate-300 bg-white px-8 py-4 text-lg font-bold text-slate-700 shadow-lg shadow-slate-200/70 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100"
            onClick={() => scrollToSection("privacy-workflow")}
            type="button"
          >
            See how privacy works
          </button>
        </div>

        <div className="mx-auto mt-14 grid max-w-5xl gap-5 text-left sm:grid-cols-3">
          <div className="flex items-center justify-center gap-3 text-slate-600">
            <CheckCircle2
              className="shrink-0 text-emerald-600"
              size={22}
            />
            <span className="font-medium">Sensitive data is masked</span>
          </div>

          <div className="flex items-center justify-center gap-3 text-slate-600">
            <CheckCircle2
              className="shrink-0 text-emerald-600"
              size={22}
            />
            <span className="font-medium">
              Only sanitized text reaches AI
            </span>
          </div>

          <div className="flex items-center justify-center gap-3 text-slate-600">
            <CheckCircle2
              className="shrink-0 text-emerald-600"
              size={22}
            />
            <span className="font-medium">
              Privacy receipt secured by Midnight
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;