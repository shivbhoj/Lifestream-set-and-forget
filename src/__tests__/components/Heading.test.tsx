import React from 'react';
import { render } from '@testing-library/react-native';
import { Heading } from '../../components';

describe('Heading', () => {
  it('renders text with accessibilityRole="header"', () => {
    const { getByText } = render(<Heading>Settings</Heading>);
    const heading = getByText('Settings');
    expect(heading.props.accessibilityRole).toBe('header');
    expect(heading.props['aria-level']).toBeUndefined();
  });

  it('exposes aria-level when level prop is provided', () => {
    const { getByText } = render(<Heading level={2}>Notifications</Heading>);
    const heading = getByText('Notifications');
    expect(heading.props.accessibilityRole).toBe('header');
    expect(heading.props['aria-level']).toBe(2);
  });

  it('forwards ref and additional Text props', () => {
    const ref = React.createRef<any>();
    const { getByText } = render(
      <Heading ref={ref} level={1} nativeID="page-title" numberOfLines={1}>
        Lifestream
      </Heading>
    );
    const heading = getByText('Lifestream');
    expect(heading.props.nativeID).toBe('page-title');
    expect(heading.props.numberOfLines).toBe(1);
  });
});
