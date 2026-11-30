import React, { useState } from 'react';
import { Clock, Plus } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Treatment } from '../types/crm';

const CATEGORIES: Array<'All' | Treatment['category']> = [
  'All',
  'Botox',
  'Dermal Fillers',
  'Laser Treatments',
  'Skin Rejuvenation',
  'Medical-Grade Facials',
  'Skin Consultations',
];

export const TreatmentsView: React.FC = () => {
  const { treatments, doctors, openBookingWithPreset } = useCRM();
  const [selectedCategory, setSelectedCategory] = useState<'All' | Treatment['category']>('All');

  const visible =
    selectedCategory === 'All'
      ? treatments
      : treatments.filter((t) => t.category === selectedCategory);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#EDE2E5] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#2A1F24]">
              Aesthetic Treatments &amp; Services
            </h2>
            <p className="text-xs text-[#6E5A62] mt-0.5">
              Service durations, sample clinic pricing, and Zenoti service catalog identifiers
            </p>
          </div>
          <span className="text-xs font-mono text-[#6E5A62] tabular-nums">
            {treatments.length} clinical services
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#6D1D3A] text-white'
                  : 'bg-[#FDF8F9] text-[#55474D] border border-[#EDE2E5] hover:bg-[#FCEEEF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {visible.map((treatment) => {
          const qualifiedDoctors = doctors.filter((d) =>
            d.assignedTreatmentIds.includes(treatment.id)
          );

          return (
            <article
              key={treatment.id}
              className="bg-white border border-[#EDE2E5] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#6E5A62]">
                  <span className="font-semibold text-[#6D1D3A]">{treatment.category}</span>
                  <span className="font-mono tabular-nums text-[#8C757E]">
                    {treatment.zenotiServiceId}
                  </span>
                </div>

                <h3 className="font-display text-2xl font-semibold text-[#2A1F24]">
                  {treatment.name}
                </h3>

                <p className="text-xs text-[#55474D] leading-relaxed">
                  {treatment.description}
                </p>

                <div className="pt-2 text-xs text-[#6E5A62]">
                  <span className="font-medium text-[#2A1F24]">Specialists: </span>
                  {qualifiedDoctors.map((d) => d.name).join(', ')}
                </div>
              </div>

              <div className="pt-4 border-t border-[#EDE2E5] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#55474D]">
                    <Clock className="w-3.5 h-3.5 text-[#8C757E]" />
                    <span>{treatment.durationMinutes} min</span>
                  </span>
                  <span className="text-[#CBB8BE]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-base font-semibold text-[#2A1F24] tabular-nums">
                    ${treatment.price}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openBookingWithPreset({
                      treatmentId: treatment.id,
                      doctorId: qualifiedDoctors[0]?.id,
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#6D1D3A] hover:bg-[#55142C] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Book</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
