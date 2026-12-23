/** Ghi âm câu trả lời bài nói. Cần micro và trang chạy ở localhost hoặc https. */
export const recorderAvailable = () =>
  typeof window !== 'undefined' && 'MediaRecorder' in window && navigator.mediaDevices?.getUserMedia !== undefined;

export const openMicrophone = () => navigator.mediaDevices.getUserMedia({ audio: true });

/** Bắt đầu ghi; hàm trả về dừng ghi và giao lại đoạn âm thanh. */
export function record(stream: MediaStream): () => Promise<Blob> {
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
  const finished = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
  });
  recorder.start();
  return () => {
    if (recorder.state !== 'inactive') recorder.stop();
    return finished;
  };
}

/** Tiếng bíp báo bắt đầu nói. Không phát được thì thôi. */
export function beep(): void {
  try {
    const context = new AudioContext();
    const tone = context.createOscillator();
    const volume = context.createGain();
    volume.gain.value = 0.15;
    tone.frequency.value = 880;
    tone.connect(volume).connect(context.destination);
    tone.onended = () => void context.close();
    tone.start();
    tone.stop(context.currentTime + 0.25);
  } catch {
    // Không có loa hoặc trình duyệt chặn: chữ trên màn hình vẫn báo.
  }
}

/** Gửi bản ghi lên server. Laravel nhận mã CSRF qua cookie XSRF-TOKEN. */
export async function uploadRecording(url: string, audio: Blob): Promise<void> {
  const token = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))?.slice('XSRF-TOKEN='.length) ?? '';
  const body = new FormData();
  body.append('audio', audio, 'tra-loi.webm');
  const response = await fetch(url, {
    method: 'POST', body, credentials: 'same-origin',
    headers: { 'X-XSRF-TOKEN': decodeURIComponent(token), Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Không lưu được bản ghi (mã ${response.status}).`);
}
