export class ObjectPool<T> {
  private readonly available: T[] = [];
  private readonly inUse: T[] = [];

  constructor(
    maxSize: number,
    private readonly factory: () => T,
    private readonly resetFn: (obj: T) => void,
  ) {
    for (let i = 0; i < maxSize; i++) this.available.push(factory());
  }

  obtain(): T {
    const obj = this.available.length > 0 ? this.available.shift()! : this.factory();
    this.inUse.push(obj);
    return obj;
  }

  release(obj: T): void {
    this.resetFn(obj);
    const i = this.inUse.indexOf(obj);
    if (i >= 0) this.inUse.splice(i, 1);
    this.available.push(obj);
  }

  getActiveObjects(): readonly T[] {
    return this.inUse;
  }

  releaseAll(): void {
    for (const obj of this.inUse) {
      this.resetFn(obj);
      this.available.push(obj);
    }
    this.inUse.length = 0;
  }
}
