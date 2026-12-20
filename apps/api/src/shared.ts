// Work shared by the requests of one running copy of the Worker.
//
// A request may wait for what another request began, but never only for that: when the first reader leaves, the runtime
// stops their request, and what it had begun never ends. A promise kept for everyone would then hang every later request
// of this copy («the Workers runtime canceled this request because your code had hung»), which the reader sees as a page
// that fails at once, again and again, while others work. So a waiting request does the work itself after a moment.

/** What `going` gives, or, when it takes longer than `ms`, what `own` gives. */
export function join<T>(going: Promise<T>, own: () => Promise<T>, ms = 2500): Promise<T> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<T>((ok, no) => { t = setTimeout(() => own().then(ok, no), ms); });
  return Promise.race([going, late]).finally(() => clearTimeout(t));
}

/** A value by its key, worked out once. `size`: how many are kept; `ms`: for how long (nothing given: for good). */
export class Shared<T> {
  private done = new Map<string | number, { at: number; value: T }>();
  private going = new Map<string | number, Promise<T>>();
  private size: number; private ms: number; private patience: number;
  constructor({ size = 500, ms = Infinity, patience = 2500 } = {}) { this.size = size; this.ms = ms; this.patience = patience; }
  /** The finished value, if it is still good. */
  peek(key: string | number, ms = this.ms): T | undefined { const d = this.done.get(key); return d && Date.now() - d.at < ms ? d.value : undefined; }
  put(key: string | number, value: T) {
    this.done.delete(key); this.done.set(key, { at: Date.now(), value });
    while (this.done.size > this.size) this.done.delete(this.done.keys().next().value!);
  }
  get(key: string | number, make: () => Promise<T>, ms = this.ms): Promise<T> {
    const d = this.done.get(key);
    if (d && Date.now() - d.at < ms) { this.done.delete(key); this.done.set(key, d); return Promise.resolve(d.value); }
    const begin = () => {
      const p: Promise<T> = make().then((value) => { this.put(key, value); return value; }).finally(() => { if (this.going.get(key) === p) this.going.delete(key); });
      this.going.set(key, p);
      p.catch(() => {});
      return p;
    };
    const g = this.going.get(key);
    // Many may be waiting: the first to lose patience begins again, and the others wait for that one.
    const again = (): Promise<T> => { const d = this.done.get(key), n = this.going.get(key); return d && Date.now() - d.at < ms ? Promise.resolve(d.value) : n && n !== g ? join(n, begin, this.patience) : begin(); };
    return g ? join(g, again, this.patience) : begin();
  }
}
