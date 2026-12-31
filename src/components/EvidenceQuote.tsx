import { Check, Copy, Quote } from 'lucide-react';
import { useState } from 'react';
import { copyToClipboard } from '../lib/exportBrief';

interface EvidenceQuoteProps {
  quote: string | null;
  verified?: boolean;
  label?: string;
}

export function EvidenceQuote({ quote, verified = true, label }: EvidenceQuoteProps) {
  const [copied, setCopied] = useState(false);

  if (!quote) {
    return (
      <p className="text-xs italic text-[#8B6F9E]">
        No direct verbatim phrase cited in source request.
      </p>
    );
  }

  const handleCopy = async () => {
    const ok = await copyToClipboard(quote);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <div className="group flex items-start justify-between gap-3 rounded-xl border border-[#E7DAF7] bg-[#FBF7FF] px-3.5 py-2.5 text-sm text-[#432959]">
      <div className="flex min-w-0 items-start gap-2">
        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B485DF]" />
        <div className="min-w-0">
          {label && (
            <div className="mb-0.5 text-[11px] font-medium text-[#7D5E99]">{label}</div>
          )}
          <p className="font-mono text-[12.5px] leading-relaxed break-words text-[#3D2553]">
            “{quote}”
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#735A88]">
            {verified ? 'Verified verbatim match in source text' : 'Unverified quote — review manually'}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleCopy}
        title="Copy source quote"
        className="shrink-0 rounded-lg p-1.5 text-[#8A67A8] transition hover:bg-[#EFE5FB] hover:text-[#4B2868]"
        aria-label="Copy source quote"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-[#1D7348]" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}
