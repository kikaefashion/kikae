import { capabilities } from '../capabilities';

describe('capabilities', () => {
  it('flags every unsupported backend capability as false', () => {
    expect(capabilities).toEqual({
      canUnlike: false,
      hasPagination: false,
      canResizeImages: false,
      hasConversationList: false,
      googleSignIn: false,
      cartEnabled: true,
      customSizeEnabled: false,
      customOrdersEnabled: false,
      storeRunwayEnabled: true,
      vendorToolsEnabled: false,
      wishlistEnabled: false,
    });
  });
});
