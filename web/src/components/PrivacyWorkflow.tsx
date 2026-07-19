import {
  Bot,
  CheckCircle2,
  Eye,
  FileCheck2,
  FileUp,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

const privacySteps = [
  {
    number: "01",
    title: "Upload your document",
    description:
      "Select a PDF or TXT document. The file is opened and processed directly in your browser.",
    icon: FileUp,
  },
  {
    number: "02",
    title: "Detect sensitive information",
    description:
      "PrivateDocs AI scans the extracted text for common sensitive values such as email addresses, phone numbers, dates, identifiers, and account information.",
    icon: ShieldCheck,
  },
  {
    number: "03",
    title: "Review and add redactions",
    description:
      "You review what was detected and manually add names, addresses, member numbers, or anything else the automatic scanner may have missed.",
    icon: Eye,
  },
  {
    number: "04",
    title: "Analyze sanitized text",
    description:
      "Only the version containing safe placeholders such as [NAME_1], [PHONE_1], and [DATE_1] is sent to the AI model.",
    icon: Bot,
  },
  {
    number: "05",
    title: "Create a privacy receipt",
    description:
      "A verifiable receipt can prove that the privacy workflow was completed without placing the document or personal data on-chain.",
    icon: FileCheck2,
  },
];

function scrollToUpload() {
  const uploadSection = document.getElementById("upload-document");

  if (uploadSection) {
    uploadSection.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }
}

function PrivacyWorkflow() {
  return (
    <section
      className="scroll-mt-24 bg-white px-6 py-24 lg:px-8"
      id="privacy-workflow"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700">
            <LockKeyhole size={18} />
            Privacy-first document analysis
          </div>

          <h2 className="mt-6 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
            How your privacy is protected
          </h2>

          <p className="mt-5 text-lg leading-8 text-slate-600">
            Your original document is processed locally. You remain in control
            of every redaction before any text becomes eligible for AI
            analysis.
          </p>
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-2 xl:grid-cols-5">
          {privacySteps.map((step) => {
            const StepIcon = step.icon;

            return (
              <article
                className="relative rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-sm transition hover:-translate-y-1 hover:border-indigo-200 hover:bg-white hover:shadow-xl"
                key={step.number}
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-100">
                    <StepIcon size={23} />
                  </span>

                  <span className="text-sm font-black tracking-wider text-indigo-300">
                    {step.number}
                  </span>
                </div>

                <h3 className="mt-6 text-lg font-black text-slate-900">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {step.description}
                </p>
              </article>
            );
          })}
        </div>

        <div className="mt-12 rounded-3xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
                <CheckCircle2 size={25} />
              </span>

              <div>
                <h3 className="text-xl font-black text-slate-900">
                  Your original document is never sent to Gemini
                </h3>

                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 sm:text-base">
                  The AI backend receives only the sanitized text that you
                  reviewed and approved. Redacted values remain hidden behind
                  placeholders.
                </p>
              </div>
            </div>

            <button
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-slate-900 px-6 py-3 font-bold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-200"
              onClick={scrollToUpload}
              type="button"
            >
              Start analyzing
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PrivacyWorkflow;