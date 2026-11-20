import { http, HttpResponse } from 'msw';

import {
  fetchAreas,
  fetchLogistics,
  fetchLogisticStates,
} from '../endpoints/delivery';
import { API_URL } from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';

describe('delivery endpoints', () => {
  it('parses the logistic states list', async () => {
    server.use(
      http.get(`${API_URL}/uniqueLogisticState`, () =>
        HttpResponse.json({
          message: 'ok',
          states: [{ id: 25, name: 'Lagos' }],
        }),
      ),
    );

    await expect(fetchLogisticStates()).resolves.toEqual([
      { id: 25, name: 'Lagos' },
    ]);
  });

  it('parses the areas list', async () => {
    server.use(
      http.post(`${API_URL}/uniqueLogisticStateArea`, () =>
        HttpResponse.json({ message: 'ok', areas: ['Ikeja', 'Kubwa'] }),
      ),
    );

    await expect(fetchAreas(25)).resolves.toEqual(['Ikeja', 'Kubwa']);
  });

  it('parses logistics and coerces cost to a number', async () => {
    server.use(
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
              cost: '2000',
              extra_pickup_increment: 500,
            },
          ],
        }),
      ),
    );

    await expect(fetchLogistics(25, 'Ikeja')).resolves.toEqual([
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
    ]);
  });
});
