import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Link } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import {
  AccessibleButton,
  FormField,
  Heading,
  InlineAlert,
} from '../../src/components';
import { COLORS, SPACING, FONT } from '../../src/utils/theme';

interface StatusMessage {
  variant: 'error' | 'success';
  title: string;
  message: string;
}

export default function SignUpScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null);
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();

  async function handleSignUp() {
    const missingName = !name.trim();
    const missingEmail = !email.trim();
    const missingPassword = !password;

    setNameError(missingName ? 'Please enter your name.' : null);
    setEmailError(missingEmail ? 'Please enter your email.' : null);
    setPasswordError(missingPassword ? 'Please enter a password.' : null);
    setConfirmError(null);

    if (missingName || missingEmail || missingPassword) {
      setStatusMessage({
        variant: 'error',
        title: 'Missing fields',
        message: 'Please fill in all fields.',
      });
      return;
    }

    if (password !== confirm) {
      setConfirmError('Passwords do not match.');
      setStatusMessage({
        variant: 'error',
        title: 'Password mismatch',
        message: 'Passwords do not match.',
      });
      return;
    }

    if (password.length < 8) {
      setPasswordError('Password must be at least 8 characters.');
      setStatusMessage({
        variant: 'error',
        title: 'Weak password',
        message: 'Password must be at least 8 characters.',
      });
      return;
    }

    setStatusMessage(null);
    setLoading(true);
    try {
      await signUp(email.trim().toLowerCase(), password, name.trim());
      setStatusMessage({
        variant: 'success',
        title: 'Check your email',
        message: 'We sent you a confirmation link. Click it to activate your account.',
      });
    } catch (e: unknown) {
      setStatusMessage({
        variant: 'error',
        title: 'Sign up failed',
        message: e instanceof Error ? e.message : 'Unknown error',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.inner}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Heading level={1} style={styles.logo}>
            Create Account
          </Heading>
          <Text style={styles.tagline}>Set it. Forget it. We&apos;ve got it.</Text>
        </View>

        <View style={styles.form}>
          {statusMessage ? (
            <InlineAlert
              variant={statusMessage.variant}
              title={statusMessage.title}
              message={statusMessage.message}
              onDismiss={() => setStatusMessage(null)}
            />
          ) : null}

          <FormField
            label="Name"
            required
            error={nameError}
            placeholder="Your name"
            autoComplete="name"
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (nameError) setNameError(null);
            }}
            editable={!loading}
          />

          <FormField
            label="Email"
            required
            error={emailError}
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (emailError) setEmailError(null);
            }}
            editable={!loading}
          />

          <FormField
            label="Password"
            required
            error={passwordError}
            placeholder="Min. 8 characters"
            secureTextEntry
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (passwordError) setPasswordError(null);
            }}
            editable={!loading}
          />

          <FormField
            label="Confirm Password"
            required
            error={confirmError}
            placeholder="••••••••"
            secureTextEntry
            value={confirm}
            onChangeText={(text) => {
              setConfirm(text);
              if (confirmError) setConfirmError(null);
            }}
            editable={!loading}
          />

          <AccessibleButton
            variant="primary"
            label="Create Account"
            loading={loading}
            onPress={handleSignUp}
            style={styles.button}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Link href="/(auth)/sign-in" asChild>
            <AccessibleButton
              accessibilityRole="link"
              variant="link"
              label="Sign In"
              textStyle={styles.link}
            />
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  inner: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xxl,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  logo: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.primary,
  },
  tagline: {
    fontSize: FONT.md,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },
  form: {
    gap: SPACING.xs,
  },
  button: {
    paddingVertical: 14,
    marginTop: SPACING.lg,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.xl,
  },
  footerText: {
    color: COLORS.textMuted,
    fontSize: FONT.sm,
  },
  link: {
    color: COLORS.primary,
    fontSize: FONT.sm,
    fontWeight: '600',
  },
});
