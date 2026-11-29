export interface FaqItem {
  question: string;
  answer: string;
}

/**
 * Static FAQ content (no backend endpoint exists). Kept accurate to the actual
 * product: Paystack card/bank-transfer/USSD payments (no PayPal, no commission
 * claim), order tracking via "My orders", and the 7-day return window from the
 * Terms. Text lives in a typed data file so it can move server-side later.
 */
export const faqs: readonly FaqItem[] = [
  {
    question: 'How do I create an account?',
    answer:
      "Tap 'Sign up' on the login screen and fill in your details to create a new account.",
  },
  {
    question: 'How do I reset my password?',
    answer:
      "Open the login screen, tap 'Forgot password', and follow the prompts to reset it.",
  },
  {
    question: 'What payment methods do you accept?',
    answer:
      'We accept card payments, bank transfer and USSD through Paystack.',
  },
  {
    question: 'How do I track my order?',
    answer:
      "Go to 'My orders' in your profile to see your order status and updates.",
  },
  {
    question: 'How do I register as a vendor?',
    answer:
      "Create an account, then create your store from the vendor section and follow the prompts.",
  },
  {
    question: 'Can I return an item?',
    answer:
      'You can request a return within 7 days of receiving an item, provided it is unused and in its original condition.',
  },
];
