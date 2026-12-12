import { Resend } from "resend";

const resendKey = process.env.RESEND_API_KEY;
const emailFrom = process.env.EMAIL_FROM;

export async function sendOrderEmail(to: string, subject: string, message: string) {
  if (!resendKey || !emailFrom) return { sent: false };
  try {
    const client = new Resend(resendKey);
    const { error } = await client.emails.send({ from: emailFrom, to, subject, text: message });
    if (error) {
      console.error("Order email delivery failed", error.name);
      return { sent: false };
    }
    return { sent: true };
  } catch (error) {
    console.error("Order email delivery failed", error instanceof Error ? error.name : "unknown");
    return { sent: false };
  }
}
