import { ImageResponse } from "next/og";

export const alt = "Abyssworks Studio";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#07090E",
          padding: "56px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#0E121B",
            border: "1px solid #222938",
            borderRadius: "16px",
            padding: "56px 64px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <div
              style={{
                width: "12px",
                height: "12px",
                borderRadius: "9999px",
                backgroundColor: "#5B9BFF",
              }}
            />
            <span
              style={{
                color: "#B2BCCB",
                fontSize: "24px",
                fontWeight: 500,
                letterSpacing: "-0.01em",
              }}
            >
              abyssworks.dev
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
            }}
          >
            <div
              style={{
                color: "#F2F5F9",
                fontSize: "64px",
                fontWeight: 700,
                letterSpacing: "-0.03em",
                lineHeight: 1.1,
              }}
            >
              Abyssworks Studio
            </div>
            <div
              style={{
                color: "#B2BCCB",
                fontSize: "30px",
                fontWeight: 400,
                letterSpacing: "-0.01em",
              }}
            >
              Engineering Notes & Architecture
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid #222938",
              paddingTop: "24px",
              color: "#B2BCCB",
              fontSize: "20px",
            }}
          >
            <span>Solutions against the Deep</span>
            <span>blog.abyssworks.dev</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
