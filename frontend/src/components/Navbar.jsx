import { NavLink } from "react-router-dom";
import { LayoutDashboard, ClipboardList, FlaskConical, Bell } from "lucide-react";
import lorealLogo from "../assets/loreal.svg";

const links = [
  { to: "/",        label: "Dashboard", icon: LayoutDashboard },
  { to: "/lots",    label: "Lots",      icon: ClipboardList   },
  { to: "/saisie",  label: "Saisie",    icon: FlaskConical    },
  { to: "/alertes", label: "Alertes",   icon: Bell            },
];

export default function Navbar() {
  return (
    <nav style={{
      width: 210, background: "#111118", borderRight: "0.5px solid rgba(255,255,255,0.07)",
      display: "flex", flexDirection: "column", minHeight: "100vh", flexShrink: 0,
    }}>
      {/* Logo area */}
      <div style={{ padding: "22px 18px 18px", borderBottom: "0.5px solid rgba(255,255,255,0.07)" }}>

        {/* Logo L'Oréal */}
        <img
          src={lorealLogo}
          alt="L'Oréal Group"
          style={{
            height: 20,
            filter: "brightness(0) invert(1)",
            opacity: 0.75,
            marginBottom: 14,
            display: "block",
          }}
        />

        {/* Séparateur */}
        <div style={{ height: "0.5px", background: "rgba(255,255,255,0.07)", marginBottom: 14 }} />

        {/* QualityLab badge */}
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div style={{
            width: 30, height: 30, background: "#c8102e", borderRadius: 7,
            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          }}>
            <FlaskConical size={15} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#f1f0ee", letterSpacing: "0.01em" }}>
              QualityLab 4.0
            </div>
            <div style={{ fontSize: 10, color: "rgba(241,240,238,0.3)", marginTop: 1 }}>
              Gauchy · Simulation
            </div>
          </div>
        </div>
      </div>

      {/* Navigation links */}
      <div style={{ flex: 1, padding: "12px 10px" }}>
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === "/"} style={{ textDecoration: "none" }}>
            {({ isActive }) => (
              <div style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "10px 12px", borderRadius: 8, marginBottom: 3,
                background: isActive ? "rgba(200,16,46,0.15)" : "transparent",
                color: isActive ? "#ff4d6d" : "rgba(241,240,238,0.4)",
                fontSize: 13, fontWeight: isActive ? 500 : 400,
                cursor: "pointer", transition: "all 0.15s",
              }}
              onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = "rgba(255,255,255,0.04)"; e.currentTarget.style.color = isActive ? "#ff4d6d" : "rgba(241,240,238,0.7)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = isActive ? "rgba(200,16,46,0.15)" : "transparent"; e.currentTarget.style.color = isActive ? "#ff4d6d" : "rgba(241,240,238,0.4)"; }}
              >
                <Icon size={16} />
                {label}
                {label === "Alertes" && (
                  <span style={{
                    marginLeft: "auto", background: "#c8102e", color: "#fff",
                    fontSize: 9, borderRadius: 20, padding: "2px 6px", fontWeight: 600,
                    letterSpacing: "0.02em",
                  }}>LIVE</span>
                )}
              </div>
            )}
          </NavLink>
        ))}
      </div>

      {/* Footer */}
      <div style={{ padding: "14px 18px", borderTop: "0.5px solid rgba(255,255,255,0.07)" }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 6, marginBottom: 6,
        }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#4ade80" }} />
          <span style={{ fontSize: 10, color: "#4ade80", fontWeight: 500 }}>Système opérationnel</span>
        </div>
        <div style={{ fontSize: 10, color: "rgba(241,240,238,0.2)", lineHeight: 1.6 }}>
          Candidature · Ingénieur Performance<br />M1/M2 · Sept. 2026
        </div>
      </div>
    </nav>
  );
}