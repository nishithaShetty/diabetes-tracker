import { useEffect, useState } from "react";
import "./ProfileAvatar.css";

function initialsFromName(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfileAvatar({ name, src, size = 36, className = "" }) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [src]);
  const showImg = Boolean(src) && !imgFailed;
  const style = { "--profile-av-size": `${size}px` };

  return (
    <span
      className={`profile-avatar${className ? ` ${className}` : ""}`}
      style={style}
    >
      {showImg ? (
        <img
          src={src}
          alt=""
          className="profile-avatar__img"
          onError={() => setImgFailed(true)}
          decoding="async"
        />
      ) : (
        <span className="profile-avatar__initials" aria-hidden="true">
          {initialsFromName(name || "")}
        </span>
      )}
    </span>
  );
}
