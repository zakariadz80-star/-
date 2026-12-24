import { useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Palette,
  Play,
  RefreshCw,
  Share2,
  Wifi,
  WifiOff,
  LogOut,
  Map as MapIcon,
} from 'lucide-react';
import {
  CHARACTER_ACCESSORIES,
  CHARACTER_OUTFITS,
  getColorPreset,
  type ConnectionState,
  type RoomSnapshot,
} from '../game/types.ts';
import { getChallengeModeConfig, getDifficultyConfig, getStageDef } from '../game/stages.ts';

interface LobbyPanelProps {
  room: RoomSnapshot;
  selfPlayerId: string | null;
  connectionState: ConnectionState;
  isHost: boolean;
  errorMessage?: string | null;
  onCopyCode: () => void;
  onRefreshLanIp?: () => void;
  onShareInvite: () => Promise<boolean>;
  onOpenCustomizer: () => void;
  onOpenStages: () => void;
  onStartRace: () => void;
  onLeave: () => void;
}

export function LobbyPanel({
  room,
  selfPlayerId,
  connectionState,
  isHost,
  errorMessage,
  onCopyCode,
  onRefreshLanIp,
  onShareInvite,
  onOpenCustomizer,
  onOpenStages,
  onStartRace,
  onLeave,
}: LobbyPanelProps) {
  const [copied, setCopied] = useState(false);
  const [copiedIp, setCopiedIp] = useState(false);
  const [shared, setShared] = useState(false);

  const lanAddress = room.isLan
    ? `${room.lanHostIp || '192.168.43.1'}:${room.lanPort || 8787}`
    : null;

  const handleCopy = () => {
    onCopyCode();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleCopyIp = () => {
    if (!lanAddress) return;
    navigator.clipboard?.writeText(lanAddress).catch(() => {});
    setCopiedIp(true);
    window.setTimeout(() => setCopiedIp(false), 1800);
  };

  const handleShare = async () => {
    const ok = await onShareInvite();
    if (ok) {
      setShared(true);
      window.setTimeout(() => setShared(false), 1800);
    }
  };

  const connLabel =
    connectionState === 'connected'
      ? 'متصل'
      : connectionState === 'reconnecting'
      ? 'يعيد الاتصال...'
      : connectionState === 'connecting'
      ? 'جارٍ الاتصال...'
      : 'غير متصل';

  const connectedCount = room.players.filter((p) => p.connected).length;
  const stageDef = getStageDef(room.stageId);
  const diffDef = getDifficultyConfig(room.difficulty);
  const modeDef = getChallengeModeConfig(room.mode);
  const requiredCount = stageDef.teamMode
    ? Math.max(stageDef.minPlayers ?? 4, room.targetPlayerCount ?? 4)
    : 1;
  const teamIncomplete = Boolean(stageDef.teamMode && connectedCount < requiredCount);

  return (
    <div className="modal-backdrop absolute inset-0 z-20 flex items-center justify-center bg-[#060d20]/62 p-2 sm:p-3">
      <div className="panel-arena modal-card menu-scroll w-full max-w-2xl rounded-3xl p-3 sm:p-5 text-right">
        {/* Header: Room Name, Code, Connection Status */}
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3 pb-3 border-b border-slate-700/80">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold mb-1">
              {connectionState === 'connected' ? (
                <Wifi className="w-3.5 h-3.5 text-[#10b981]" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-[#f59e0b]" />
              )}
              <span className={connectionState === 'connected' ? 'text-[#10b981]' : 'text-[#f59e0b]'}>
                {connLabel}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-slate-300 tabular-nums">
                {connectedCount}/{room.maxPlayers} لاعبين
              </span>
            </div>
            <h2 className="font-display text-2xl font-extrabold text-white">{room.name}</h2>
            <div className="flex items-center gap-2 text-xs font-bold mt-1 flex-wrap">
              {room.isLan && (
                <span className="px-2 py-0.5 rounded-lg bg-[#059669] text-white inline-flex items-center gap-1">
                  <Wifi className="w-3 h-3" />
                  <span>Hotspot / LAN</span>
                </span>
              )}
              <span
                className="px-2 py-0.5 rounded-lg text-white"
                style={{ backgroundColor: stageDef.accentColor }}
              >
                {stageDef.order}. {stageDef.nameAr}
              </span>
              <span
                className="px-2 py-0.5 rounded-lg text-white"
                style={{ backgroundColor: diffDef.color }}
              >
                {diffDef.nameAr}
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-[#1e2d5c] text-slate-200 border border-slate-600">
                {stageDef.partyMode ? 'نمط جماعي' : modeDef.nameAr}
              </span>
            </div>
            {stageDef.partyMode && (
              <div className="mt-1.5 text-[11px] font-bold text-amber-200">
                {stageDef.shortDescAr}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div
              dir="ltr"
              className="px-3.5 py-2 rounded-xl bg-[#0b1633] border-2 border-[#e6a817] font-display font-extrabold text-xl tracking-[0.2em] text-[#f59e0b]"
            >
              {room.code}
            </div>
          </div>
        </div>

        {/* LAN Hotspot Endpoint Banner */}
        {room.isLan && lanAddress && (
          <div className="mb-3 rounded-2xl bg-emerald-950/60 border border-emerald-500/45 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold text-emerald-300">
                عنوان IP للاتصال عبر Hotspot (بدون إنترنت)
              </div>
              <div dir="ltr" className="font-display font-extrabold text-lg text-white tabular-nums">
                {lanAddress}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {onRefreshLanIp && (
                <button
                  type="button"
                  onClick={onRefreshLanIp}
                  aria-label="تحديث عنوان IP"
                  className="btn-arena flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-900/80 text-emerald-100 text-xs font-bold border border-emerald-500/45"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>تحديث IP</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyIp}
                className="btn-arena flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#059669] text-white text-xs font-bold border border-[#022c22]"
              >
                {copiedIp ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedIp ? 'تم نسخ IP' : 'نسخ IP'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Invite & Share Row */}
        <div className="grid grid-cols-2 gap-2.5 mb-5">
          <button
            type="button"
            onClick={handleCopy}
            className="btn-arena flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1e2d5c] text-white font-bold text-sm border border-blue-400/35 whitespace-nowrap"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[#10b981]" />
            ) : (
              <Copy className="w-4 h-4 text-[#f59e0b]" />
            )}
            <span>{copied ? 'تم النسخ' : 'نسخ الرمز'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="btn-arena flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#4c1d95] text-white font-bold text-sm border border-violet-400/35 whitespace-nowrap"
          >
            {shared ? (
              <Check className="w-4 h-4 text-[#10b981]" />
            ) : (
              <Share2 className="w-4 h-4 text-[#f97316]" />
            )}
            <span>{shared ? 'تمت المشاركة' : 'مشاركة الدعوة'}</span>
          </button>
        </div>

        {/* Team waiting banner or server error */}
        {teamIncomplete && (
          <div className="mb-3 px-3.5 py-2 rounded-2xl bg-amber-600/25 border border-amber-400/50 text-amber-200 text-xs font-extrabold text-center">
            {stageDef.teamMode === 'mirror'
              ? `بانتظار اكتمال الفريقين لبدء تحدي المرآة: ${connectedCount}/${requiredCount} لاعبين — شارك الرمز مع أصدقائك!`
              : `بانتظار اكتمال فريق السلسلة الحديدية: ${connectedCount}/${requiredCount} لاعبين — شارك الرمز مع أصدقائك!`}
          </div>
        )}
        {errorMessage && (
          <div className="mb-3 px-3.5 py-2 rounded-2xl bg-rose-600/25 border border-rose-400/50 text-rose-200 text-xs font-bold text-center">
            {errorMessage}
          </div>
        )}

        {/* Connected Player Slots (real players only — zero bots!) */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-300 mb-2">
            <span>اللاعبون في الغرفة</span>
            <span className="tabular-nums">
              {connectedCount}/{room.maxPlayers} متصلين الآن
            </span>
          </div>

          <div className="menu-scroll grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-52">
            {room.players.map((p) => {
              const color = getColorPreset(p.appearance.colorId);
              const outfitName =
                CHARACTER_OUTFITS.find((o) => o.id === p.appearance.outfit)?.nameAr ?? 'كلاسيكي';
              const accName =
                CHARACTER_ACCESSORIES.find((a) => a.id === p.appearance.accessory)?.nameAr ?? '';
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border ${
                    p.connected
                      ? 'bg-[#0e1a3a] border-slate-700'
                      : 'bg-[#1a162b] border-amber-500/40 opacity-80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="shrink-0 w-9 h-9 rounded-xl border-2 flex items-center justify-center"
                      style={{
                        backgroundColor: color.primaryColor,
                        borderColor: color.secondaryColor,
                      }}
                    >
                      {p.isHost && <Crown className="w-4 h-4 text-[#fde047]" />}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white truncate">
                        {p.name}
                        {p.id === selfPlayerId && (
                          <span className="text-[#f59e0b] text-xs mr-1">(أنت)</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {p.connected
                          ? `${outfitName}${accName && accName !== 'بدون' ? ` · ${accName}` : ''}`
                          : 'يعيد الاتصال...'}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-0.5 shrink-0">
                    {stageDef.teamMode === 'mirror' && p.teamId && (
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-lg text-white ${
                          p.teamId === 'teamA' ? 'bg-[#0284c7]' : 'bg-[#d92652]'
                        }`}
                      >
                        {p.teamId === 'teamA' ? 'الفريق الأزرق' : 'الفريق المرجاني'}
                      </span>
                    )}
                    {stageDef.teamMode === 'chain' && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-[#b45309] text-white tabular-nums">
                        حلقة #{(p.chainOrder ?? 0) + 1}
                      </span>
                    )}
                    {p.isHost && (
                      <span className="text-[10px] font-bold text-[#f59e0b]">المضيف</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-700/80">
          <button
            type="button"
            onClick={onLeave}
            className="btn-arena flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-sm border border-slate-600 whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>مغادرة</span>
          </button>

          <button
            type="button"
            onClick={onOpenCustomizer}
            className="btn-arena flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1e2d5c] text-white font-bold text-sm border border-blue-400/35 whitespace-nowrap"
          >
            <Palette className="w-4 h-4 text-[#f59e0b]" />
            <span>الشخصية</span>
          </button>

          {isHost && (
            <button
              type="button"
              onClick={onOpenStages}
              className="btn-arena flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#4c1d95] text-white font-bold text-sm border border-violet-400/35 whitespace-nowrap"
            >
              <MapIcon className="w-4 h-4 text-[#f59e0b]" />
              <span>تغيير المرحلة</span>
            </button>
          )}

          {isHost ? (
            <button
              type="button"
              disabled={teamIncomplete}
              onClick={onStartRace}
              className={`btn-arena flex items-center justify-center gap-2 flex-1 py-2.5 px-5 rounded-xl font-display font-extrabold text-base border-2 whitespace-nowrap ${
                teamIncomplete
                  ? 'bg-slate-700 text-slate-300 border-slate-600 cursor-not-allowed opacity-80'
                  : 'bg-[#059669] text-white border-[#022c22] shadow-[0_4px_0_#022c22]'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {teamIncomplete
                  ? `بانتظار اللاعبين (${connectedCount}/${requiredCount})`
                  : 'ابدأ المباراة'}
              </span>
            </button>
          ) : (
            <div className="flex-1 text-center text-sm font-bold text-slate-300">
              بانتظار بدء صاحب الغرفة...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
