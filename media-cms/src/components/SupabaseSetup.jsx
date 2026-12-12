import React from 'react';
import { Database, ExternalLink, CheckCircle2 } from 'lucide-react';

export default function SupabaseSetup() {
  return (
    <div className="center-page">
      <div className="setup-card">
        <div className="brand-badge">
          <Database size={24} />
        </div>
        <h1>Connect Your Supabase Project</h1>
        <p className="muted">
          MediaVault CMS uses environment variables for Supabase authentication, media storage, and metadata.
        </p>

        <div className="setup-steps">
          <div className="setup-step">
            <CheckCircle2 size={16} className="accent-icon" />
            <span>
              Create a project in{' '}
              <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">
                Supabase Dashboard <ExternalLink size={12} />
              </a>{' '}
              and run <code>supabase/schema.sql</code> in the SQL Editor.
            </span>
          </div>
          <div className="setup-step">
            <CheckCircle2 size={16} className="accent-icon" />
            <span>
              <strong>Local dev:</strong> Copy <code>.env.example</code> to <code>.env</code> and set{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, then restart the dev server.
            </span>
          </div>
          <div className="setup-step">
            <CheckCircle2 size={16} className="accent-icon" />
            <span>
              <strong>Vercel:</strong> Add <code>VITE_SUPABASE_URL</code> and{' '}
              <code>VITE_SUPABASE_ANON_KEY</code> in Project Settings → Environment Variables and redeploy.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
