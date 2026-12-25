'use client';

import { useState } from 'react';

export default function CopyField({ label, value, id }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch (e) {
      setCopied(false);
    }
  }

  return (
    <div className="copy-field" id={id}>
      <div className="copy-field-body">
        <div className="copy-field-label">{label}</div>
        <div className="copy-field-value">{value}</div>
      </div>
      <button
        type="button"
        className={'btn btn-ghost btn-sm' + (copied ? ' btn-copied' : '')}
        onClick={onCopy}
        aria-label={copied ? `${label} copied` : `Copy ${label}`}
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}
