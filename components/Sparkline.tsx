"use client";

interface Props {
  data: number[];
  width?: number;
  height?: number;
  stroke?: string;
}

/** A tiny dependency-free SVG sparkline. */
export function Sparkline({
  data,
  width = 120,
  height = 32,
  stroke = "#38bdf8",
}: Props) {
  if (data.length < 2) {
    return <svg width={width} height={height} aria-hidden />;
  }

  let min = Infinity;
  let max = -Infinity;
  for (const v of data) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min || 1;

  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((v - min) / span) * (height - 2) - 1;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
