export function SocialIcon({ name }: { name: string }) {
  const p = { width: 30, height: 30, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.5, "aria-hidden": true } as const;
  if (name === "Instagram")
    return (<svg {...p}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" /></svg>);
  if (name === "LinkedIn")
    return (<svg {...p}><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M7.5 10.5v6M7.5 7.5v.01M11 16.5v-6m0 2.5c0-1.5 1-2.5 2.5-2.5s2.5 1 2.5 2.5v3.5" /></svg>);
  return (<svg {...p}><path d="M9 19c-4 1.3-4-2-6-2.5m12 4.5v-3.5a3 3 0 0 0-.9-2.4c2.9-.3 6-1.4 6-6.4a5 5 0 0 0-1.4-3.5 4.6 4.6 0 0 0-.1-3.5s-1.1-.3-3.6 1.4a12.4 12.4 0 0 0-6.5 0C6 1.2 4.9 1.5 4.9 1.5a4.6 4.6 0 0 0-.1 3.5A5 5 0 0 0 3.4 8.6c0 5 3.1 6.1 6 6.4a3 3 0 0 0-.9 2.4V21" /></svg>);
}
