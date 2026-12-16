const stroke = { stroke: "currentColor", fill: "none", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" };

export function IconSearch(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" {...stroke} />
      <path d="M15.5 15.5L20 20" {...stroke} />
    </svg>
  );
}

export function IconInbox(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path d="M4 6h16v12H4V6z" {...stroke} />
      <path d="M4 10l3 3h10l3-3" {...stroke} />
    </svg>
  );
}

export function IconBell(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path d="M6 10a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7" {...stroke} />
      <path d="M10.3 20a1.7 1.7 0 0 0 3.4 0" {...stroke} />
    </svg>
  );
}

export function IconDashboard(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <rect x="3" y="3" width="8" height="8" rx="1.5" {...stroke} />
      <rect x="13" y="3" width="8" height="8" rx="1.5" {...stroke} />
      <rect x="3" y="13" width="8" height="8" rx="1.5" {...stroke} />
      <rect x="13" y="13" width="8" height="8" rx="1.5" {...stroke} />
    </svg>
  );
}

export function IconChartBars(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path d="M4 20V4M8 20v-9M12 20V9M16 20v-5M20 20v-12" {...stroke} />
    </svg>
  );
}

export function IconReport(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path d="M4 19V5h10l4 4v10H4z" {...stroke} />
      <path d="M14 5v4h4M8 12h8M8 16h6" {...stroke} />
      <path d="M17 8l3-3" {...stroke} />
    </svg>
  );
}

export function IconDocument(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" {...stroke} />
      <path d="M14 3v5h5M8 13h8M8 17h6" {...stroke} />
    </svg>
  );
}

export function IconList(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path d="M9 6h11M9 12h11M9 18h11M5 6h.01M5 12h.01M5 18h.01" {...stroke} />
    </svg>
  );
}

export function IconBuilding(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path d="M4 20V10l4-2v12M8 8l8-4v16M8 20V12m8 8V8m0 12h4V10l-4-2" {...stroke} />
    </svg>
  );
}

export function IconTrash(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V5h6v2" {...stroke} />
    </svg>
  );
}

export function IconSparkle(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path
        d="M12 3l1.2 4.4L18 9l-4.8 1.6L12 15l-1.2-4.4L6 9l4.8-1.6L12 3zM19 14l.6 2.2L22 17l-2.4.8L19 20l-.6-2.2L16 17l2.4-.8L19 14z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

export function IconSliders(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4" {...stroke} />
    </svg>
  );
}

export function IconCollapse(props) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden {...props}>
      <rect x="4" y="5" width="16" height="14" rx="2" {...stroke} />
      <path d="M10 5v14" {...stroke} />
    </svg>
  );
}

export function IconPlus(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path d="M12 5v14M5 12h14" {...stroke} />
    </svg>
  );
}

export function IconUpload(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path d="M12 15V3m0 0l4 4m-4-4L8 7M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" {...stroke} />
    </svg>
  );
}

export function IconLogout(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...props}>
      <path d="M10 17v2a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-6a2 2 0 0 0-2 2v2M15 12H3m0 0l3-3m-3 3l3 3" {...stroke} />
    </svg>
  );
}
