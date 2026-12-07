import React from 'react';

import {
  cleanup,
  render,
  screen
} from '@testing-library/react';

import YesOrNoField from './YesOrNoField';

describe('<YesOrNoField />', () => {

  afterEach(() => {
    cleanup();
  });

  it('is defined', () => {
    expect(YesOrNoField).not.toBeUndefined();
  });

  it('can be rendered', async () => {
    const {
      container
    } = render(
      <YesOrNoField
        value={true}
      />);
    expect(container).toBeVisible();

    expect(container.querySelector('.yes-no-field')).toBeVisible();
    expect(container.querySelector('.yn-text')).toBeVisible();
  });

  it('shows correct value', async () => {
    const { rerender } = render(
      <YesOrNoField
        value={true}
      />);

    expect(screen.getByText('YesOrNoField.yes')).toBeVisible();
    expect(screen.getByRole('img')).toHaveClass('anticon-check');

    await rerender(
      <YesOrNoField
        value={false}
      />);

    expect(screen.getByText('YesOrNoField.no')).toBeVisible();
    expect(screen.getByRole('img')).toHaveClass('anticon-close');
  });

  it('renders only a labelled icon if iconsOnly is set', async () => {
    const { container, rerender } = render(
      <YesOrNoField
        iconsOnly
        value={true}
      />);

    expect(container.querySelector('.yn-text')).toBeNull();
    expect(screen.getByRole('img')).toHaveClass('anticon-check');
    expect(screen.getByLabelText('YesOrNoField.yes')).toBeVisible();

    rerender(
      <YesOrNoField
        iconsOnly
        value={false}
      />);

    expect(container.querySelector('.yn-text')).toBeNull();
    expect(screen.getByRole('img')).toHaveClass('anticon-close');
    expect(screen.getByLabelText('YesOrNoField.no')).toBeVisible();
  });
});

