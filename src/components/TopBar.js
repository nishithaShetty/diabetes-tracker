import React from "react";
import "./TopBar.css";
import { IconInbox, IconBell } from "./icons";
import ProfileAvatar from "./ProfileAvatar";

export default function TopBar({
  profileName = "User",
  profileEmail = "",
  profileImageSrc,
  inboxCount = 12,
  notificationCount = "15+",
}) {
  return (
    <header className="app-topbar">
      <div className="app-topbar-actions">
        <button type="button" className="app-topbar-iconbtn" aria-label={`Inbox, ${inboxCount} unread`}>
          <IconInbox className="app-topbar-svg" />
          <span className="app-topbar-badge">{inboxCount}</span>
        </button>
        <button type="button" className="app-topbar-iconbtn" aria-label={`Notifications, ${notificationCount}`}>
          <IconBell className="app-topbar-svg" />
          <span className="app-topbar-badge">{notificationCount}</span>
        </button>
        <div className="app-topbar-profile">
          <ProfileAvatar name={profileName} src={profileImageSrc} size={40} />
          <div className="app-topbar-profile__text">
            <span className="app-topbar-profile__name">{profileName}</span>
            {profileEmail ? (
              <span className="app-topbar-profile__email">{profileEmail}</span>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
