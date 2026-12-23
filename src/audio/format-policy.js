export const AUDIO_FORMATS = Object.freeze({
  flac: Object.freeze({ bytes: 7553482, timeoutMs: 9000, type: 'audio/flac' }),
  mp3: Object.freeze({ bytes: 3073670, timeoutMs: 18000, type: 'audio/mpeg' }),
});
export const LOOP_SECONDS = 96;
export const LOSSLESS_BUDGET_SECONDS = 5;

export function selectAudioFormat(connection, supportsFlac, flacFailed = false) {
  if (flacFailed) return { format: 'mp3', reason: 'flac-failed-in-session' };
  if (!supportsFlac) return { format: 'mp3', reason: 'flac-support-unconfirmed' };
  if (!connection) return { format: 'mp3', reason: 'network-info-unavailable' };
  const { saveData, effectiveType, downlink, rtt } = connection;
  if (saveData === true) return { format: 'mp3', reason: 'save-data' };
  if (['slow-2g', '2g', '3g'].includes(effectiveType)) {
    return { format: 'mp3', reason: 'slow-network' };
  }
  if (effectiveType !== '4g' || !Number.isFinite(downlink) || downlink <= 0 ||
      !Number.isFinite(rtt) || rtt < 0) return { format: 'mp3', reason: 'network-info-insufficient' };
  const estimatedSeconds = AUDIO_FORMATS.flac.bytes * 8 / (downlink * 1e6);
  if (estimatedSeconds > LOSSLESS_BUDGET_SECONDS || rtt > 300) {
    return { format: 'mp3', reason: 'lossless-budget', estimatedSeconds };
  }
  return { format: 'flac', reason: 'lossless-budget-met', estimatedSeconds };
}
