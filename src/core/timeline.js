export class Timeline {
  constructor() {
    this.elapsed = 0;
    this.startedAt = null;
  }

  sample(timestamp) {
    this.startedAt ??= timestamp;
    return this.elapsed + (timestamp - this.startedAt) / 1000;
  }

  pause(timestamp) {
    if (this.startedAt === null) return;
    this.elapsed = this.sample(timestamp);
    this.startedAt = null;
  }

  seek(seconds) {
    this.elapsed = seconds;
    this.startedAt = null;
  }
}
