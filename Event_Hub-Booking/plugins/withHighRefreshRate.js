/**
 * Config plugin: yêu cầu Android chạy app ở tần số quét cao nhất màn hình hỗ trợ
 * (90/120/144Hz). Chỉ có tác dụng với bản build riêng (development/production build),
 * KHÔNG áp dụng cho Expo Go (Expo Go dùng MainActivity của chính nó).
 */
const { withMainActivity } = require('expo/config-plugins');

const MARKER = '// eventhub:high-refresh-rate';

const KOTLIN = `
    ${MARKER}
    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.R) {
      display?.let { d ->
        val current = d.mode
        val best = d.supportedModes
          .filter { it.physicalWidth == current.physicalWidth && it.physicalHeight == current.physicalHeight }
          .maxByOrNull { it.refreshRate }
        if (best != null) {
          val params = window.attributes
          params.preferredDisplayModeId = best.modeId
          window.attributes = params
        }
      }
    }`;

module.exports = function withHighRefreshRate(config) {
  return withMainActivity(config, (cfg) => {
    const src = cfg.modResults;
    if (src.language !== 'kt') {
      throw new Error('withHighRefreshRate: chỉ hỗ trợ MainActivity.kt');
    }
    if (!src.contents.includes(MARKER)) {
      const anchor = /super\.onCreate\([^)]*\)/;
      if (!anchor.test(src.contents)) {
        throw new Error('withHighRefreshRate: không tìm thấy super.onCreate trong MainActivity');
      }
      src.contents = src.contents.replace(anchor, (m) => `${m}\n${KOTLIN}`);
    }
    return cfg;
  });
};
