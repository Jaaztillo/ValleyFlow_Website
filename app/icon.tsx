import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#fde047",
          border: "3px solid #ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#000000",
        }}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          style={{ width: "22px", height: "22px" }}
        >
          <path
            d="M2 4H8V10H14V16H18V10H24V4H30V10H24V16H18V22H14V16H8V10H2V4Z"
            fill="#000000"
          />
          <rect x="6" y="24" width="20" height="3" fill="#06b6d4" />
          <rect x="10" y="28" width="12" height="2" fill="#ec4899" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}