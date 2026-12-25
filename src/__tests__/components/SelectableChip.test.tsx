import React from 'react';
import { StyleSheet } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import { SelectableChip } from '../../components';

describe('SelectableChip', () => {
  it('exposes button role, selected state, 44px minimum target, and hides decorative icon', () => {
    const onPress = jest.fn();
    const { getByLabelText, getByText } = render(
      <SelectableChip
        icon="🪪"
        label="Identity"
        selected={true}
        onPress={onPress}
      />
    );

    const chip = getByLabelText('Identity');
    expect(chip.props.accessibilityRole).toBe('button');
    expect(chip.props.accessibilityState).toEqual({ selected: true, disabled: false });

    const flattened = StyleSheet.flatten(chip.props.style);
    expect(flattened.minHeight).toBeGreaterThanOrEqual(44);
    expect(flattened.minWidth).toBeGreaterThanOrEqual(44);

    const iconNode = getByText('🪪', { includeHiddenElements: true });
    expect(iconNode.props.accessibilityElementsHidden).toBe(true);
    expect(iconNode.props.importantForAccessibility).toBe('no');

    fireEvent.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders unselected and disabled states without icon', () => {
    const onPress = jest.fn();
    const { getByLabelText } = render(
      <SelectableChip
        label="Health"
        selected={false}
        disabled={true}
        accessibilityLabel="Health category"
        onPress={onPress}
      />
    );

    const chip = getByLabelText('Health category');
    expect(chip.props.accessibilityState).toEqual({ selected: false, disabled: true });
    expect(chip.props.disabled).toBe(true);
  });
});
