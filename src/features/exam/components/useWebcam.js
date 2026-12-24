import { useEffect, useRef, useState } from 'react';

/** Webcam của máy. Gắn video vào thẻ video khi stream có giá trị; tự tắt khi chụp xong, bấm tắt hoặc rời khỏi màn. */
export function useWebcam(onError) {
  const [stream, setStream] = useState(null);
  const video = useRef(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (!stream) return undefined;
    video.current.srcObject = stream;
    return () => stream.getTracks().forEach((t) => t.stop());
  }, [stream]);

  const open = async () => {
    onError('');
    try {
      const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (alive.current) setStream(opened); else opened.getTracks().forEach((t) => t.stop());
    } catch (e) {
      onError(e.name === 'NotAllowedError' ? 'Trình duyệt đang chặn webcam. Cho phép dùng camera rồi thử lại.' : 'Không mở được webcam trên máy này.');
    }
  };
  const close = () => setStream(null);
  /** Chụp phần giữa khung hình theo đúng tỷ lệ đang nhìn thấy rồi tắt webcam. Trả về data URL, hoặc null nếu webcam chưa có hình. */
  const capture = (width, height) => {
    const { videoWidth: w, videoHeight: h } = video.current;
    if (!w) return null;
    const scale = Math.min(w / width, h / height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(video.current, (w - width * scale) / 2, (h - height * scale) / 2, width * scale, height * scale, 0, 0, width, height);
    close();
    return canvas.toDataURL('image/jpeg', 0.85);
  };
  return { stream, video, open, close, capture };
}
