import React from 'react';

import {
  cleanup,
  render,
  screen
} from '@testing-library/react';
import { Form } from 'antd';

import GeneralEntityForm, { FormConfig } from './GeneralEntityForm';

const TestForm: React.FC<{ formConfig: FormConfig; initialValues: any }> = ({
  formConfig,
  initialValues
}) => {
  const [form] = Form.useForm();

  return (
    <GeneralEntityForm
      i18n={{
        de: {},
        en: {}
      }}
      form={form}
      formConfig={formConfig}
      formProps={{ initialValues }}
    />
  );
};

describe('<GeneralEntityForm />', () => {

  afterEach(() => {
    cleanup();
  });

  it('shows the value of a nested dataField', () => {
    render(
      <TestForm
        formConfig={{
          name: 'test',
          fields: [{
            dataField: 'a.b',
            component: 'Input',
            label: 'Nested'
          }]
        }}
        initialValues={{ a: { b: 'nested value' } }}
      />
    );

    expect(screen.getByDisplayValue('nested value')).toBeVisible();
  });

  it('uses the underscore joined name for the CSS class of a nested dataField', () => {
    const { container } = render(
      <TestForm
        formConfig={{
          name: 'test',
          fields: [{
            dataField: 'a.b',
            component: 'Input',
            label: 'Nested'
          }]
        }}
        initialValues={{}}
      />
    );

    expect(container.querySelector('.cls-a_b')).toBeVisible();
  });
});
