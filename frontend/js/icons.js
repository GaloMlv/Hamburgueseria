import { html } from "./utils.js";

export function Icon({ name, className = "w-4 h-4" }) {
  const props = {
    class: className,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.75",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
  };

  switch (name) {
    case "arrow-right":
      return html`<svg ...${props}><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></svg>`;
    case "arrow-up-right":
      return html`<svg ...${props}><path d="M7 17 17 7" /><path d="M8 7h9v9" /></svg>`;
    case "bag":
      return html`<svg ...${props}><path d="M6 7h12l-1 13H7L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" /></svg>`;
    case "search":
      return html`<svg ...${props}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>`;
    case "sliders":
      return html`<svg ...${props}><path d="M4 21v-7" /><path d="M4 10V3" /><path d="M12 21v-9" /><path d="M12 8V3" /><path d="M20 21v-5" /><path d="M20 12V3" /><path d="M1 14h6" /><path d="M9 8h6" /><path d="M17 16h6" /></svg>`;
    case "map-pin":
      return html`<svg ...${props}><path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10Z" /><circle cx="12" cy="11" r="2.2" /></svg>`;
    case "clock":
      return html`<svg ...${props}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>`;
    case "truck":
      return html`<svg ...${props}><path d="M3 6h11v10H3z" /><path d="M14 9h4l3 3v4h-7V9Z" /><circle cx="7" cy="18" r="2" /><circle cx="17.5" cy="18" r="2" /></svg>`;
    case "store":
      return html`<svg ...${props}><path d="M4 10v10h16V10" /><path d="M3 10l1.5-5h15L21 10" /><path d="M9 20v-6h6v6" /></svg>`;
    case "phone":
      return html`<svg ...${props}><path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 3.08 5.18 2 2 0 0 1 5.06 3h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L9 10.91a16 16 0 0 0 4.09 4.09l1.27-1.31a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92Z" /></svg>`;
    case "check":
      return html`<svg ...${props}><path d="m5 12 4.5 4.5L19 7" /></svg>`;
    case "refresh":
      return html`<svg ...${props}><path d="M3 12a9 9 0 0 1 15.36-6.36L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15.36 6.36L3 16" /><path d="M3 21v-5h5" /></svg>`;
    case "lock":
      return html`<svg ...${props}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>`;
    case "compass":
      return html`<svg ...${props}><circle cx="12" cy="12" r="9" /><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" /></svg>`;
    case "layers":
      return html`<svg ...${props}><polygon points="12 3 3 8 12 13 21 8 12 3" /><polyline points="3 12.5 12 17.5 21 12.5" /><polyline points="3 17 12 22 21 17" /></svg>`;
    case "menu":
      return html`<svg ...${props}><line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" /></svg>`;
    case "x":
      return html`<svg ...${props}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>`;
    case "instagram":
      return html`<svg ...${props}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" /></svg>`;
    default:
      return null;
  }
}
