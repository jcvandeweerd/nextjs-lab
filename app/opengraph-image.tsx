import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = `${site.name}, ${site.role.toLowerCase()}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const rings = Array.from({ length: 9 }, (_, i) => 660 + i * 90);

export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#1a34e0" }}>
      {rings.map((d) => (
        <div
          key={d}
          style={{
            position: "absolute",
            left: 420 - d / 2,
            top: 315 - d / 2,
            width: d,
            height: d,
            borderRadius: d,
            border: "5px solid #8fa2ff",
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          left: 130,
          top: 25,
          width: 580,
          height: 580,
          borderRadius: 580,
          background: "#e6ec8f",
          color: "#0a1140",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          paddingLeft: 80,
        }}
      >
        <div style={{ fontSize: 88, lineHeight: 0.98 }}>Christian</div>
        <div style={{ fontSize: 88, lineHeight: 0.98 }}>van de</div>
        <div style={{ fontSize: 88, lineHeight: 0.98 }}>Weerd</div>
        <div style={{ fontSize: 30, marginTop: 24 }}>{site.role}</div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 930,
          top: 400,
          width: 120,
          height: 120,
          borderRadius: 120,
          background: "#ff5a2b",
        }}
      />
    </div>,
    size,
  );
}
