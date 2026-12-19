import type { GenerateJsonArgs, LlmClient } from '../llm/types.js';
import { MockLlmClient } from '../llm/mock.js';

type Json = Record<string, unknown>;
type Override = (mockOutput: Json, callNo: number) => unknown;

/** Testlerde mock çıktısını bozmak için: belirli bir şemanın yanıtını değiştirir ve çağrıları kaydeder. */
export class ScriptedLlm implements LlmClient {
  readonly calls: { schemaName: string; system: string; user: string }[] = [];
  private readonly mock = new MockLlmClient();

  constructor(private readonly overrides: Record<string, Override> = {}) {}

  count(schemaName: string): number {
    return this.calls.filter((c) => c.schemaName === schemaName).length;
  }

  async generateJson<T>(args: GenerateJsonArgs<T>): Promise<T> {
    this.calls.push({ schemaName: args.schemaName, system: args.system, user: args.user });
    const output = await this.mock.generateJson(args);
    const override = this.overrides[args.schemaName];
    return override
      ? args.zod.parse(override(structuredClone(output) as Json, this.count(args.schemaName)))
      : output;
  }
}
