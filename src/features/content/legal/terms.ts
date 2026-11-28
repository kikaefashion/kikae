import type { LegalDocumentData } from './types';

/**
 * LEGAL REVIEW REQUIRED — text copied verbatim from the old app's
 * `src/components/TermsAndConditions.tsx` (never paraphrased).
 */
export const terms: LegalDocumentData = {
  title: 'KIKAE APP TERMS AND CONDITIONS',
  blocks: [
    {
      kind: 'paragraph',
      text: 'Welcome to Kikae! These Terms and Conditions ("Terms") govern your use of the Kikae platform ("Platform"), which is owned and operated by Kikae App Ltd ("Company"). By using the Platform, you agree to be bound by these Terms. By accepting, you agree to our Terms and Conditions and mode of doing business.',
    },
    { kind: 'heading', level: 2, text: '1. Acceptance of Terms' },
    {
      kind: 'paragraph',
      text: 'By accessing or using the Platform, you confirm that you are at least 18 years old or have the legal capacity to enter into a binding agreement. If you are under 18, you may only use the Platform under the supervision of a parent or legal guardian who agrees to these Terms.',
    },
    { kind: 'heading', level: 2, text: '2. Platform Services' },
    {
      kind: 'paragraph',
      text: 'Kikae facilitates a connection between vendors and buyers in the fashion and beauty industries. We do not own or hold inventory and act solely as an intermediary for transactions. Users must independently verify product quality, authenticity, and compliance with regulatory standards.',
    },
    { kind: 'heading', level: 2, text: '3. Return and Refund Policy' },
    { kind: 'heading', level: 3, text: '3.1 Eligible Returns' },
    {
      kind: 'paragraph',
      text: 'Buyers may request a return within 7 days of receiving an item, provided it meets the following conditions:',
    },
    {
      kind: 'list',
      ordered: false,
      items: [
        'The item is unused, unworn, and in its original condition.',
        'Tags, labels, and packaging remain intact.',
        'The item is not listed as non-returnable.',
      ],
    },
    { kind: 'heading', level: 3, text: '3.2 Non-Returnable Items' },
    {
      kind: 'paragraph',
      text: 'The following items cannot be returned:',
    },
    {
      kind: 'list',
      ordered: false,
      items: [
        'Personal care products such as beauty and makeup items unless defective.',
        'Free items from the "Freebies" section.',
        'Items marked as "Final Sale."',
      ],
    },
    { kind: 'heading', level: 3, text: '3.3 Refunds' },
    {
      kind: 'paragraph',
      text: 'Refunds are processed within 7 business days of receiving the returned item and confirming eligibility. Refunds align with Paystack\'s refund standards and will be issued via the original payment method.',
    },
    { kind: 'heading', level: 3, text: '3.4 Dispute Resolution for Returns' },
    {
      kind: 'paragraph',
      text: 'In case of disputes regarding returns or refunds, Kikae will mediate and provide a resolution based on evidence submitted by both parties. The decision will be final and binding.',
    },
    { kind: 'heading', level: 2, text: '4. Cancellation Policies' },
    { kind: 'heading', level: 3, text: '4.1 For Makeup Artist Services' },
    { kind: 'heading', level: 4, text: 'Client Cancellation Policy' },
    {
      kind: 'list',
      ordered: false,
      items: [
        'Up to 48 Hours Before Appointment: Full refund to the client; no payment to the makeup artist.',
        'Between 48 and 24 Hours Before Appointment: 50% refund to the client; 50% paid to the makeup artist.',
        'Less Than 24 Hours Before Appointment: 25% refund to the client; 75% paid to the makeup artist.',
      ],
    },
    { kind: 'heading', level: 4, text: 'No-Show Policy' },
    {
      kind: 'paragraph',
      text: 'If a client fails to show up or is unreachable, no refund will be issued, and the makeup artist will receive the full payment.',
    },
    { kind: 'heading', level: 4, text: 'Makeup Artist Cancellation Policy' },
    {
      kind: 'list',
      ordered: false,
      items: [
        'Up to 48 Hours Before Appointment: Full refund to the client; no penalty to the makeup artist.',
        'Between 48 and 24 Hours Before Appointment: Makeup artist pays a 20% fee of the service cost to Kikae.',
        'Less Than 24 Hours Before Appointment: Makeup artist pays a 50% fee of the service cost to Kikae.',
        'No-Show by Makeup Artist: Refund issued to the client, and makeup artist pays 75% of the service fee to Kikae. Repeat offenses may result in account suspension.',
      ],
    },
    { kind: 'heading', level: 4, text: 'Extenuating Circumstances' },
    {
      kind: 'paragraph',
      text: 'Appeals for waiving penalties can be made in cases of emergencies. Proof must be provided, and Kikae will review on a case-by-case basis.',
    },
    { kind: 'heading', level: 4, text: 'Communication and Reminders' },
    {
      kind: 'paragraph',
      text: 'Automated reminders will be sent to both parties before appointments to minimize cancellations.',
    },
    { kind: 'heading', level: 2, text: '5. Freebies Feature' },
    { kind: 'heading', level: 3, text: '5.1 Terms of Use' },
    {
      kind: 'list',
      ordered: false,
      items: [
        'Items listed as free on the "Freebies" section are provided "as-is." Kikae does not guarantee the quality, condition, or functionality of these items.',
        'Users accept full responsibility for any issues arising from accepting or using free items.',
      ],
    },
    { kind: 'heading', level: 3, text: '5.2 Prohibited Activities' },
    {
      kind: 'paragraph',
      text: 'Selling or reselling items obtained from the "Freebies" section is strictly prohibited. Violation may result in account suspension.',
    },
    { kind: 'heading', level: 2, text: '6. Vendor Payments' },
    {
      kind: 'paragraph',
      text: 'Funds from purchases are held for 7 days before being made available for vendor cashouts. This holding period allows for dispute resolution and return processing.',
    },
    { kind: 'heading', level: 2, text: '7. Regulatory Compliance' },
    { kind: 'heading', level: 3, text: '7.1 Product Compliance' },
    {
      kind: 'paragraph',
      text: 'Vendors must ensure that all beauty and personal care products comply with NAFDAC regulations and are not counterfeit. Non-compliance may result in account suspension or legal action.',
    },
    { kind: 'heading', level: 3, text: '7.2 Verification' },
    {
      kind: 'paragraph',
      text: 'Kikae reserves the right to request proof of product authenticity or regulatory compliance at any time.',
    },
    { kind: 'heading', level: 2, text: '8. Dispute Resolution Process' },
    { kind: 'heading', level: 3, text: '8.1 General' },
    {
      kind: 'paragraph',
      text: 'Kikae serves as a mediator for disputes between buyers, vendors, and service providers. Users agree to abide by Kikae\'s final decision.',
    },
    { kind: 'heading', level: 3, text: '8.2 Evidence Submission' },
    {
      kind: 'paragraph',
      text: 'Both parties must submit relevant evidence within 48 hours of a dispute initiation.',
    },
    { kind: 'heading', level: 3, text: '8.3 Resolution Timeline' },
    {
      kind: 'paragraph',
      text: 'Disputes will be resolved within 7 business days, except in complex cases requiring additional investigation.',
    },
    { kind: 'heading', level: 2, text: '9. Liability' },
    {
      kind: 'paragraph',
      text: 'Kikae is not liable for:',
    },
    {
      kind: 'list',
      ordered: false,
      items: [
        'Issues arising from direct transactions between users.',
        'Product defects or non-compliance by vendors.',
        'Service-related disputes involving makeup artists and clients.',
      ],
    },
    { kind: 'heading', level: 2, text: '10. Updates to Terms' },
    {
      kind: 'paragraph',
      text: 'Kikae reserves the right to update these Terms at any time. Users will be notified of significant changes through the Platform or via email.',
    },
    { kind: 'heading', level: 2, text: '11. Contact Us' },
    {
      kind: 'paragraph',
      text: 'For questions or concerns about these Terms, please contact our support team at support@kikae.com.',
    },
    {
      kind: 'paragraph',
      text: 'By using the Kikae platform, you agree to these Terms and Conditions.',
    },
  ],
};
