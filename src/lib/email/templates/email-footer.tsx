import { Hr, Text, Link } from '@react-email/components'

export function EmailFooter() {
  return (
    <>
      <Hr style={hr} />
      <Text style={footer}>
        PromptUI{'\n'}
        You received this email because you have an account at{' '}
        <Link href="https://promptui.com" style={link}>promptui.com</Link>.{'\n'}
        <Link href="https://promptui.com/account" style={link}>
          Manage email preferences
        </Link>
      </Text>
    </>
  )
}

const hr = {
  borderColor: '#262626',
  margin: '24px 0',
}

const footer = {
  color: '#52525b',
  fontSize: '12px',
  lineHeight: '18px',
  margin: '0',
  whiteSpace: 'pre-line' as const,
}

const link = {
  color: '#52525b',
  textDecoration: 'underline',
}
