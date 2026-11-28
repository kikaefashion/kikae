import { http, HttpResponse } from 'msw';

import { API_URL } from './handlers';

/**
 * Account endpoint handlers (`/adminUpdateUser`, `/changePassword`,
 * `/deleteUserAccount`, `/uploadFile`). The success payloads are typed against
 * the sanitized account schemas; `adminUpdateUserSuccess` deliberately embeds
 * the private `code`/`email_verification_code` so the privacy test can prove
 * they never reach state.
 */
export const adminUpdateUserSuccess = http.post(
  `${API_URL}/adminUpdateUser`,
  () =>
    HttpResponse.json({
      status: true,
      message: 'ok',
      data: {
        id: 1,
        fname: 'Ada',
        lname: 'Okafor',
        phone: '234,8000000000',
        dob: '1990-05-20',
        profilePic: 'profile-pic/avatar.jpg',
        code: '123456',
        email_verification_code: '654321',
      },
    }),
);

export const adminUpdateUserFailure = http.post(
  `${API_URL}/adminUpdateUser`,
  () => HttpResponse.json({ status: false, message: 'failed' }),
);

export const changePasswordSuccess = http.post(
  `${API_URL}/changePassword`,
  () => HttpResponse.json({ status: true, message: 'Password changed.' }),
);

export const changePasswordFailure = http.post(
  `${API_URL}/changePassword`,
  () => HttpResponse.json({ status: false, message: 'Current password is wrong.' }),
);

export const deleteAccountSuccess = http.post(
  `${API_URL}/deleteUserAccount`,
  () => HttpResponse.json({ status: true, message: 'ok' }),
);

export const deleteAccountFailure = http.post(
  `${API_URL}/deleteUserAccount`,
  () => HttpResponse.json({ status: false, message: 'failed' }),
);

export const uploadFileSuccess = http.post(`${API_URL}/uploadFile`, () =>
  HttpResponse.json({
    status: true,
    message: 'ok',
    data: 'profile-pic/avatar.jpg',
  }),
);
