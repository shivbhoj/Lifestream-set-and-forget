import React from 'react';
import { Text, type TextProps } from 'react-native';

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface HeadingProps extends TextProps {
  /** Optional semantic heading level (1-6) exposed via aria-level on web. */
  level?: HeadingLevel;
  children: React.ReactNode;
}

export const Heading = React.forwardRef<
  React.ElementRef<typeof Text>,
  HeadingProps
>(function Heading({ level, children, ...rest }, ref) {
  const webHeadingProps: Record<string, unknown> =
    level !== undefined ? { 'aria-level': level } : {};

  return (
    <Text
      ref={ref}
      accessibilityRole="header"
      {...webHeadingProps}
      {...rest}
    >
      {children}
    </Text>
  );
});
