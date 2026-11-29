import * as ImagePicker from 'expo-image-picker';

import { pickImage } from '../picker';

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

const requestCamera = ImagePicker.requestCameraPermissionsAsync as jest.Mock;
const requestLibrary =
  ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock;
const launchCamera = ImagePicker.launchCameraAsync as jest.Mock;
const launchLibrary = ImagePicker.launchImageLibraryAsync as jest.Mock;

describe('pickImage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns permission-denied when camera access is off', async () => {
    requestCamera.mockResolvedValue({ granted: false, accessPrivileges: 'none' });
    const result = await pickImage('camera');
    expect(result).toMatchObject({
      status: 'error',
      error: { kind: 'permission-denied' },
    });
    expect(launchCamera).not.toHaveBeenCalled();
  });

  it('returns permission-denied when the library is denied', async () => {
    requestLibrary.mockResolvedValue({ granted: false, accessPrivileges: 'none' });
    const result = await pickImage('library');
    expect(result.status).toBe('error');
  });

  it('opens the camera and returns the picked asset', async () => {
    requestCamera.mockResolvedValue({ granted: true });
    launchCamera.mockResolvedValue({
      canceled: false,
      assets: [
        {
          uri: 'file:///tmp/photo.jpg',
          width: 3000,
          height: 2000,
          mimeType: 'image/jpeg',
          fileSize: 2000000,
          fileName: 'photo.jpg',
        },
      ],
    });
    const result = await pickImage('camera');
    expect(launchCamera).toHaveBeenCalledWith(
      expect.objectContaining({ mediaTypes: ['images'] }),
    );
    expect(result).toMatchObject({
      status: 'picked',
      image: { uri: 'file:///tmp/photo.jpg' },
    });
  });

  it('opens the library and returns the picked asset', async () => {
    requestLibrary.mockResolvedValue({ granted: true });
    launchLibrary.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///tmp/lib.jpg', width: 100, height: 100 }],
    });
    const result = await pickImage('library');
    expect(launchLibrary).toHaveBeenCalled();
    expect(result.status).toBe('picked');
  });

  it('treats iOS limited access as allowed', async () => {
    requestLibrary.mockResolvedValue({ granted: true, accessPrivileges: 'limited' });
    launchLibrary.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///tmp/lib.jpg', width: 100, height: 100 }],
    });
    const result = await pickImage('library');
    expect(result.status).toBe('picked');
  });

  it('treats a cancelled picker as cancelled, not an error', async () => {
    requestLibrary.mockResolvedValue({ granted: true });
    launchLibrary.mockResolvedValue({ canceled: true, assets: null });
    const result = await pickImage('library');
    expect(result).toEqual({ status: 'cancelled' });
  });
});
