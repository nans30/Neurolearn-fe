import { BookOpenCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <Link href="/" className="mb-6 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
          <BookOpenCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-base font-semibold leading-none text-slate-900">
            Neuro Learn AI
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Personalized Knowledge &amp; Adaptive Learning
          </p>
        </div>
      </Link>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
