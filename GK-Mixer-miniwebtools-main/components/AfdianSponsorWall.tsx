import React, { useEffect, useState } from "react";
import { ArrowSquareOutIcon, HeartIcon, LightningIcon } from "@phosphor-icons/react";

export interface AfdianSponsorItem {
  userId: string;
  name: string;
  avatar: string;
  allSumAmount: number;
  planName: string;
  lastPayTime: number;
}

interface SponsorsPayload {
  ok: boolean;
  configured: boolean;
  totalCount: number;
  sponsors: AfdianSponsorItem[];
  homeUrl?: string;
}

let cachedSponsorsPromise: Promise<SponsorsPayload> | null = null;

function loadAfdianSponsorsOnce(): Promise<SponsorsPayload> {
  if (!cachedSponsorsPromise) {
    cachedSponsorsPromise = fetch("/api/afdian-sponsors")
      .then((r) => r.json())
      .catch(() => ({ ok: false, configured: false, totalCount: 0, sponsors: [] }));
  }
  return cachedSponsorsPromise;
}

interface AfdianSponsorWallProps {
  compact?: boolean;
  fallbackHomeUrl?: string;
}

export const AfdianSponsorWall: React.FC<AfdianSponsorWallProps> = ({
  compact = false,
  fallbackHomeUrl = "https://ifdian.net/a/hdinever",
}) => {
  const [data, setData] = useState<SponsorsPayload | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadAfdianSponsorsOnce().then((res) => {
      if (!cancelled) setData(res);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!data || !data.configured) return null;

  const sponsors = data.sponsors || [];
  const homeUrl = data.homeUrl || fallbackHomeUrl;

  if (sponsors.length === 0 && compact) {
    return null;
  }

  return (
    <div className="bp-subcard rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/60 p-2.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-800 dark:text-slate-100">
          <LightningIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
          <span>爱发电鸣谢墙</span>
          {data.totalCount > 0 && (
            <span className="bp-badge rounded bg-coral/15 px-1.5 py-0.5 font-mono text-[10px] font-black text-coral tabular-nums">
              {data.totalCount} 位模友
            </span>
          )}
        </div>
        {homeUrl && (
          <a
            href={homeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[10px] font-bold text-coral hover:underline"
          >
            <HeartIcon className="h-3 w-3" weight="fill" />
            <span>前往爱发电支持</span>
            <ArrowSquareOutIcon className="h-3 w-3" />
          </a>
        )}
      </div>

      {sponsors.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {sponsors.slice(0, compact ? 12 : 24).map((sp) => (
            <div
              key={`${sp.userId}-${sp.name}`}
              className="bp-pill inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/80 pl-1 pr-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-200"
              title={sp.planName ? `${sp.name} · ${sp.planName}` : sp.name}
            >
              {sp.avatar ? (
                <img
                  src={sp.avatar}
                  alt={sp.name}
                  className="h-4 w-4 rounded-full object-cover border border-black/10 shrink-0"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-coral/20 text-[9px] font-black text-coral shrink-0">
                  {sp.name.slice(0, 1)}
                </span>
              )}
              <span className="max-w-[84px] truncate">{sp.name}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[10px] text-slate-500 dark:text-slate-400">
          成为第一位在爱发电支持 GK-Mixer 的涂装模友，头像与昵称将自动展示在此鸣谢墙。
        </p>
      )}
    </div>
  );
};

export default AfdianSponsorWall;
