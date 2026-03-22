import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Heading,
  Hr,
  Link,
  Preview,
} from '@react-email/components'
import { EmailFooter } from './email-footer'

interface SubscriptionConfirmedEmailProps {
  name: string
  plan: 'pro' | 'max'
}

export function SubscriptionConfirmedEmail({ name, plan }: SubscriptionConfirmedEmailProps) {
  const planLabel = plan === 'max' ? 'Max' : 'Pro'

  return (
    <Html>
      <Head />
      <Preview>Your PromptUI {planLabel} subscription is active</Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={section}>
            <Heading style={h1}>You&apos;re on {planLabel}!</Heading>
            <Text style={text}>
              Hey {name},
            </Text>
            <Text style={text}>
              Your PromptUI {planLabel} subscription is now active. Here&apos;s what you&apos;ve unlocked:
            </Text>
            <Text style={text}>
              • Unlimited AI prompts across all 5 formats{'\n'}
              • Unlimited saved screens{'\n'}
              • Flow-level prompts{'\n'}
              • Priority support
            </Text>
            <Hr style={hr} />
            <Text style={text}>
              <Link href="https://promptui.com/account" style={link}>
                Manage your subscription
              </Link>
              {' '}or{' '}
              <Link href="https://promptui.com/discover/apps/ios/latest" style={link}>
                start browsing
              </Link>
            </Text>
            <Text style={footer}>
              — The PromptUI Team
            </Text>
            <EmailFooter />
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

const body = {
  backgroundColor: '#0a0a0a',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
}

const container = {
  maxWidth: '560px',
  margin: '0 auto',
  padding: '40px 20px',
}

const section = {
  backgroundColor: '#171717',
  borderRadius: '12px',
  padding: '32px',
  border: '1px solid #262626',
}

const h1 = {
  color: '#fafafa',
  fontSize: '24px',
  fontWeight: '700' as const,
  margin: '0 0 24px',
}

const text = {
  color: '#a1a1aa',
  fontSize: '15px',
  lineHeight: '24px',
  margin: '0 0 16px',
}

const link = {
  color: '#3b82f6',
  textDecoration: 'underline',
}

const hr = {
  borderColor: '#262626',
  margin: '24px 0',
}

const footer = {
  color: '#52525b',
  fontSize: '14px',
  margin: '24px 0 0',
}
