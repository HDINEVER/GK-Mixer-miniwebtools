import React, { useEffect, useId, useState } from "react";
import { getPosePresetById, type PoseOverlayData, type PosePresetId } from "../../utils/poseStudio";

interface PoseOverlaySvgProps {
  overlays: PoseOverlayData;
  /** Natural image aspect ratio (width / height) so circles & Chinese labels stay 1:1 undistorted */
  aspectRatio?: number | null;
  /** Optional focused overlay id or colorKey from hovering/clicking a checklist item */
  activeOverlayId?: string | null;
  activeColorKey?: string | null;
}

function buildSmoothPath(pts: Array<[number, number]>): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0][0]} ${pts[0][1]}`;
  if (pts.length === 2) return `M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]}`;
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const xc = (pts[i][0] + pts[i + 1][0]) / 2;
    const yc = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q ${pts[i][0]} ${pts[i][1]}, ${xc} ${yc}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}

function buildArrowPath(
  from: [number, number],
  to: [number, number],
  curved: boolean
): { d: string; mid: [number, number] } {
  const [x1, y1] = from;
  const [x2, y2] = to;
  if (!curved) {
    return {
      d: `M ${x1} ${y1} L ${x2} ${y2}`,
      mid: [(x1 + x2) / 2, (y1 + y2) / 2],
    };
  }
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const bow = Math.min(72, Math.max(28, dist * 0.32));
  const nx = -dy / dist;
  const ny = dx / dist;
  const cx = mx + nx * bow;
  const cy = my + ny * bow;
  return {
    d: `M ${x1} ${y1} Q ${cx} ${cy}, ${x2} ${y2}`,
    mid: [(x1 + 2 * cx + x2) / 4, (y1 + 2 * cy + y2) / 4],
  };
}

const PillTag: React.FC<{
  x: number;
  y: number;
  text: string;
  bg: string;
  stroke: string;
  vw: number;
  vh: number;
  fontSize?: number;
}> = ({ x, y, text, bg, stroke, vw, vh, fontSize = 24 }) => {
  if (!text) return null;
  // Estimate Chinese/ASCII width cleanly in viewBox units
  let units = 0;
  for (const ch of text) {
    units += ch.charCodeAt(0) > 127 ? 1.02 : 0.62;
  }
  const padX = fontSize * 0.55;
  const w = Math.max(fontSize * 2.4, units * fontSize + padX * 2);
  const h = fontSize * 1.52;
  const clampedX = Math.max(w / 2 + 12, Math.min(vw - w / 2 - 12, x));
  const clampedY = Math.max(h / 2 + 12, Math.min(vh - h / 2 - 12, y));

  return (
    <g transform={`translate(${clampedX}, ${clampedY})`}>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={h * 0.42}
        fill={bg}
        stroke={stroke}
        strokeWidth={2.4}
      />
      <text
        x={0}
        y={fontSize * 0.08}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="#FFFFFF"
        fontSize={fontSize}
        fontWeight="800"
        fontFamily="ui-sans-serif, system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif"
      >
        {text}
      </text>
    </g>
  );
};

/**
 * Interactive color-coded biomechanical posing overlay SVG:
 * - Green: Spine / Core curve (S / Z / く / >)
 * - Cyan: Shoulder & Hip counter-tilt lines
 * - Amber/Orange: Torso twist & directional motion arrows
 * - Red: Leg fold / stance polylines
 * - Purple: Negative-space weapon / shield / backpack coverage zones
 */
export const PoseOverlaySvg: React.FC<PoseOverlaySvgProps> = ({
  overlays,
  aspectRatio,
  activeOverlayId,
  activeColorKey,
}) => {
  const uid = useId().replace(/:/g, "");
  const safeRatio = aspectRatio && aspectRatio > 0.35 && aspectRatio < 2.8 ? aspectRatio : 0.85;
  const vw = 1000;
  const vh = Math.round(1000 / safeRatio);
  const scaleFont = Math.max(20, Math.min(26, Math.round(Math.min(vw, vh) * 0.025)));
  const pt = (p: [number, number]): [number, number] => [p[0] * vw, p[1] * vh];

  const hasHighlight = Boolean(activeOverlayId || activeColorKey);
  const groupOpacity = (ids: string[], colorKey: string) => {
    if (!hasHighlight) return 1;
    if (activeOverlayId && ids.includes(activeOverlayId)) return 1;
    if (!activeOverlayId && activeColorKey === colorKey) return 1;
    if (activeOverlayId && activeColorKey === colorKey && !ids.some(Boolean)) return 0.95;
    return 0.28;
  };

  const spinePts = (overlays.spine?.points || []).map(pt);
  const spinePath = buildSmoothPath(spinePts);
  const spineMid = spinePts[Math.floor(spinePts.length / 2)] || [vw * 0.5, vh * 0.45];

  const arrowColors: Record<string, { stroke: string; bg: string }> = {
    twist: { stroke: "#F59E0B", bg: "rgba(180, 83, 9, 0.92)" },
    tilt: { stroke: "#06B6D4", bg: "rgba(14, 116, 144, 0.92)" },
    limb: { stroke: "#3B82F6", bg: "rgba(29, 78, 216, 0.92)" },
    weapon: { stroke: "#A855F7", bg: "rgba(126, 34, 206, 0.92)" },
    motion: { stroke: "#EC4899", bg: "rgba(190, 24, 93, 0.92)" },
  };

  return (
    <svg
      viewBox={`0 0 ${vw} ${vh}`}
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      aria-label="AI 摆拍骨骼与空间引导标注"
    >
      <defs>
        {Object.entries(arrowColors).map(([kind, cfg]) => (
          <marker
            key={kind}
            id={`pose-arr-${uid}-${kind}`}
            viewBox="0 0 12 12"
            refX="9"
            refY="6"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 10.5 6 L 1 10.5 L 3.4 6 Z" fill={cfg.stroke} />
          </marker>
        ))}
        <filter id={`pose-glow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#020617" floodOpacity="0.65" />
        </filter>
      </defs>

      {/* 0. Macro Silhouette Frame (△ / ◇ / X) */}
      {overlays.silhouette && overlays.silhouette.points.length >= 3 && (
        <g
          opacity={hasHighlight ? 0.35 : 0.78}
          style={{ transition: "opacity 160ms ease" }}
        >
          {overlays.silhouette.shape === "x" && overlays.silhouette.points.length >= 4 ? (
            <>
              <line
                x1={pt(overlays.silhouette.points[0])[0]}
                y1={pt(overlays.silhouette.points[0])[1]}
                x2={pt(overlays.silhouette.points[2])[0]}
                y2={pt(overlays.silhouette.points[2])[1]}
                stroke="#EC4899"
                strokeWidth={10}
                strokeDasharray="18 12"
                strokeLinecap="round"
                opacity={0.55}
              />
              <line
                x1={pt(overlays.silhouette.points[1])[0]}
                y1={pt(overlays.silhouette.points[1])[1]}
                x2={pt(overlays.silhouette.points[3])[0]}
                y2={pt(overlays.silhouette.points[3])[1]}
                stroke="#EC4899"
                strokeWidth={10}
                strokeDasharray="18 12"
                strokeLinecap="round"
                opacity={0.55}
              />
            </>
          ) : (
            <polygon
              points={overlays.silhouette.points.map((p) => pt(p).join(",")).join(" ")}
              fill="rgba(34, 197, 94, 0.06)"
              stroke={overlays.silhouette.shape === "diamond" ? "#F43F5E" : "#22C55E"}
              strokeWidth={8}
              strokeDasharray="18 12"
              strokeLinejoin="round"
              opacity={0.62}
            />
          )}
          {overlays.silhouette.label && (
            <PillTag
              x={pt(overlays.silhouette.points[0])[0]}
              y={Math.max(34, pt(overlays.silhouette.points[0])[1] - 24)}
              text={overlays.silhouette.label}
              bg="rgba(15, 23, 42, 0.86)"
              stroke={overlays.silhouette.shape === "diamond" ? "#FB7185" : "#4ADE80"}
              vw={vw}
              vh={vh}
              fontSize={scaleFont - 2}
            />
          )}
        </g>
      )}

      {/* 1. Purple Negative-Space Coverage Zones */}
      {overlays.spaceZones.map((zone) => {
        const zx = zone.x * vw;
        const zy = zone.y * vh;
        const zw = zone.w * vw;
        const zh = zone.h * vh;
        const cx = zx + zw / 2;
        const cy = zy + zh / 2;
        const op = groupOpacity([zone.id, "space"], "space");
        return (
          <g key={zone.id} opacity={op} style={{ transition: "opacity 160ms ease" }}>
            <g transform={zone.angleDeg ? `rotate(${zone.angleDeg} ${cx} ${cy})` : undefined}>
              <rect
                x={zx}
                y={zy}
                width={zw}
                height={zh}
                rx={18}
                fill="rgba(168, 85, 247, 0.14)"
                stroke="#C084FC"
                strokeWidth={5}
                strokeDasharray="14 9"
                filter={`url(#pose-glow-${uid})`}
              />
            </g>
            <PillTag
              x={cx}
              y={cy}
              text={zone.label}
              bg="rgba(88, 28, 135, 0.9)"
              stroke="#D8B4FE"
              vw={vw}
              vh={vh}
              fontSize={scaleFont - 2}
            />
          </g>
        );
      })}

      {/* 2. Cyan Shoulder & Hip Counter-Tilt Lines */}
      {overlays.shoulderLine && (
        <g
          opacity={groupOpacity(["shoulder", "shoulderLine", "tilt"], "tilt")}
          style={{ transition: "opacity 160ms ease" }}
          filter={`url(#pose-glow-${uid})`}
        >
          {(() => {
            const a = pt(overlays.shoulderLine.a);
            const b = pt(overlays.shoulderLine.b);
            return (
              <>
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#083344" strokeWidth={11} strokeLinecap="round" opacity={0.7} />
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#22D3EE" strokeWidth={6} strokeLinecap="round" />
                <circle cx={a[0]} cy={a[1]} r={8} fill="#22D3EE" stroke="#083344" strokeWidth={3} />
                <circle cx={b[0]} cy={b[1]} r={8} fill="#22D3EE" stroke="#083344" strokeWidth={3} />
                {overlays.shoulderLine.label && (
                  <PillTag
                    x={(a[0] + b[0]) / 2}
                    y={Math.min(a[1], b[1]) - 28}
                    text={overlays.shoulderLine.label}
                    bg="rgba(14, 116, 144, 0.9)"
                    stroke="#67E8F9"
                    vw={vw}
                    vh={vh}
                    fontSize={scaleFont - 3}
                  />
                )}
              </>
            );
          })()}
        </g>
      )}

      {overlays.hipLine && (
        <g
          opacity={groupOpacity(["hip", "hipLine", "tilt"], "tilt")}
          style={{ transition: "opacity 160ms ease" }}
          filter={`url(#pose-glow-${uid})`}
        >
          {(() => {
            const a = pt(overlays.hipLine.a);
            const b = pt(overlays.hipLine.b);
            return (
              <>
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#083344" strokeWidth={11} strokeLinecap="round" opacity={0.7} />
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#22D3EE" strokeWidth={6} strokeLinecap="round" />
                <circle cx={a[0]} cy={a[1]} r={7.5} fill="#22D3EE" stroke="#083344" strokeWidth={3} />
                <circle cx={b[0]} cy={b[1]} r={7.5} fill="#22D3EE" stroke="#083344" strokeWidth={3} />
                {overlays.hipLine.label && (
                  <PillTag
                    x={(a[0] + b[0]) / 2}
                    y={Math.max(a[1], b[1]) + 28}
                    text={overlays.hipLine.label}
                    bg="rgba(14, 116, 144, 0.9)"
                    stroke="#67E8F9"
                    vw={vw}
                    vh={vh}
                    fontSize={scaleFont - 3}
                  />
                )}
              </>
            );
          })()}
        </g>
      )}

      {/* 3. Green Spine / Core Curve */}
      {spinePath && (
        <g
          opacity={groupOpacity(["spine"], "spine")}
          style={{ transition: "opacity 160ms ease" }}
          filter={`url(#pose-glow-${uid})`}
        >
          <path d={spinePath} fill="none" stroke="#052E16" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={0.72} />
          <path d={spinePath} fill="none" stroke="#4ADE80" strokeWidth={7.5} strokeLinecap="round" strokeLinejoin="round" />
          {spinePts.map((sp, i) => (
            <circle key={i} cx={sp[0]} cy={sp[1]} r={7} fill="#4ADE80" stroke="#052E16" strokeWidth={3} />
          ))}
          {overlays.spine?.shapeLabel && (
            <PillTag
              x={spineMid[0] + 68}
              y={spineMid[1]}
              text={overlays.spine.shapeLabel}
              bg="rgba(21, 128, 61, 0.92)"
              stroke="#86EFAC"
              vw={vw}
              vh={vh}
              fontSize={scaleFont - 2}
            />
          )}
        </g>
      )}

      {/* 4. Red Leg Fold Polylines (Z / 逆S / 蹬地) */}
      {overlays.legLines.map((leg) => {
        const lpts = leg.points.map(pt);
        const poly = lpts.map((p) => p.join(",")).join(" ");
        const labelPt = lpts[Math.floor(lpts.length / 2)] || lpts[0];
        const op = groupOpacity([leg.id, "limb"], "limb");
        return (
          <g
            key={leg.id}
            opacity={op}
            style={{ transition: "opacity 160ms ease" }}
            filter={`url(#pose-glow-${uid})`}
          >
            <polyline points={poly} fill="none" stroke="#450A0A" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />
            <polyline points={poly} fill="none" stroke="#F87171" strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" />
            {lpts.map((lp, idx) => (
              <circle key={idx} cx={lp[0]} cy={lp[1]} r={6.5} fill="#FCA5A5" stroke="#7F1D1D" strokeWidth={2.5} />
            ))}
            {leg.label && (
              <PillTag
                x={labelPt[0]}
                y={labelPt[1] + 34}
                text={leg.label}
                bg="rgba(185, 28, 28, 0.92)"
                stroke="#FCA5A5"
                vw={vw}
                vh={vh}
                fontSize={scaleFont - 3}
              />
            )}
          </g>
        );
      })}

      {/* 5. Directional Arrows (Amber Twist / Blue Limb / Pink Motion) */}
      {overlays.arrows.map((ar) => {
        const from = pt(ar.from);
        const to = pt(ar.to);
        const { d, mid } = buildArrowPath(from, to, Boolean(ar.curved));
        const style = arrowColors[ar.kind] || arrowColors.twist;
        const colorKey =
          ar.kind === "weapon"
            ? "space"
            : ar.kind === "limb"
            ? "limb"
            : ar.kind === "tilt"
            ? "tilt"
            : "twist";
        const op = groupOpacity([ar.id, ar.kind], colorKey);
        return (
          <g
            key={ar.id}
            opacity={op}
            style={{ transition: "opacity 160ms ease" }}
            filter={`url(#pose-glow-${uid})`}
          >
            <path d={d} fill="none" stroke="#0F172A" strokeWidth={11} strokeLinecap="round" opacity={0.62} />
            <path
              d={d}
              fill="none"
              stroke={style.stroke}
              strokeWidth={6}
              strokeLinecap="round"
              markerEnd={`url(#pose-arr-${uid}-${ar.kind})`}
            />
            {ar.label && (
              <PillTag
                x={mid[0]}
                y={mid[1] - 26}
                text={ar.label}
                bg={style.bg}
                stroke={style.stroke}
                vw={vw}
                vh={vh}
                fontSize={scaleFont - 3}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
};

/**
 * Preview thumbnail for each of our 8 Pose Presets:
 * - Renders the 100% original zero-IP GK-00 studio test figure WebP preview when available;
 * - Gracefully falls back to the abstract 6-layer biomechanical SVG skeleton on load error.
 */
export const PosePresetThumb: React.FC<{
  poseId: PosePresetId;
  thumbImage?: string;
  className?: string;
}> = ({ poseId, thumbImage, className = "h-[58px] w-[44px]" }) => {
  const preset = getPosePresetById(poseId);
  const resolvedThumb = thumbImage ?? preset?.thumbImage;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedThumb]);

  if (resolvedThumb && !imgFailed) {
    return (
      <div
        className={`gk-optical-thumb relative shrink-0 overflow-hidden rounded-[10px] bg-slate-100 dark:bg-slate-800 ${className}`}
      >
        <img
          src={resolvedThumb}
          alt={`${preset?.name || poseId} 摆拍动作预览`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="gk-optical-thumb-img h-full w-full object-cover"
        />
      </div>
    );
  }

  const renderArt = () => {
    switch (poseId) {
      case "heroic_s_stand":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#111827" />
            {/* Cyan counter-tilted shoulder & hip */}
            <line x1="18" y1="26" x2="42" y2="23" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="21" y1="45" x2="39" y2="48" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" />
            {/* Subtle S-curve green spine */}
            <path d="M 30 15 Q 34 29 29 46" fill="none" stroke="#4ADE80" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="30" cy="14" r="3.6" fill="#E2E8F0" />
            {/* Flared elbows leaving clear armpit space */}
            <polyline points="18,26 11,36 14,47" fill="none" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="42,23 48,34 44,44" fill="none" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            {/* Grounded wide-stance inward legs */}
            <polyline points="23,46 18,60 20,73" fill="none" stroke="#F87171" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="37,47 42,60 40,73" fill="none" stroke="#F87171" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="12" y1="74" x2="48" y2="74" stroke="#475569" strokeWidth="1.2" strokeDasharray="2 2" />
          </svg>
        );
      case "guard_weapon_face":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#111827" />
            {/* Purple weapon-face coverage zone */}
            <rect x="37" y="10" width="18" height="32" rx="3" fill="#A855F7" fillOpacity="0.18" stroke="#C084FC" strokeWidth="1.2" strokeDasharray="3 2" transform="rotate(14 46 26)" />
            <polygon points="40,42 52,13 55,15 44,44" fill="#E2E8F0" opacity="0.92" />
            {/* Shield face left */}
            <polygon points="8,27 17,24 19,43 10,46" fill="#38BDF8" fillOpacity="0.35" stroke="#38BDF8" strokeWidth="1.2" />
            {/* Spine く curve */}
            <path d="M 28 16 Q 34 31 27 46" fill="none" stroke="#4ADE80" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="28" cy="15" r="3.5" fill="#E2E8F0" />
            <line x1="19" y1="27" x2="38" y2="23" stroke="#22D3EE" strokeWidth="2" />
            {/* Grounded asymmetric legs */}
            <polyline points="24,47 16,60 19,73" fill="none" stroke="#F87171" strokeWidth="2.5" strokeLinecap="round" />
            <polyline points="33,47 41,59 45,73" fill="none" stroke="#F87171" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        );
      case "diamond_charge":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#111827" />
            {/* Macro Diamond ◇ silhouette */}
            <polygon points="34,7 56,36 30,74 5,44" fill="rgba(244,63,94,0.1)" stroke="#FB7185" strokeWidth="1.5" strokeDasharray="3 2" />
            {/* Giant greatsword filling upper-right */}
            <polygon points="28,44 54,11 57,15 32,48" fill="#E2E8F0" />
            <path d="M 27 24 Q 23 36 29 50" fill="none" stroke="#4ADE80" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="27" cy="22" r="3.4" fill="#E2E8F0" />
            {/* Deep wide crouched legs braced inward */}
            <polyline points="26,50 14,58 10,72" fill="none" stroke="#F87171" strokeWidth="2.6" strokeLinecap="round" />
            <polyline points="32,50 43,58 47,72" fill="none" stroke="#F87171" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M 18 35 Q 28 30 35 38" fill="none" stroke="#F59E0B" strokeWidth="2" />
          </svg>
        );
      case "upward_sweep":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#111827" />
            {/* Upward pink sweeping slash arc */}
            <path d="M 10 62 Q 36 52 50 18" fill="none" stroke="#EC4899" strokeWidth="3.5" strokeLinecap="round" opacity="0.72" />
            {/* Raised upper arm covering top */}
            <rect x="26" y="7" width="18" height="14" rx="3" fill="#A855F7" fillOpacity="0.2" stroke="#C084FC" strokeWidth="1.1" strokeDasharray="2.5 2" />
            <polyline points="30,27 37,15 44,12" fill="none" stroke="#94A3B8" strokeWidth="2.3" strokeLinecap="round" />
            {/* Strong S spine */}
            <path d="M 27 19 Q 35 32 25 49" fill="none" stroke="#4ADE80" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="27" cy="18" r="3.4" fill="#E2E8F0" />
            {/* Blade sweeping low-left */}
            <line x1="21" y1="36" x2="7" y2="55" stroke="#E2E8F0" strokeWidth="2.8" strokeLinecap="round" />
            <polyline points="25,49 16,60 18,73" fill="none" stroke="#F87171" strokeWidth="2.5" strokeLinecap="round" />
            <polyline points="31,49 44,58 48,73" fill="none" stroke="#F87171" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        );
      case "low_crouch_dash":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#111827" />
            {/* Low diagonal weapon coverage */}
            <rect x="4" y="42" width="22" height="12" rx="3" fill="#A855F7" fillOpacity="0.2" stroke="#C084FC" strokeWidth="1.1" strokeDasharray="2.5 2" transform="rotate(-24 15 48)" />
            <line x1="28" y1="39" x2="6" y2="54" stroke="#F43F5E" strokeWidth="2.4" strokeLinecap="round" />
            {/* Torso > curve */}
            <path d="M 33 24 Q 40 37 32 50" fill="none" stroke="#4ADE80" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="32" cy="22" r="3.5" fill="#E2E8F0" />
            {/* High flared rear guard arm */}
            <polyline points="39,28 49,21 44,14" fill="none" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
            {/* Deep crouched foreground & rear knee-out legs */}
            <polyline points="31,50 22,56 20,72" fill="none" stroke="#F87171" strokeWidth="2.6" strokeLinecap="round" />
            <polyline points="35,50 48,58 42,72" fill="none" stroke="#F87171" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        );
      case "wide_perspective_slash":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#111827" />
            {/* Perspective trapezoid */}
            <polygon points="4,8 42,14 55,64 16,74" fill="rgba(99,102,241,0.12)" stroke="#818CF8" strokeWidth="1.4" strokeDasharray="3 2" />
            {/* Huge foreshortened sword lunging top-left */}
            <polygon points="5,10 38,34 35,38 3,15" fill="#F8FAFC" />
            {/* Inverted S spine */}
            <path d="M 37 21 Q 32 34 39 48" fill="none" stroke="#4ADE80" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="38" cy="19" r="3.4" fill="#E2E8F0" />
            {/* Aerial extended rear leg + Z front leg */}
            <polyline points="35,48 25,60 15,73" fill="none" stroke="#F87171" strokeWidth="2.4" strokeLinecap="round" />
            <polyline points="40,48 51,54 44,64 52,70" fill="none" stroke="#F87171" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      case "aerial_triangle_hover":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#111827" />
            {/* Macro Triangle △ silhouette */}
            <polygon points="18,9 54,68 7,72" fill="rgba(34,197,94,0.09)" stroke="#4ADE80" strokeWidth="1.5" strokeDasharray="3 2" />
            {/* Left backpack wings covering top-left space */}
            <polygon points="24,33 10,12 18,36 6,44 23,41" fill="#F43F5E" fillOpacity="0.65" />
            {/* Right weapon covering lower-right */}
            <line x1="36" y1="36" x2="54" y2="62" stroke="#E2E8F0" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M 32 23 Q 27 36 33 49" fill="none" stroke="#4ADE80" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="33" cy="21" r="3.4" fill="#E2E8F0" />
            {/* One extended leg + one tucked Z leg */}
            <polyline points="30,49 21,60 12,72" fill="none" stroke="#F87171" strokeWidth="2.5" strokeLinecap="round" />
            <polyline points="35,49 44,54 37,62" fill="none" stroke="#F87171" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        );
      case "full_burst_x":
      default:
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#111827" />
            {/* Macro X silhouette */}
            <line x1="8" y1="12" x2="52" y2="70" stroke="#EC4899" strokeWidth="1.6" strokeDasharray="3 2" opacity="0.7" />
            <line x1="52" y1="12" x2="8" y2="70" stroke="#EC4899" strokeWidth="1.6" strokeDasharray="3 2" opacity="0.7" />
            {/* Four-corner spread arms/weapons/wings */}
            <polyline points="24,30 12,20 6,14" fill="none" stroke="#C084FC" strokeWidth="2.6" strokeLinecap="round" />
            <polyline points="36,28 48,18 54,12" fill="none" stroke="#C084FC" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M 30 18 Q 34 32 28 48" fill="none" stroke="#4ADE80" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="30" cy="17" r="3.5" fill="#E2E8F0" />
            <polyline points="26,48 16,60 10,72" fill="none" stroke="#F87171" strokeWidth="2.5" strokeLinecap="round" />
            <polyline points="33,48 44,58 50,71" fill="none" stroke="#F87171" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        );
    }
  };

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-lg border border-slate-300/80 dark:border-slate-700 bg-slate-900 ${className}`}
    >
      {renderArt()}
    </div>
  );
};
