import type { AppConfig } from "../config.js";
import type { OutboxMessage } from "../domain.js";
import type { CommerceRepository } from "../repository.js";
import nodemailer from "nodemailer";

export interface NotificationProvider {
  send(message: OutboxMessage): Promise<void>;
}

export class MemoryNotificationProvider implements NotificationProvider {
  readonly sent: OutboxMessage[] = [];
  failuresRemaining = 0;

  async send(message: OutboxMessage): Promise<void> {
    if (this.failuresRemaining > 0) {
      this.failuresRemaining -= 1;
      throw new Error("Simulated notification transport failure");
    }
    this.sent.push(structuredClone(message));
  }
}

class ConsoleNotificationProvider implements NotificationProvider {
  async send(message: OutboxMessage): Promise<void> {
    process.stdout.write(
      `${JSON.stringify({ event: "notification.sent", id: message.id, topic: message.topic })}\n`,
    );
  }
}

export type MailTransport = {
  sendMail(message: {
    from: string;
    to: string;
    subject: string;
    text: string;
    headers: Record<string, string>;
  }): Promise<unknown>;
};

export class SmtpNotificationProvider implements NotificationProvider {
  private readonly transport: MailTransport;

  constructor(
    private readonly config: Pick<
      AppConfig,
      | "smtpHost"
      | "smtpPort"
      | "smtpSecure"
      | "smtpUser"
      | "smtpPassword"
      | "smtpFrom"
    >,
    transport?: MailTransport,
  ) {
    this.transport =
      transport ??
      (nodemailer.createTransport({
        host: config.smtpHost,
        port: config.smtpPort,
        secure: config.smtpSecure,
        ...(config.smtpUser
          ? { auth: { user: config.smtpUser, pass: config.smtpPassword } }
          : {}),
        pool: true,
        connectionTimeout: 5_000,
        greetingTimeout: 5_000,
        socketTimeout: 10_000,
      }) as MailTransport);
  }

  async send(message: OutboxMessage): Promise<void> {
    await this.transport.sendMail({
      from: this.config.smtpFrom,
      to: message.recipient,
      subject: `LUMEINE · ${message.topic.replaceAll(".", " ")}`,
      text: [
        "LUMEINE — Woven in light.",
        "",
        `Event: ${message.topic}`,
        JSON.stringify(message.payload, null, 2),
      ].join("\n"),
      headers: {
        "X-Lumeine-Outbox-Id": message.id,
        "X-Lumeine-Topic": message.topic,
      },
    });
  }
}

export const createNotificationProvider = (config: AppConfig): NotificationProvider =>
  config.emailDriver === "memory"
    ? new MemoryNotificationProvider()
    : config.emailDriver === "mailpit" || config.emailDriver === "smtp"
      ? new SmtpNotificationProvider(config)
      : new ConsoleNotificationProvider();

export class OutboxProcessor {
  private readonly workerId: string;

  constructor(
    private readonly repository: CommerceRepository,
    private readonly provider: NotificationProvider,
    private readonly now: () => Date,
  ) {
    this.workerId = `outbox-worker-${this.repository.nextId("worker")}`;
  }

  prepare(topic: string, recipient: string, payload: Record<string, unknown>): OutboxMessage {
    const timestamp = this.now().toISOString();
    return {
      id: this.repository.nextId("outbox"),
      topic,
      recipient,
      payload,
      status: "pending",
      attempts: 0,
      nextAttemptAt: timestamp,
      lastError: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  }

  async enqueue(topic: string, recipient: string, payload: Record<string, unknown>): Promise<OutboxMessage> {
    const message = this.prepare(topic, recipient, payload);
    await this.repository.saveOutboxMessage(message);
    return message;
  }

  async processDue(limit = 25): Promise<{ processed: number; sent: number; failed: number }> {
    const now = this.now();
    const due = await this.repository.claimOutboxMessages({
      workerId: this.workerId,
      limit,
      now,
      staleBefore: new Date(now.getTime() - 5 * 60_000),
    });
    let sent = 0;
    let failed = 0;
    for (const message of due) {
      try {
        await this.provider.send(message);
        const completed = await this.repository.completeOutboxMessage({
          id: message.id,
          workerId: this.workerId,
          expectedAttempts: message.attempts,
          status: "sent",
          nextAttemptAt: new Date(message.nextAttemptAt),
          lastError: null,
          now: this.now(),
        });
        if (completed) sent += 1;
        else failed += 1;
      } catch (error) {
        const delayMinutes = Math.min(60, 2 ** Math.min(message.attempts, 5));
        const completed = await this.repository.completeOutboxMessage({
          id: message.id,
          workerId: this.workerId,
          expectedAttempts: message.attempts,
          status: "failed",
          lastError: error instanceof Error ? error.message : "Unknown notification error",
          nextAttemptAt: new Date(this.now().getTime() + delayMinutes * 60_000),
          now: this.now(),
        });
        if (completed) failed += 1;
      }
    }
    return { processed: due.length, sent, failed };
  }

  async retry(id: string): Promise<OutboxMessage | null> {
    return this.repository.retryOutboxMessage(id, this.now());
  }
}
