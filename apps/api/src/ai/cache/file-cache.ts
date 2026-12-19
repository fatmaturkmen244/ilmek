import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { z } from 'zod';

/**
 * Yalnızca kimliksiz, doğrulanmış içerik için kalıcı önbellek.
 * `scope` mod adını içerir: mock ile üretilen içerik live modda asla sunulmaz.
 * Dosya adı girdinin özetidir, girdinin kendisi diske yazılmaz.
 */
export class FileCache {
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(
    private readonly dir: string,
    private readonly scope: string,
  ) {}

  /** Aynı anda gelen aynı istekler tek üretimi paylaşır. Hata önbelleğe alınmaz. */
  async getOrCreate<T>(
    kind: string,
    input: unknown,
    schema: z.ZodType<T>,
    create: () => Promise<T>,
  ): Promise<T> {
    const hash = createHash('sha256').update(JSON.stringify(input)).digest('hex').slice(0, 40);
    const file = path.join(this.dir, this.scope, kind, `${hash}.json`);
    const running = this.inFlight.get(file);
    if (running) return schema.parse(await running);

    const work = (async () => {
      const cached = await this.read(file, schema);
      if (cached !== null) return cached;
      const fresh = schema.parse(await create());
      await this.write(file, fresh);
      return fresh;
    })();
    this.inFlight.set(file, work);
    try {
      return await work;
    } finally {
      this.inFlight.delete(file);
    }
  }

  private async read<T>(file: string, schema: z.ZodType<T>): Promise<T | null> {
    try {
      const parsed = schema.safeParse(JSON.parse(await readFile(file, 'utf8')));
      return parsed.success ? parsed.data : null;
    } catch {
      return null; // yok veya bozuk: yeniden üretilir
    }
  }

  private async write(file: string, value: unknown): Promise<void> {
    const tmp = `${file}.${randomUUID()}.tmp`;
    try {
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(tmp, JSON.stringify(value), 'utf8');
      await rename(tmp, file);
    } catch (err) {
      await rm(tmp, { force: true }).catch(() => undefined);
      // Doğrulanmış içerik elde; disk sorunu çocuğun paketini engellemesin.
      console.warn('[ai] önbelleğe yazılamadı', (err as NodeJS.ErrnoException).code ?? 'UNKNOWN');
    }
  }
}
