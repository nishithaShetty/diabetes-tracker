import React, { useState } from "react";
import "./Sidebar.css";
import {
  IconDashboard,
  IconChartBars,
  IconReport,
  IconDocument,
  IconSparkle,
  IconSliders,
  IconCollapse,
  IconPlus,
  IconLogout,
  IconUpload,
} from "./icons";
import AppBrand from "./AppBrand";

const MENU_IDS = [
  "dashboard",
  "analytics",
  "upload",
  "add",
  "summary",
  "reporting",
  "logout"
];

const MENU_META = {
  dashboard: { label: "Dashboard", Icon: IconDashboard },
  analytics: { label: "Blood Sugar Analytics", Icon: IconChartBars },
  upload: { label: "Upload", Icon: IconUpload },
  add: { label: "Add Records", Icon: IconPlus },
  summary: { label: "Summary", Icon: IconDocument },
  reporting: { label: "Reporting", Icon: IconReport },
  logout: { label: "Logout", Icon: IconLogout }
  
};

const SLIM_ORDER = [...MENU_IDS.map((id) => ({ id, Icon: MENU_META[id].Icon, nav: true }))];

export default function Sidebar({
  activePage = "dashboard",
  onNavigate,
}) {
  const [expanded, setExpanded] = useState(true);

  return (
    <aside
      className={`ps-shell${expanded ? " ps-shell--expanded" : " ps-shell--slim"}`}
      aria-label="Application navigation"
    >
      {!expanded ? (
        <div className="ps-slim">
          <button
            type="button"
            className="ps-iconbtn ps-slim-brand-btn"
            aria-label="KURMA"
            onClick={() => setExpanded(true)}
          >
            <AppBrand showName={false} />
          </button>

          <button
            type="button"
            className="ps-iconbtn ps-slim-expand"
            onClick={() => setExpanded(true)}
            aria-label="Expand sidebar"
          >
            <IconCollapse className="ps-icon-flip" />
          </button>

          <nav className="ps-slim-nav" aria-label="Primary icons">
            {SLIM_ORDER.map(({ id, Icon, nav }) => {
              const isActive = nav && activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`ps-slim-item${isActive ? " is-active" : ""}`}
                  onClick={() => {
                    if (nav) onNavigate?.(id);
                    setExpanded(true);
                  }}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon className="ps-icon" />
                </button>
              );
            })}
          </nav>

          <div className="ps-slim-footer">
            <button type="button" className="ps-iconbtn ps-sparkle-ring" aria-label="Assistant">
              <IconSparkle className="ps-sparkle" />
            </button>
            <button type="button" className="ps-iconbtn" aria-label="Settings">
              <IconSliders className="ps-icon" />
            </button>
          </div>
        </div>
      ) : (
        <div className="ps-expanded">
          <header className="ps-exp-header">
            <AppBrand className="app-brand--sidebar" />
            <button
              type="button"
              className="ps-iconbtn ps-collapse-btn"
              onClick={() => setExpanded(false)}
              aria-expanded={true}
              aria-label="Collapse sidebar"
            >
              <IconCollapse />
            </button>
          </header>

          <div className="ps-divider" />

          <div className="ps-section ps-menu-block">
            <div className="ps-menu-label">Menu</div>
            <nav className="ps-menu" aria-label="Menu">
              {MENU_IDS.map((id) => {
                const { label, Icon } = MENU_META[id];
                const isActive = activePage === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`ps-menu-item${isActive ? " is-active" : ""}`}
                    onClick={() => onNavigate?.(id)}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <Icon className="ps-icon-muted" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="ps-spacer" />

          <div className="ps-divider" />
        </div>
      )}
    </aside>
  );
}
