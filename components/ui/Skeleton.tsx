export function Skeleton({
  width = "100%",
  height = 16,
  radius = 8,
}: {
  width?: number | string;
  height?: number | string;
  radius?: number;
}) {
  return (
    <div
      aria-hidden
      style={{
        width,
        height,
        borderRadius: radius,
        background:
          "linear-gradient(90deg, rgba(15,23,42,0.06), rgba(15,23,42,0.12), rgba(15,23,42,0.06))",
        backgroundSize: "200% 100%",
        animation: "maa-shimmer 1.2s ease-in-out infinite",
      }}
    />
  );
}
