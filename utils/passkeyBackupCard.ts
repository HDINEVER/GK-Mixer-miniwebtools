/**
 * 一键生成并下载「GK-Mixer 专属通行证备份卡 (PNG)」
 * 防止用户清除浏览器缓存或更换设备后丢失已充值的灵感点通行证。
 */
export function downloadPasskeyBackupCard(opts: {
  passkey: string;
  credits: number;
  unlimited?: boolean;
}): boolean {
  if (typeof document === "undefined") return false;
  const W = 1080;
  const H = 620;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  // Background paper
  ctx.fillStyle = "#F6F4EF";
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid
  ctx.fillStyle = "rgba(28, 25, 23, 0.06)";
  for (let x = 28; x < W - 28; x += 24) {
    for (let y = 28; y < H - 28; y += 24) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Outer dark frame
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(36, 36, W - 72, H - 72);
  ctx.strokeStyle = "#1C1917";
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Header strip
  ctx.fillStyle = "#1C1917";
  ctx.fillRect(36, 36, W - 72, 92);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = '900 30px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = "middle";
  ctx.fillText("GK-MIXER", 72, 82);

  ctx.fillStyle = "#FF8B7A";
  ctx.font = '800 20px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.fillText("AI 涂装灵感点 · 专属通行证备份卡", 262, 82);

  // Balance Pill on top right
  const balanceText = opts.unlimited ? "∞ 管理员无限测试" : `当前余额：${opts.credits} 点`;
  ctx.fillStyle = "#FF5D47";
  ctx.fillRect(W - 320, 58, 254, 48);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '800 20px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(balanceText, W - 193, 82);
  ctx.textAlign = "left";

  // Passkey Label
  ctx.fillStyle = "#57534E";
  ctx.font = '700 18px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.textBaseline = "top";
  ctx.fillText("您的专属通行证密钥（跨设备同步 & 清缓存找回唯一凭证）", 72, 158);

  // Giant Passkey Box
  ctx.fillStyle = "#FAF8F4";
  ctx.fillRect(72, 196, W - 144, 118);
  ctx.strokeStyle = "#1C1917";
  ctx.lineWidth = 3;
  ctx.strokeRect(72, 196, W - 144, 118);

  ctx.fillStyle = "#1C1917";
  ctx.font = '900 54px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(opts.passkey, W / 2, 256);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  // Recovery Steps
  ctx.fillStyle = "#1C1917";
  ctx.font = '800 19px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.fillText("换设备 / 清除缓存后如何找回点数：", 72, 344);

  ctx.fillStyle = "#44403C";
  ctx.font = '600 17px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.fillText("1. 打开网站 gk-colormixer.com.hdinever.top → 进入「AI 润色」", 72, 380);
  ctx.fillText("2. 点击「充值 / 通行证」→ 点击右上角「跨设备恢复通行证」", 72, 412);
  ctx.fillText("3. 粘贴上方 GKM-xxxx 通行证密钥点击「绑定」，余额立即云端同步", 72, 444);

  // Security Notice Bar
  ctx.fillStyle = "#FEF3C7";
  ctx.fillRect(72, 492, W - 144, 58);
  ctx.strokeStyle = "#D97706";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(72, 492, W - 144, 58);

  const nowStr = new Date().toLocaleString("zh-CN", { hour12: false });
  ctx.fillStyle = "#92400E";
  ctx.font = '700 16px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.textBaseline = "middle";
  ctx.fillText(
    `⚠ 请保存至相册或备忘录，切勿泄露给他人 · 备份时间：${nowStr}`,
    92,
    521
  );

  const link = document.createElement("a");
  const suffix = opts.passkey.slice(-4) || "PASS";
  link.download = `GK-Mixer-通行证备份卡-${suffix}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  return true;
}
