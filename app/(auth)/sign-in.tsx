import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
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

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();

  async function handleSignIn() {
    const missingEmail = !email.trim();
    const missingPassword = !password;

    setEmailError(missingEmail ? 'Please enter your email.' : null);
    setPasswordError(missingPassword ? 'Please enter your password.' : null);

    if (missingEmail || missingPassword) {
      setFormError('Please enter your email and password.');
      return;
    }

    setFormError(null);
    setLoading(true);
    try {
      await signIn(email.trim().toLowerCase(), password);
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Sign in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        {/* Header */}
        <View style={styles.header}>
          <Heading level={1} style={styles.logo}>
            Lifestream
          </Heading>
          <Text style={styles.tagline}>Your lifecycle, automated.</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {formError ? (
            <InlineAlert
              variant="error"
              title="Sign in failed"
              message={formError}
              onDismiss={() => setFormError(null)}
            />
          ) : null}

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
              if (formError) setFormError(null);
            }}
            editable={!loading}
          />

          <FormField
            label="Password"
            required
            error={passwordError}
            placeholder="••••••••"
            secureTextEntry
            autoComplete="password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (passwordError) setPasswordError(null);
              if (formError) setFormError(null);
            }}
            editable={!loading}
          />

          <AccessibleButton
            variant="primary"
            label="Sign In"
            loading={loading}
            onPress={handleSignIn}
            style={styles.button}
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Don&apos;t have an account? </Text>
          <Link href="/(auth)/sign-up" asChild>
            <AccessibleButton
              accessibilityRole="link"
              variant="link"
              label="Sign Up"
              textStyle={styles.link}
            />
          </Link>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xxl,
  },
  logo: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: -0.5,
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
