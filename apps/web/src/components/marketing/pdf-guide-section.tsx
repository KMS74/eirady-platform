'use client';

import type { SupportedLocale } from '@pms/shared';
import { BookOpen, CheckCircle2, Download } from 'lucide-react';
import { useLocale } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';

export function PdfGuideSection() {
  const locale = useLocale() as SupportedLocale;
  const copy = MARKETING_CONTENT[locale].guideSection;

  return (
    <section
      id="user-guide"
      className="scroll-mt-20 border-b border-border/80 bg-background py-14 sm:py-18"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="grid items-center lg:grid-cols-12">
            <div className="bg-[#0E151D] p-6 text-white sm:p-8 lg:col-span-5">
              <h2 className="font-display text-xl font-bold text-white">
                {copy.coverTitle}
              </h2>
              <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#141D28]">
                <Image
                  src="/brand/guide-cover-illustration.jpg"
                  alt={copy.coverTitle}
                  width={960}
                  height={540}
                  className="h-auto w-full object-cover"
                />
              </div>
            </div>

            <div className="space-y-5 p-6 sm:p-8 lg:col-span-7">
              <div className="space-y-2">
                <h3 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {copy.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {copy.subtitle}
                </p>
              </div>

              <ul className="grid gap-2.5 sm:grid-cols-2">
                {copy.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs leading-relaxed text-foreground sm:text-sm"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <Button
                  asChild
                  size="lg"
                  className="h-auto min-h-11 w-full gap-2 whitespace-normal bg-brand px-5 py-2.5 text-center text-sm font-semibold text-brand-foreground hover:bg-brand/90 sm:w-auto"
                >
                  <a href={copy.primaryPdfHref} download>
                    <Download className="h-4 w-4 shrink-0" />
                    <span>{copy.downloadPrimaryPdf}</span>
                  </a>
                </Button>

                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="h-auto min-h-11 w-full gap-2 whitespace-normal px-4 py-2.5 text-center text-sm font-medium sm:w-auto"
                >
                  <a href={copy.altPdfHref} download>
                    <Download className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span>{copy.downloadAltPdf}</span>
                  </a>
                </Button>

                <Button
                  asChild
                  variant="ghost"
                  size="lg"
                  className="h-auto min-h-11 w-full gap-2 whitespace-normal px-4 py-2.5 text-center text-sm font-medium text-muted-foreground hover:text-foreground sm:w-auto"
                >
                  <Link href="/guide">
                    <BookOpen className="h-4 w-4 shrink-0 text-brand" />
                    <span>{copy.openInteractiveGuide}</span>
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
