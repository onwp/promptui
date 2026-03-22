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

interface WelcomeEmailProps {
  name: string
}

export function WelcomeEmail({ name }: WelcomeEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Welcome to PromptUI — AI prompts for mobile UI recreation</Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={section}>
            <Heading style={h1}>Welcome to PromptUI</Heading>
            <Text style={text}>
              Hey {name},
            </Text>
            <Text style={text}>
              Thanks for signing up! PromptUI helps you browse real mobile and web app UI
              designs, then gives you AI-generated prompts to recreate them with your
              favorite tools — v0, Claude, Cursor, React Native, or Swift.
            </Text>
            <Text style={text}>
              Here&apos;s what you can do right away:
            </Text>
            <Text style={text}>
              • Browse thousands of app screens and flows{'\n'}
              • Save up to 50 screens to your library{'\n'}
              • Search by screen pattern, UI element, or category
            </Text>
            <Hr style={hr} />
            <Text style={text}>
              Want full access to AI prompts and unlimited saves?{' '}
              <Link href="https://promptui.com/pricing" style={link}>
                Upgrade to Pro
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
