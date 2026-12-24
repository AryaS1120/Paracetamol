export interface TrendPoint {
  id: string;
  dateLabel: string;
  value: number;
  secondaryValue?: number;
}

interface VitalsTrendChartProps {
  title: string;
  unit: string;
  primaryLabel: string;
  secondaryLabel?: string;
  points: TrendPoint[];
}

/**
 * Neutral SVG trend chart for vitals readings.
 * Deliberately contains ZERO clinical bands, colour thresholds, or interpretations.
 */
export function VitalsTrendChart({
  title,
  unit,
  primaryLabel,
  secondaryLabel,
  points,
}: VitalsTrendChartProps) {
  if (points.length === 0) {
    return (
      <article className="rounded-[24px] border border-border-subtle bg-card p-5 space-y-2">
        <h3 className="type-heading text-ink">{title}</h3>
        <p className="type-caption text-muted">
          No {title.toLowerCase()} readings logged yet.
        </p>
      </article>
    );
  }

  const width = 420;
  const height = 190;
  const padLeft = 46;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allValues: number[] = [];
  for (const pt of points) {
    allValues.push(pt.value);
    if (typeof pt.secondaryValue === 'number') {
      allValues.push(pt.secondaryValue);
    }
  }

  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const span = rawMax - rawMin;
  const margin = span === 0 ? Math.max(2, Math.abs(rawMin) * 0.05) : span * 0.15;
  const minY = Math.floor((rawMin - margin) * 10) / 10;
  const maxY = Math.ceil((rawMax + margin) * 10) / 10;
  const rangeY = Math.max(maxY - minY, 1);

  const xFor = (idx: number) =>
    points.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (points.length - 1)) * plotW;

  const yFor = (val: number) => padTop + plotH - ((val - minY) / rangeY) * plotH;

  const primaryCoords = points.map((pt, i) => `${xFor(i).toFixed(1)},${yFor(pt.value).toFixed(1)}`);
  const hasSecondary = points.some((pt) => typeof pt.secondaryValue === 'number');
  const secondaryCoords = hasSecondary
    ? points
        .map((pt, i) =>
          typeof pt.secondaryValue === 'number'
            ? `${xFor(i).toFixed(1)},${yFor(pt.secondaryValue).toFixed(1)}`
            : null,
        )
        .filter((s): s is string => Boolean(s))
    : [];

  const latest = points[points.length - 1];
  const midY = Math.round(((minY + maxY) / 2) * 10) / 10;

  return (
    <article className="rounded-[24px] border border-border-subtle bg-card p-5 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="type-heading text-ink">{title}</h3>
        <p className="type-caption font-bold text-ink">
          Latest:{' '}
          {typeof latest.secondaryValue === 'number'
            ? `${latest.value} / ${latest.secondaryValue} ${unit}`
            : `${latest.value} ${unit}`}
        </p>
      </div>

      <figure className="space-y-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${title} trend chart showing ${points.length} logged ${
            points.length === 1 ? 'reading' : 'readings'
          } in ${unit}.`}
          className="h-auto w-full overflow-visible"
        >
          {/* Neutral horizontal guide lines */}
          {[maxY, midY, minY].map((tickVal, idx) => {
            const y = yFor(tickVal);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--border-subtle)"
                  strokeWidth="1"
                  strokeDasharray={idx === 1 ? '4 4' : undefined}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="var(--text-muted)"
                >
                  {tickVal}
                </text>
              </g>
            );
          })}

          {/* Primary polyline */}
          {points.length > 1 && (
            <polyline
              fill="none"
              stroke="var(--brand-primary)"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={primaryCoords.join(' ')}
            />
          )}

          {/* Secondary polyline (e.g., diastolic BP) */}
          {hasSecondary && secondaryCoords.length > 1 && (
            <polyline
              fill="none"
              stroke="var(--text-ink)"
              strokeWidth="2"
              strokeDasharray="6 4"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={secondaryCoords.join(' ')}
            />
          )}

          {/* Data markers + X-axis date labels */}
          {points.map((pt, idx) => {
            const cx = xFor(idx);
            const cy = yFor(pt.value);
            const showDate =
              points.length <= 5 ||
              idx === 0 ||
              idx === points.length - 1 ||
              idx === Math.floor(points.length / 2);

            return (
              <g key={pt.id}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="4.5"
                  fill="var(--brand-primary)"
                  stroke="var(--bg-card)"
                  strokeWidth="1.5"
                >
                  <title>{`${pt.dateLabel}: ${primaryLabel} ${pt.value} ${unit}`}</title>
                </circle>

                {typeof pt.secondaryValue === 'number' && (
                  <rect
                    x={cx - 4}
                    y={yFor(pt.secondaryValue) - 4}
                    width="8"
                    height="8"
                    rx="2"
                    fill="var(--text-ink)"
                    stroke="var(--bg-card)"
                    strokeWidth="1.5"
                  >
                    <title>{`${pt.dateLabel}: ${secondaryLabel || 'Second'} ${pt.secondaryValue} ${unit}`}</title>
                  </rect>
                )}

                {showDate && (
                  <text
                    x={cx}
                    y={height - 8}
                    textAnchor="middle"
                    fontSize="11"
                    fill="var(--text-muted)"
                  >
                    {pt.dateLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <figcaption className="flex flex-wrap items-center justify-between gap-2 type-caption text-muted">
          <span className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full bg-primary"
                aria-hidden="true"
              />
              <span>
                {primaryLabel} ({unit})
              </span>
            </span>
            {hasSecondary && secondaryLabel && (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-[2px] bg-ink"
                  aria-hidden="true"
                />
                <span>
                  {secondaryLabel} ({unit})
                </span>
              </span>
            )}
          </span>
          <span>
            {points.length} {points.length === 1 ? 'reading' : 'readings'}
          </span>
        </figcaption>
      </figure>
    </article>
  );
}
