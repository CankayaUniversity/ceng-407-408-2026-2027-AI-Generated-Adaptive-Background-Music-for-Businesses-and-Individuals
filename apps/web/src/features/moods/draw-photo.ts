import { drawSmallPhoto } from '@/lib/photo'

export async function drawPhoto(video: HTMLVideoElement): Promise<Blob> {
  return drawSmallPhoto(video, video.videoWidth, video.videoHeight)
}
