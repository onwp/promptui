import { ServerClient } from 'postmark'
import { render } from '@react-email/components'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'
import type { ReactElement } from 'react'

let client: ServerClient | null = null

function getClient(): ServerClient {
  if (!env.POSTMARK_API_TOKEN) {
    throw new Error('POSTMARK_API_TOKEN is not configured')
  }
  if (!client) {
    client = new ServerClient(env.POSTMARK_API_TOKEN)
  }
  return client
}

interface SendEmailOptions {
  to: string
  subject: string
  react: ReactElement
  from?: string
}

export async function sendEmail({ to, subject, react, from }: SendEmailOptions) {
  const html = await render(react)
  const text = await render(react, { plainText: true })

  try {
    const result = await getClient().sendEmail({
      From: from ?? env.EMAIL_FROM,
      To: to,
      Subject: subject,
      HtmlBody: html,
      TextBody: text,
      MessageStream: 'outbound',
    })

    logger.info('Email sent', { to, subject, messageId: result.MessageID })
    return { success: true, messageId: result.MessageID }
  } catch (error) {
    logger.error('Failed to send email', {
      to,
      subject,
      error: error instanceof Error ? error.message : 'Unknown',
    })
    throw error
  }
}
