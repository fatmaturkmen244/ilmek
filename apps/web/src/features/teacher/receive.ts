// Alan öğretmen: okunan defteri cihaza kaydetme kararı (K-05 birleştirme).
import { mergeDefter, type YolDefteriV1 } from '@ilmek/shared';

export type ReceivePlan =
  | { kind: 'save'; defter: YolDefteriV1 }
  | { kind: 'merge'; defter: YolDefteriV1 }
  | { kind: 'replace_needs_confirm'; defter: YolDefteriV1; existingAlias: string };

/** Aynı id → birleştir; farklı id → kullanıcı onayı gerekir; yoksa doğrudan kaydet. */
export function planReceive(existing: YolDefteriV1 | null, incoming: YolDefteriV1): ReceivePlan {
  if (!existing) return { kind: 'save', defter: incoming };
  if (existing.id === incoming.id) {
    return { kind: 'merge', defter: mergeDefter(existing, incoming) };
  }
  return { kind: 'replace_needs_confirm', defter: incoming, existingAlias: existing.alias };
}
