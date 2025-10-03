import { useState } from 'react';
import { Flag, Send } from 'lucide-react';

interface ContentReportingProps {
  onSubmit: (reason: string) => Promise<void> | void;
}

const REASONS = [
  'Inappropriate content',
  'Spam or misleading',
  'Harassment or hate',
  'Other'
];

export default function ContentReporting({ onSubmit }: ContentReportingProps) {
  const [expanded, setExpanded] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      await onSubmit(details ? `${reason}: ${details}` : reason);
      setExpanded(false);
      setDetails('');
    } finally {
      setLoading(false);
    }
  };

  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        className="inline-flex items-center gap-2 text-xs text-red-600 hover:text-red-700"
      >
        <Flag className="h-3 w-3" /> Report
      </button>
    );
  }

  return (
    <div className="mt-2 rounded-xl border border-red-200 bg-red-50 p-3 space-y-3" role="form" aria-label="Report content">
      <div className="flex items-center justify-between text-sm text-red-700">
        <span>Help us keep the community safe</span>
        <button onClick={() => setExpanded(false)} className="text-xs underline">Cancel</button>
      </div>
      <select
        value={reason}
        onChange={e => setReason(e.target.value)}
        className="w-full rounded-lg border border-red-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-300"
      >
        {REASONS.map(r => <option key={r}>{r}</option>)}
      </select>
      <textarea
        value={details}
        onChange={e => setDetails(e.target.value)}
        rows={2}
        placeholder="Provide more detail (optional)"
        className="w-full rounded-lg border border-red-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-300"
      />
      <button
        disabled={loading}
        onClick={submit}
        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
      >
        <Send className="h-3.5 w-3.5" /> Submit
      </button>
    </div>
  );
}
