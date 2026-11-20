import { http, HttpResponse } from 'msw';

import type { Address } from '@/api/endpoints/address';
import { API_URL } from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';
import { fireEvent, render, screen } from '@/test-utils/render';

import { DeliverySection } from '../delivery-section';

const supportedAddress: Address = {
  id: 1,
  address: '1 Example Street',
  state_id: 25,
  city: 'Ikeja',
  isDefault: true,
  state: { id: 25, name: 'Lagos' },
};

const unsupportedAddress: Address = {
  ...supportedAddress,
  state_id: 99,
  state: { id: 99, name: 'Unsupported' },
};

function statesHandler() {
  return http.get(`${API_URL}/uniqueLogisticState`, () =>
    HttpResponse.json({
      message: 'ok',
      states: [
        { id: 25, name: 'Lagos' },
        { id: 12, name: 'Edo' },
      ],
    }),
  );
}

describe('DeliverySection', () => {
  it('does not request areas before a state is chosen', async () => {
    const areasFn = jest.fn();
    server.use(
      statesHandler(),
      http.post(`${API_URL}/uniqueLogisticStateArea`, async () => {
        areasFn();
        return HttpResponse.json({ message: 'ok', areas: ['Ikeja'] });
      }),
      http.post(`${API_URL}/stateAreaLogistic`, () =>
        HttpResponse.json({ message: 'ok', logistics: [] }),
      ),
    );

    await render(
      <DeliverySection
        selectedAddress={unsupportedAddress}
        onLogisticChange={() => {}}
      />,
    );

    expect(
      await screen.findByText("We don't deliver to Unsupported yet"),
    ).toBeOnTheScreen();
    expect(areasFn).not.toHaveBeenCalled();
  });

  it('clears the area and logistic when the state changes', async () => {
    const onLogisticChange = jest.fn();
    server.use(
      statesHandler(),
      http.post(`${API_URL}/uniqueLogisticStateArea`, () =>
        HttpResponse.json({ message: 'ok', areas: ['Ikeja', 'Kubwa'] }),
      ),
      http.post(`${API_URL}/stateAreaLogistic`, () =>
        HttpResponse.json({
          message: 'ok',
          logistics: [
            {
              logistic_id: 1,
              logistic_name: 'Kikae Logistics',
              state_id: 25,
              state_name: 'Lagos',
              area_id: 10,
              area: 'Ikeja',
              cost: 2000,
              extra_pickup_increment: 500,
            },
          ],
        }),
      ),
    );

    await render(
      <DeliverySection
        selectedAddress={supportedAddress}
        onLogisticChange={onLogisticChange}
      />,
    );

    // State auto-defaults to the address' supported state.
    await screen.findByText('Lagos');

    await fireEvent.press(await screen.findByRole('button', { name: 'Area' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Ikeja' }));

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Delivery service' }),
    );
    await fireEvent.press(screen.getByRole('radio', { name: /Kikae Logistics/ }));
    expect(onLogisticChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ area_id: 10 }),
    );

    // Change the parent state → children reset.
    await fireEvent.press(screen.getByRole('button', { name: 'State' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Edo' }));

    expect(onLogisticChange).toHaveBeenLastCalledWith(null);
    expect(
      screen.queryByRole('button', { name: 'Delivery service' }),
    ).toBeNull();
  });
});
