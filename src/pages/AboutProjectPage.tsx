import { BookOpen, Cpu, FileCheck2, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { QUARTILE_METHOD_DESCRIPTION, QUARTILE_METHOD_NAME } from '../utils/statistics';

export function AboutProjectPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      {/* Identity & Academic Project Card */}
      <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6 sm:p-8">
        <BrandLogo size="lg" />
        <p className="mt-3 text-sm font-medium text-[#059669] dark:text-[#10B981]">
          Intelligent Engineering. Accurate Analytics. Powerful Insights.
        </p>

        <dl className="mt-6 pt-6 border-t border-[#E2E8F0] dark:border-emerald-950/70 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
          <div>
            <dt className="text-xs text-[#64748B] dark:text-slate-400">Application Name</dt>
            <dd className="mt-1 font-semibold text-[#0F172A] dark:text-white">
              VGT ANALYTICS PRO
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748B] dark:text-slate-400">Project Title</dt>
            <dd className="mt-1 font-semibold text-[#0F172A] dark:text-white">
              Diesel Engine VGT and MAP Statistical Analysis
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748B] dark:text-slate-400">Course</dt>
            <dd className="mt-1 font-medium text-[#0F172A] dark:text-slate-200">
              Quantitative Reasoning-I
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748B] dark:text-slate-400">Course Code</dt>
            <dd className="mt-1 font-mono font-semibold text-[#064E3B] dark:text-[#10B981]">
              GE-120
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748B] dark:text-slate-400">Department</dt>
            <dd className="mt-1 font-medium text-[#0F172A] dark:text-slate-200">
              Computer Science
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748B] dark:text-slate-400">Core Variables & Units</dt>
            <dd className="mt-1 font-mono text-xs text-[#0F172A] dark:text-slate-200">
              Time_s (s) · VGT_Position_percent (%) · MAP_kPa (kPa)
            </dd>
          </div>
        </dl>

        <div className="mt-6 pt-6 border-t border-[#E2E8F0] dark:border-emerald-950/70">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Project Purpose
          </h2>
          <p className="mt-2 text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
            To statistically analyze <span className="font-mono">MAP_kPa</span> and investigate its response to changes in{' '}
            <span className="font-mono">VGT_Position_percent</span> over time.
          </p>
        </div>
      </section>

      {/* Platform Functional Architecture */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          {
            icon: FileCheck2,
            title: 'Strict Data Validation & Transparency',
            body: 'Parses local CSV and Excel (.xlsx, .xls) telemetry files entirely client-side, validates exact required column headers, preserves original data without silent modification, and logs every excluded empty, missing, non-numeric, infinite, or duplicate row.',
          },
          {
            icon: BookOpen,
            title: 'Rigorous Statistical Engine',
            body: `Computes exact Mean, Median, exact Mode (handling ties and continuous no-repeat cases), Histogram Modal Class, Range, Sample/Population Variance & Standard Deviation, Quartiles (${QUARTILE_METHOD_NAME}), IQR, and 1.5 × IQR outlier boundaries.`,
          },
          {
            icon: Cpu,
            title: 'Engineering Visualizations & Diagnostics',
            body: 'Generates five interactive, dataset-driven charts (MAP Histogram, MAP Box Plot, VGT vs Time, MAP vs Time, and Grouped MAP Comparison by VGT Position) alongside optional Pearson linear correlation and explicit dataset limitation notes.',
          },
          {
            icon: ShieldCheck,
            title: 'Academic A4 Reporting & CSV Export',
            body: 'Builds a complete 15-section A4 PDF report with cover page, formatted statistical tables, high-resolution embedded charts, and page numbers directly from uploaded observations — with zero fabricated statistics or external API dependencies.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-5"
            >
              <div className="w-9 h-9 rounded-lg bg-[#D1FAE5]/60 dark:bg-emerald-950/70 text-[#064E3B] dark:text-[#10B981] flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <h3 className="mt-3.5 text-sm font-semibold text-[#0F172A] dark:text-white">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                {item.body}
              </p>
            </div>
          );
        })}
      </section>

      {/* Methodology Note */}
      <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
        <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
          Statistical Methodology Reference
        </h3>
        <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
          <span className="font-semibold text-[#0F172A] dark:text-slate-200">Quartile Convention:</span>{' '}
          {QUARTILE_METHOD_NAME}. {QUARTILE_METHOD_DESCRIPTION}
        </p>
        <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
          <span className="font-semibold text-[#0F172A] dark:text-slate-200">Outlier Criterion:</span>{' '}
          Observations strictly below Q1 − 1.5 × IQR or strictly above Q3 + 1.5 × IQR are flagged as potential outliers and plotted individually outside box-plot whiskers.
        </p>
      </section>
    </div>
  );
}
