/** Đọc thông báo bằng loa của máy tính (thay cho loa IP khi chưa có thiết bị). */
export function announce(text) {
  if (!('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'vi-VN';
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith('vi'));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
  return true;
}
export const stopVoice = () => window.speechSynthesis?.cancel();
