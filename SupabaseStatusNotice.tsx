import React, { useState } from 'react';
import { AlertCircle, Check, Copy, RefreshCw, X } from 'lucide-react';
import { useCRM } from '../context/CRMContext';

const SUPABASE_GRANT_SQL = `-- Run in Supabase SQL Editor to enable anon CRM read/write access
GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT, INSERT, UPDATE ON public.appointments, public.conversations TO anon;

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon full access appointments" ON public.appointments;
CREATE POLICY "Allow anon full access appointments" ON public.appointments
  FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anon full access conversations" ON public.conversations;
CREATE POLICY "Allow anon full access conversations" ON public.conversations
  FOR ALL TO anon USING (true) WITH CHECK (true);`;

export const SupabaseStatusNotice: React.FC = () => {
  const {
    supabaseError,
    isPermissionError,
    mutationError,
    clearMutationError,
    refreshLiveData,
  } = useCRM();

  const [copied, setCopied] = useState(false);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_GRANT_SQL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (!supabaseError && !mutationError) return null;

  return (
    <div className="space-y-3 mb-6">
      {supabaseError && (
        <div className="bg-white border border-[#ECC5CA] rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#9E2A3B] mt-0.5 shrink-0" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-[#9E2A3B]">
                  Supabase Live Sync Notice
                </p>
                <p className="text-[#55474D]">{supabaseError}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void refreshLiveData()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#6D1D3A] border border-[#E8B4BC] bg-[#FDF8F9] hover:bg-[#FCEEEF] rounded-lg transition-colors whitespace-nowrap self-start"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Sync</span>
            </button>
          </div>

          {isPermissionError && (
            <div className="pt-2 border-t border-[#EDE2E5] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#2A1F24]">
                  Run this SQL once in your Supabase SQL Editor to grant table access for the publishable key:
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopySql()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#6D1D3A] border border-[#E8B4BC] rounded-md hover:bg-[#FCEEEF] whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy SQL</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg text-[11px] font-mono text-[#2A1F24] overflow-x-auto leading-relaxed">
                {SUPABASE_GRANT_SQL}
              </pre>
            </div>
          )}
        </div>
      )}

      {mutationError && (
        <div className="bg-[#FDF2F4] border border-[#ECC5CA] rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#9E2A3B]">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{mutationError}</span>
          </div>
          <button
            type="button"
            onClick={clearMutationError}
            className="p-1 hover:bg-white/60 rounded"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
