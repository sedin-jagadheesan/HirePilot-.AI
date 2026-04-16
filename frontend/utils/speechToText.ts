import { api } from "@/services/api";

export async function transcribeAudioBlob(blob: Blob) {
  return api.results.transcribe(blob);
}

