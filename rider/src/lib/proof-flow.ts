import { validateChallenge, validPoint, type ProofStage } from "../../../shared/rider-commerce";
import type { CommerceAdapter, RiderDeviceAdapter } from "./commerce-adapter";

/** Shared by rider and store proof screens. A local picture never counts as a saved proof. */
export async function captureAndUploadProof(api: CommerceAdapter, device: RiderDeviceAdapter,
  orderId: string, stage: ProofStage, now: () => number = Date.now) {
  const challenge = await api.proofChallenge({ orderId, stage });
  if (!validateChallenge(challenge, orderId, stage, now())) throw new Error("انتهت صلاحية التصوير؛ حاول تاني");
  const capture = await device.captureLive();
  if (!capture) return null;
  try {
    if (!validateChallenge(challenge, orderId, stage, now()) || !validPoint(capture.location)) throw new Error("تعذر توثيق الصورة؛ أعد التصوير");
    const receipt = await api.uploadProof({ challenge, capture, idempotencyKey: `proof:${challenge.id}` });
    if (!receipt.verified || !receipt.id || receipt.orderId !== orderId || receipt.stage !== stage) throw new Error("الصورة لم تعتمد بعد؛ حاول تاني");
    return receipt;
  } finally { await device.discardCapture(capture.uri); }
}