import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotifierService {
  private readonly logger = new Logger(NotifierService.name);

  async send(message: string): Promise<void> {
    const webhookUrl = process.env.NOTIFIER_WEBHOOK_URL?.trim();

    if (!webhookUrl) {
      this.logger.log(message || '(empty notification)');
      return;
    }

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: message }),
      });

      if (!response.ok) {
        this.logger.error(
          `Notifier webhook responded with status ${response.status}`,
        );
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to send notification: ${detail}`);
    }
  }
}
