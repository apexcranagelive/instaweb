export const ANIMATION_DURATION_MS = 60_000;

export interface TimelineStage {
  index: number;
  startSec: number;
  endSec: number;
  label: string;
}

export const TIMELINE_STAGES: readonly TimelineStage[] = [
  { index: 0, startSec: 0, endSec: 15, label: 'UID Validation...' },
  { index: 1, startSec: 15, endSec: 30, label: 'Account Information Processing...' },
  { index: 2, startSec: 30, endSec: 45, label: 'Security Verification...' },
  { index: 3, startSec: 45, endSec: 55, label: 'Final Processing...' },
  { index: 4, startSec: 55, endSec: 60, label: 'Completing Request...' },
] as const;

export function getTimelineStage(
  elapsedMs: number,
  totalDurationMs: number = ANIMATION_DURATION_MS,
): TimelineStage {
  const safeDuration = totalDurationMs > 0 ? totalDurationMs : ANIMATION_DURATION_MS;
  const clamped = Math.max(0, Math.min(elapsedMs, safeDuration));
  // Normalize elapsed time to the canonical 60-second timeline scale
  const normalizedSec = (clamped / safeDuration) * 60;

  if (normalizedSec < 15) return TIMELINE_STAGES[0];
  if (normalizedSec < 30) return TIMELINE_STAGES[1];
  if (normalizedSec < 45) return TIMELINE_STAGES[2];
  if (normalizedSec < 55) return TIMELINE_STAGES[3];
  return TIMELINE_STAGES[4];
}

export function getProgressPercent(
  elapsedMs: number,
  totalDurationMs: number = ANIMATION_DURATION_MS,
): number {
  const safeDuration = totalDurationMs > 0 ? totalDurationMs : ANIMATION_DURATION_MS;
  if (elapsedMs <= 0) return 0;
  if (elapsedMs >= safeDuration) return 100;
  return Math.min(99, Math.floor((elapsedMs / safeDuration) * 100));
}

export function formatHexByte(seed: number): string {
  return (((seed * 1664525 + 1013904223) >>> 16) & 0xff)
    .toString(16)
    .toUpperCase()
    .padStart(2, '0');
}

export function generateHexRow(seq: number): string {
  const addr = ((seq * 16) >>> 0).toString(16).toUpperCase().padStart(6, '0');
  const bytes: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    bytes.push(formatHexByte(seq * 17 + i * 31 + 7));
  }
  return `0x${addr}  ${bytes.slice(0, 4).join(' ')}  ${bytes.slice(4).join(' ')}`;
}

const CODE_SNIPPETS = [
  'const frameBuffer = allocateShaderMemory(4096, 0x00FF66);',
  'fn verify_checksum(packet: &[u8]) -> Result<u32, SysErr> { crc32(packet) }',
  'async function syncPipeline(nodeId: string) { return await dispatch(nodeId); }',
  'struct MatrixVector { x: f64, y: f64, z: f64, phase: u32 }',
  'if ((flags & MASK_VERIFIED) === 0x01) { commitSequence(ctx); }',
  'export const computeEntropy = (seed: number) => (seed ^ 0x9E3779B9) >>> 0;',
  'void scan_sector(uint32_t offset, size_t len) { mem_fence_acquire(); }',
  'let hash = sha256(encodeFrame(payload, nonce)); // 256-bit digest',
  'while (ringBuffer.readable() > 0) { stream.push(ringBuffer.pop()); }',
  'const signalMatrix = normalizeVector(0x4F8A, 0x1C99, 0x00E2);',
  'const vector = transformHoloGrid(theta, radius * 1.4142);',
  'SYS.LOG :: memory_page_aligned(0x7FF0A4) -> latency=0.14ms',
  'PACKET_BUS :: frame_lock(0xA94C) -> integrity_check=PASS',
  'KERNEL_SIM :: thread_pool(workers=8, queue=0) -> ACTIVE',
  'CRYPTO_CORE :: aes256_gcm_seal(iv=12B, tag=16B) -> OK',
  'RENDER_OPT :: laser_sweep_pass(ch=GREEN|RED, gain=1.65)',
];

export interface TerminalLogLine {
  id: number;
  prefix: string;
  content: string;
  tone: 'green' | 'red' | 'white';
}

export function generateTerminalLine(uid: string, seq: number, stageIndex: number): TerminalLogLine {
  const hexTag = (((seq * 2654435761) >>> 0).toString(16).toUpperCase()).padStart(8, '0');
  const stageTag = ['VAL', 'INF', 'SEC', 'FIN', 'CMP'][stageIndex] ?? 'SYS';
  const snippet = CODE_SNIPPETS[seq % CODE_SNIPPETS.length];
  const uidTail = uid.slice(-4) || '0000';
  const tone: 'green' | 'red' | 'white' =
    seq % 6 === 0 ? 'red' : seq % 5 === 0 ? 'white' : 'green';

  return {
    id: seq,
    prefix: `[${stageTag}:${hexTag}]`,
    content: `${snippet} // #${uidTail}`,
    tone,
  };
}
