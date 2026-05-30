import React, { useState } from "react";
import { AlertTriangle, X, ChevronDown, ChevronUp } from "lucide-react";
import { isSupabaseConfigured } from "../../lib/supabase";

const SetupBanner = () => {
  const [dismissed, setDismissed] = useState(false);
  const [expanded, setExpanded] = useState(false);

  if (isSupabaseConfigured || dismissed) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-md w-full shadow-2xl rounded-sm overflow-hidden">
      {/* Header */}
      <div className="bg-amber-600 text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle size={16} className="flex-shrink-0" />
          <span className="font-sans text-sm font-semibold">
            Supabase Not Configured
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-1 hover:bg-white/20 rounded transition-colors"
          >
            {expanded ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="p-1 hover:bg-white/20 rounded transition-colors"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Body */}
      {expanded && (
        <div className="bg-amber-50 border border-amber-200 p-4">
          <p className="font-sans text-xs text-amber-800 mb-3">
            Sign up and login won't work until you connect Supabase. The site
            content (mock data) is still fully visible.
          </p>
          <p className="font-sans text-xs font-semibold text-amber-900 mb-2">
            Fix it in 2 steps:
          </p>
          <ol className="space-y-2">
            <li className="font-sans text-xs text-amber-800">
              <span className="font-semibold">1.</span> Create a{" "}
              <code className="bg-amber-100 px-1 rounded font-mono">.env</code>{" "}
              file in your project root.
            </li>
            <li className="font-sans text-xs text-amber-800">
              <span className="font-semibold">2.</span> Add your keys from{" "}
              <a
                href="https://supabase.com/dashboard/project/_/settings/api"
                target="_blank"
                rel="noreferrer"
                className="underline text-amber-700"
              >
                Supabase → Settings → API
              </a>
              :
            </li>
          </ol>
          <pre className="mt-2 bg-amber-100 border border-amber-300 rounded-sm p-3 font-mono text-xs text-amber-900 overflow-auto">
            {`REACT_APP_SUPABASE_URL=https://xxxx.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your-anon-key`}
          </pre>
          <p className="font-sans text-xs text-amber-700 mt-2">
            Then restart the server:{" "}
            <code className="font-mono bg-amber-100 px-1 rounded">
              npm start
            </code>
          </p>
        </div>
      )}

      {!expanded && (
        <div className="bg-amber-50 border border-amber-200 px-4 py-2">
          <p className="font-sans text-xs text-amber-700">
            Login/signup won't work.{" "}
            <button
              onClick={() => setExpanded(true)}
              className="underline font-semibold text-amber-800"
            >
              Click to see how to fix it
            </button>
          </p>
        </div>
      )}
    </div>
  );
};

export default SetupBanner;
