// Shared SVG icons — 1.5 stroke, 16×16 viewBox, currentColor
// Kept simple: line icons only, no gradients, no fills.

const icon = (path, viewBox = "0 0 16 16") => (props) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox={viewBox}
    width={props?.size || 14}
    height={props?.size || 14}
    fill="none"
    stroke="currentColor"
    strokeWidth={props?.stroke || 1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={props?.style}
    className={props?.className}
    dangerouslySetInnerHTML={{ __html: path }}
  />
);

const Icons = {
  Search:   icon('<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>'),
  Json:     icon('<path d="M4 3v2c0 1-1 1.5-2 1.5 1 0 2 .5 2 1.5v2c0 1 0 2 2 2"/><path d="M12 3v2c0 1 1 1.5 2 1.5-1 0-2 .5-2 1.5v2c0 1 0 2-2 2"/>'),
  Docker:   icon('<rect x="2" y="7" width="2" height="2"/><rect x="5" y="7" width="2" height="2"/><rect x="8" y="7" width="2" height="2"/><rect x="5" y="4" width="2" height="2"/><rect x="8" y="4" width="2" height="2"/><rect x="8" y="1" width="2" height="2"/><path d="M11 8h4c0 2-1 3.5-3 3.5H4C2 11.5 1 10 1 8"/>'),
  Port:     icon('<rect x="2" y="2" width="12" height="12" rx="1.5"/><path d="M2 6h12M6 2v12"/>'),
  Process:  icon('<rect x="2" y="3" width="12" height="2.5" rx="0.5"/><rect x="2" y="7" width="12" height="2.5" rx="0.5"/><rect x="2" y="11" width="12" height="2.5" rx="0.5"/><circle cx="4" cy="4.25" r="0.4" fill="currentColor"/><circle cx="4" cy="8.25" r="0.4" fill="currentColor"/><circle cx="4" cy="12.25" r="0.4" fill="currentColor"/>'),
  Regex:    icon('<path d="M11 3v4M9 4l4 2M13 4l-4 2"/><circle cx="4" cy="12" r="1.2"/>'),
  Base64:   icon('<path d="M3 5V3h2M13 5V3h-2M3 11v2h2M13 11v2h-2"/><path d="M6 6.5h1.5M6 9.5h1.5M9.5 6.5H10v3"/>'),
  Time:     icon('<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2 1.5"/>'),
  Hash:     icon('<path d="M3 6h10M3 10h10M6 3l-1 10M11 3l-1 10"/>'),
  Color:    icon('<circle cx="8" cy="8" r="6"/><circle cx="5.5" cy="6" r="0.8" fill="currentColor" stroke="none"/><circle cx="10.5" cy="6" r="0.8" fill="currentColor" stroke="none"/><circle cx="10.5" cy="10" r="0.8" fill="currentColor" stroke="none"/>'),
  Diff:     icon('<path d="M4 2v8M4 14V12M4 10a2 2 0 002 2h4"/><circle cx="4" cy="12" r="1.3"/><path d="M12 14V6M12 2v2M12 4a2 2 0 00-2-2H6"/><circle cx="12" cy="4" r="1.3"/>'),
  Qr:       icon('<rect x="2" y="2" width="4" height="4"/><rect x="10" y="2" width="4" height="4"/><rect x="2" y="10" width="4" height="4"/><path d="M10 10h1v1h-1zM12 10h1v1h-1zM10 12h1v1h-1zM13 12h1v1h-1zM12 13h1v1h-1z" fill="currentColor" stroke="none"/>'),
  Uuid:     icon('<rect x="2" y="4" width="12" height="8" rx="1.5"/><path d="M4 8h1M7 8h1M10 8h1M13 8h-1" />'),
  Jwt:      icon('<path d="M8 2v12M4 4l8 8M12 4l-8 8"/>'),
  Yaml:     icon('<path d="M3 3l2 4v6M7 3L5 7"/><path d="M10 3v5M10 11v2"/><circle cx="10" cy="9.5" r="0.6" fill="currentColor" stroke="none"/>'),
  Sql:      icon('<ellipse cx="8" cy="3.5" rx="5" ry="1.5"/><path d="M3 3.5v9c0 .8 2.2 1.5 5 1.5s5-.7 5-1.5v-9"/><path d="M3 8c0 .8 2.2 1.5 5 1.5s5-.7 5-1.5"/>'),
  Settings: icon('<circle cx="8" cy="8" r="2"/><path d="M8 1v2M8 13v2M15 8h-2M3 8H1M12.95 3.05l-1.4 1.4M4.45 11.55l-1.4 1.4M12.95 12.95l-1.4-1.4M4.45 4.45l-1.4-1.4"/>'),
  Pin:      icon('<path d="M8 1v6M8 7L4.5 10.5M8 7l3.5 3.5M8 11v4"/>'),
  Plus:     icon('<path d="M8 3v10M3 8h10"/>'),
  X:        icon('<path d="M4 4l8 8M12 4l-8 8"/>'),
  Chevron:  icon('<path d="M6 4l4 4-4 4"/>'),
  ChevronD: icon('<path d="M4 6l4 4 4-4"/>'),
  Copy:     icon('<rect x="5" y="5" width="8" height="8" rx="1"/><path d="M3 11V3h8"/>'),
  Check:    icon('<path d="M3 8.5L6.5 12 13 4.5"/>'),
  Filter:   icon('<path d="M2 3h12l-4.5 6v4l-3 1v-5L2 3z"/>'),
  Refresh:  icon('<path d="M13 3v4h-4M3 13v-4h4"/><path d="M13 7a5 5 0 00-9-2M3 9a5 5 0 009 2"/>'),
  Play:     icon('<path d="M4 3l9 5-9 5V3z"/>'),
  Stop:     icon('<rect x="4" y="4" width="8" height="8"/>'),
  Trash:    icon('<path d="M3 4h10M6 4V2.5h4V4M5 4l.5 9h5L11 4"/>'),
  Terminal: icon('<rect x="1.5" y="3" width="13" height="10" rx="1"/><path d="M4 7l2 1.5L4 10M7.5 10h4"/>'),
  Folder:   icon('<path d="M2 4.5A1 1 0 013 3.5h3l1.5 1.5H13a1 1 0 011 1V12a1 1 0 01-1 1H3a1 1 0 01-1-1V4.5z"/>'),
  Star:     icon('<path d="M8 2l1.8 3.8 4.2.6-3 3 .7 4.1L8 11.6 4.3 13.5 5 9.4l-3-3 4.2-.6L8 2z"/>'),
  Cpu:      icon('<rect x="4" y="4" width="8" height="8" rx="1"/><rect x="6" y="6" width="4" height="4"/><path d="M6 1v3M10 1v3M6 12v3M10 12v3M1 6h3M1 10h3M12 6h3M12 10h3"/>'),
  Mem:      icon('<rect x="1" y="5" width="14" height="6" rx="1"/><path d="M4 5v6M7 5v6M10 5v6M13 5v6"/>'),
  Net:      icon('<path d="M2 12a6 6 0 0112 0M4 12a4 4 0 018 0M7 12a1 1 0 012 0"/>'),
  Disk:     icon('<ellipse cx="8" cy="4" rx="5" ry="1.5"/><path d="M3 4v8a5 1.5 0 0010 0V4"/>'),
  Arrow:    icon('<path d="M3 8h10M9 4l4 4-4 4"/>'),
  More:     icon('<circle cx="3.5" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="12.5" cy="8" r="1" fill="currentColor" stroke="none"/>'),
  Sun:      icon('<circle cx="8" cy="8" r="3"/><path d="M8 1v2M8 13v2M15 8h-2M3 8H1M12.5 3.5l-1.4 1.4M4.9 11.1l-1.4 1.4M12.5 12.5l-1.4-1.4M4.9 4.9L3.5 3.5"/>'),
  Moon:     icon('<path d="M13 9.5A6 6 0 016.5 3 6 6 0 1013 9.5z"/>'),
  Layout:   icon('<rect x="2" y="2" width="12" height="12" rx="1"/><path d="M2 6h12M6 6v8"/>'),
  Grid:     icon('<rect x="2" y="2" width="5" height="5" rx="0.5"/><rect x="9" y="2" width="5" height="5" rx="0.5"/><rect x="2" y="9" width="5" height="5" rx="0.5"/><rect x="9" y="9" width="5" height="5" rx="0.5"/>'),
  History:  icon('<path d="M3 8a5 5 0 105-5"/><path d="M3 3v3h3M8 5v3l2 2"/>'),
  Ping:     icon('<path d="M2 10c1 1 2 1.5 3 0s1.5-2.5 3-2.5 1.5 2.5 3 2.5 2-1 3 0M2 13c1 1 2 1.5 3 0s1.5-2.5 3-2.5 1.5 2.5 3 2.5 2-1 3 0"/>'),
};

window.Icons = Icons;
