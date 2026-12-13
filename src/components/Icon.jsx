const paths = {
  lens: 'M8 2H4a2 2 0 0 0-2 2v4m14-6h4a2 2 0 0 1 2 2v4M2 16v4a2 2 0 0 0 2 2h4m14-6v4a2 2 0 0 1-2 2h-4M7 8h10M7 12h10M7 16h6',
  upload: 'M12 16V4m-5 5 5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
  cloud: 'M6 18a5 5 0 0 1-1-9.9 7 7 0 0 1 13.5 1.1A4.5 4.5 0 0 1 18 18m-6 3V10m-4 4 4-4 4 4',
  receipt: 'M5 2l3.5 2L12 2l3.5 2L19 2v20l-3.5-2-3.5 2-3.5-2L5 22ZM9 9h6m-6 4h4',
  ledger: 'M6 3h14v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM3 18a3 3 0 0 1 3-3h14M8 7h7M8 10h4',
  edit: 'M14 5l5 5M4 15 16 3a2.8 2.8 0 0 1 4 4L8 19l-5 1Z',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5M4 15v5h5',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  coffee: 'M3 9h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5ZM17 10h2a3 3 0 0 1 0 6h-2M6 3v2m4-2v2m4-2v2',
  grocery: 'M2 4h3l3 12h11l3-9H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0m9 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  tea: 'M3 10h18a9 9 0 0 1-18 0Zm3 11h12M8 3q-2 2 0 4m5-5q-2 2 0 5m5-4q-2 2 0 4',
  hardware: 'M14 12 6 21a2.4 2.4 0 0 1-3-3l9-8M9 7l5-5 8 8-5 5Z',
  slip: 'M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M2 21h14M4 10h10m0 3h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V8l-4-4m4 6h-3V6',
  check: 'm5 12 4 4 10-10',
  verified: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-15 0 3.5 3.5L17 9',
  shield: 'M12 2 3.5 5v6c0 5 4 9 8.5 11 4.5-2 8.5-6 8.5-11V5ZM8 12l3 3 5-6',
  warning: 'M10.2 4a2.1 2.1 0 0 1 3.6 0L22 18a2 2 0 0 1-2 3H4a2 2 0 0 1-2-3ZM12 9v4m0 4h.01',
  close: 'm6 6 12 12M6 18 18 6',
  down: 'm6 9 6 6 6-6',
  plus: 'M5 12h14M12 5v14',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2l-2 2v.5M12 17h.01',
  image: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 14 5-5 4 4 4-5 5 6M15 8h.1',
};

export default function Icon({ name, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
