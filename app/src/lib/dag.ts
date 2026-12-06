/**
 * Ejecutor de DAG asíncrono (inspirado en ejecución fuera de orden de AI Metropolis).
 *
 * - Ejecuta en paralelo tareas sin dependencias pendientes, con límite de concurrencia.
 * - Espera solo cuando existe dependencia real.
 * - Timeouts, reintentos, presupuesto de costo por transacción e idempotencia por caché.
 * - Los verificadores pueden BLOQUEAR resultados; el bloqueo se propaga a dependientes.
 */

export type TaskStatus = 'waiting' | 'running' | 'verifying' | 'blocked' | 'completed' | 'failed';
export type TaskKind = 'work' | 'verify' | 'critic';

export interface TaskOutput {
  readonly value: unknown;
  /** Si un verificador o crítico devuelve `blocked`, la tarea y sus dependientes se bloquean. */
  readonly blocked?: string;
}

export interface TaskSpec {
  readonly id: string;
  readonly agent: string;
  readonly label: string;
  readonly kind: TaskKind;
  readonly deps: readonly string[];
  readonly cost: number;
  readonly timeoutMs: number;
  readonly maxRetries: number;
  readonly run: (inputs: Readonly<Record<string, unknown>>, attempt: number) => Promise<TaskOutput>;
}

export interface TaskEvent {
  readonly taskId: string;
  readonly status: TaskStatus;
  readonly at: number;
  readonly attempt: number;
  readonly message?: string;
}

export interface TaskResult {
  readonly id: string;
  readonly status: TaskStatus;
  readonly value?: unknown;
  readonly reason?: string;
  readonly attempts: number;
  readonly startedAt?: number;
  readonly endedAt?: number;
  readonly fromCache: boolean;
}

export interface RunOptions {
  readonly concurrency: number;
  readonly budget: number;
  readonly onEvent?: (e: TaskEvent) => void;
  readonly cache?: Map<string, unknown>;
  readonly now?: () => number;
}

export interface RunReport {
  readonly results: Readonly<Record<string, TaskResult>>;
  readonly wallMs: number;
  readonly busyMs: number;
  readonly parallelism: number;
  readonly maxConcurrent: number;
  readonly spent: number;
  readonly retries: number;
  readonly order: readonly string[];
}

export function validateDag(tasks: readonly TaskSpec[]): void {
  const ids = new Set(tasks.map((t) => t.id));
  if (ids.size !== tasks.length) throw new Error('IDs de tarea duplicados');
  for (const t of tasks) {
    for (const d of t.deps) if (!ids.has(d)) throw new Error(`Dependencia desconocida ${d} en ${t.id}`);
  }
  const visiting = new Set<string>();
  const done = new Set<string>();
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const visit = (id: string): void => {
    if (done.has(id)) return;
    if (visiting.has(id)) throw new Error(`Ciclo detectado en ${id}`);
    visiting.add(id);
    byId.get(id)?.deps.forEach(visit);
    visiting.delete(id);
    done.add(id);
  };
  tasks.forEach((t) => visit(t.id));
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout ${ms}ms`)), ms);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e: unknown) => {
        clearTimeout(timer);
        reject(e instanceof Error ? e : new Error(String(e)));
      },
    );
  });
}

export async function runDag(tasks: readonly TaskSpec[], opts: RunOptions): Promise<RunReport> {
  validateDag(tasks);
  const now = opts.now ?? (() => Date.now());
  const emit = opts.onEvent ?? (() => undefined);
  const results = new Map<string, TaskResult>();
  const pending = new Set(tasks.map((t) => t.id));
  const running = new Set<string>();
  const order: string[] = [];
  const start = now();
  let spent = 0;
  let busyMs = 0;
  let retries = 0;
  let maxConcurrent = 0;

  tasks.forEach((t) => emit({ taskId: t.id, status: 'waiting', at: start, attempt: 0 }));

  const settle = (r: TaskResult): void => {
    results.set(r.id, r);
    pending.delete(r.id);
    running.delete(r.id);
    order.push(r.id);
    emit({ taskId: r.id, status: r.status, at: r.endedAt ?? now(), attempt: r.attempts, message: r.reason });
  };

  const execute = async (t: TaskSpec): Promise<void> => {
    const inputs = Object.fromEntries(t.deps.map((d) => [d, results.get(d)?.value]));
    const startedAt = now();
    const live: TaskStatus = t.kind === 'work' ? 'running' : 'verifying';
    for (let attempt = 1; attempt <= t.maxRetries + 1; attempt += 1) {
      emit({ taskId: t.id, status: live, at: now(), attempt });
      try {
        const out = await withTimeout(t.run(inputs, attempt), t.timeoutMs);
        const endedAt = now();
        busyMs += endedAt - startedAt;
        if (out.blocked) {
          settle({ id: t.id, status: 'blocked', value: out.value, reason: out.blocked, attempts: attempt, startedAt, endedAt, fromCache: false });
        } else {
          opts.cache?.set(t.id, out.value);
          settle({ id: t.id, status: 'completed', value: out.value, attempts: attempt, startedAt, endedAt, fromCache: false });
        }
        return;
      } catch (err: unknown) {
        if (attempt <= t.maxRetries) {
          retries += 1;
          continue;
        }
        const endedAt = now();
        busyMs += endedAt - startedAt;
        const reason = err instanceof Error ? err.message : 'error desconocido';
        settle({ id: t.id, status: 'failed', reason, attempts: attempt, startedAt, endedAt, fromCache: false });
      }
    }
  };

  const inFlight = new Map<string, Promise<void>>();
  while (pending.size > 0) {
    for (const t of tasks) {
      if (!pending.has(t.id) || running.has(t.id)) continue;
      const bad = t.deps.find((d) => {
        const s = results.get(d)?.status;
        return s === 'blocked' || s === 'failed';
      });
      if (bad) {
        settle({ id: t.id, status: 'blocked', reason: `Dependencia ${bad} no completada`, attempts: 0, fromCache: false });
        continue;
      }
      if (!t.deps.every((d) => results.get(d)?.status === 'completed')) continue;
      if (opts.cache?.has(t.id)) {
        settle({ id: t.id, status: 'completed', value: opts.cache.get(t.id), attempts: 0, fromCache: true });
        continue;
      }
      if (running.size >= opts.concurrency) continue;
      if (spent + t.cost > opts.budget) {
        settle({ id: t.id, status: 'blocked', reason: 'Presupuesto de la transacción agotado', attempts: 0, fromCache: false });
        continue;
      }
      spent += t.cost;
      running.add(t.id);
      maxConcurrent = Math.max(maxConcurrent, running.size);
      const p = execute(t).finally(() => inFlight.delete(t.id));
      inFlight.set(t.id, p);
    }
    if (inFlight.size === 0) {
      if (pending.size === 0) break;
      continue;
    }
    await Promise.race(inFlight.values());
  }

  const wallMs = Math.max(1, now() - start);
  return {
    results: Object.fromEntries(results),
    wallMs,
    busyMs,
    parallelism: busyMs / wallMs,
    maxConcurrent,
    spent,
    retries,
    order,
  };
}
