export function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

export class NoVideo extends Error {}

/** Arma el video cuadro por cuadro: sale fluido aunque la computadora sea lenta. */
export async function renderVideo(canvas: HTMLCanvasElement, seconds: number, draw: (t: number) => void, onProgress: (part: number) => void, fps = 30) {
  const { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, getFirstEncodableVideoCodec } = await import('mediabunny');
  const size = { width: canvas.width, height: canvas.height, bitrate: 12_000_000 };
  const codec = typeof VideoEncoder === 'undefined' ? null : await getFirstEncodableVideoCodec(['avc', 'vp9', 'vp8'], size);
  if (!codec) throw new NoVideo('Este navegador no arma videos. Usá Chrome en la computadora.');
  const mp4 = codec === 'avc';
  const target = new BufferTarget();
  const output = new Output({ format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(), target });
  const source = new CanvasSource(canvas, { codec, bitrate: size.bitrate });
  output.addVideoTrack(source, { frameRate: fps });
  await output.start();
  const total = Math.round(seconds * fps);
  for (let i = 0; i < total; i++) {
    draw(i / fps);
    await source.add(i / fps, 1 / fps);
    if (i % 10 === 0) {
      onProgress(i / total);
      await new Promise((r) => setTimeout(r));
    }
  }
  await output.finalize();
  return { blob: new Blob([target.buffer!], { type: mp4 ? 'video/mp4' : 'video/webm' }), ext: mp4 ? 'mp4' : 'webm' };
}
