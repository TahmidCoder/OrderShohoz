import { ArrowRight, Check } from "lucide-react";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-white pt-28 sm:pt-32 lg:pt-36">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(420px,.92fr)] lg:gap-16">
          <div className="pb-10 lg:pb-16">
            <div className="mb-7 flex items-center gap-3">
              <span className="h-px w-10 bg-emerald-700" />
              <p className="text-sm font-semibold text-emerald-800">
                ছোট ব্যবসার জন্য সহজ অর্ডার সিস্টেম
              </p>
            </div>

            <h1
              className="max-w-190 text-[3.25rem] leading-[1.04] font-normal text-slate-950 sm:text-[4.25rem] lg:text-[5.15rem]"
              style={{ fontFamily: "var(--font-tiro-bangla)" }}
            >
              ব্যবসার প্রতিটি অর্ডার,
              <span className="block text-emerald-800">একটি জায়গা থেকে</span>
            </h1>

            <p
              className="mt-7 max-w-2xl text-lg leading-8 text-slate-600 sm:text-xl"
              style={{ fontFamily: "var(--font-hind-siliguri)" }}
            >
              অর্ডার গ্রহণ, ইনভেন্টরি দেখা এবং ডেলিভারি স্ট্যাটাস পরিচালনা করুন
              একরকম সহজ, গোছালো এবং পরিষ্কার workspace-এর মধ্যে।
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="/signup"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-slate-950 px-6 text-sm font-bold text-white transition hover:bg-emerald-800"
              >
                বিনামূল্যে শুরু করুন <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#features"
                className="inline-flex h-12 items-center justify-center rounded-md border border-slate-300 px-6 text-sm font-bold text-slate-800 transition hover:border-emerald-700 hover:text-emerald-800"
              >
                ফিচারস দেখুন
              </a>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-slate-500">
              {["কোনো কার্ডের দরকার নেই", "মাত্র কয়েক মিনিটে শুরু"].map(
                (item) => (
                  <span key={item} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-700" /> {item}
                  </span>
                ),
              )}
            </div>
          </div>

          <div className="relative -mr-5 sm:-mr-6 lg:-mr-8">
            <div className="absolute -left-5 top-8 bottom-8 hidden w-px bg-emerald-200 lg:block" />
            <div className="aspect-4/5 overflow-hidden bg-slate-100 lg:h-155 lg:w-full">
              <img
                src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=88"
                alt="একটি ছোট ব্যবসার বিক্রয় কার্যক্রম"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
