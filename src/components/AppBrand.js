import "./AppBrand.css";

export const APP_BRAND_NAME = "KURMA";
export const APP_LOGO_SRC = `${process.env.PUBLIC_URL}/kurma-logo.png`;

export default function AppBrand({ showName = true, className = "" }) {
  return (
    <div className={`app-brand${className ? ` ${className}` : ""}`}>
      <span className="app-brand__mark" aria-hidden="true">
        <img src={APP_LOGO_SRC} alt="" className="app-brand__icon" />
      </span>
      {showName ? <span className="app-brand__name">{APP_BRAND_NAME}</span> : null}
    </div>
  );
}
