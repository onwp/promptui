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
  // Strip CRLF to prevent email header injection
  const safeSubject = subject.replace(/[\r\n]/g, '')
  const html = await render(react)
  const text = await render(react, { plainText: true })

  try {
    const result = await getClient().sendEmail({
      From: from ?? env.EMAIL_FROM,
      To: to,
      Subject: safeSubject,
      HtmlBody: html,
      TextBody: text,
      MessageStream: 'outbound',
    })

    const maskedTo = to.replace(/(.{2}).*@/, '$1***@')
    logger.info('Email sent', { to: maskedTo, subject: safeSubject, messageId: result.MessageID })
    return { success: true, messageId: result.MessageID }
  } catch (error) {
    const maskedTo = to.replace(/(.{2}).*@/, '$1***@')
    logger.error('Failed to send email', {
      to: maskedTo,
      subject: safeSubject,
      error: error instanceof Error ? error.message : 'Unknown',
    })
    throw error
  }
}
