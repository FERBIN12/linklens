// Synthetic example messages. Every domain is made up (mostly the reserved .example / .test endings).
export const EXAMPLES = [
  { title: 'Package held (text message)', text: 'USPS: Your package is on hold due to an incomplete address. Update within 12 hours or it will be returned: https://usps.com.parcel-redelivery.example/update?id=US9514' },
  { title: 'Bank "unusual sign-in" email (HTML)', text: '<p>We noticed an unusual sign-in to your account.</p>\n<p><a href="http://secure-banking-review.example/login">https://www.chase.com/verify</a></p>\n<p>If this was not you, verify within 24 hours.</p>' },
  { title: 'Look-alike letters', text: 'Your Apple ID was locked. Unlock it at https://xn--pple-43d.com/id/unlock or call support.' },
  { title: 'Hidden "@" and number address', text: 'PayPal: a payment of $499.00 is pending. Cancel here: http://www.paypal.com@198.51.100.7/cancel' },
  { title: 'Link hidden inside another link', text: 'Your Netflix payment failed. Update billing: https://www.google.com/url?q=https%3A%2F%2Fnetf1ix-billing.example%2Fupdate' },
  { title: 'Shortened link + app download', text: 'Hi Grandma, it is me, I lost my phone. Install this app so we can chat: https://tinyurl.com/new-chat-app or parcel-tracker.example/ChatApp.apk' },
  { title: 'Normal message (for comparison)', text: 'Hi! The class notes are on the course page: https://www.wikipedia.org/ and the meeting link is https://docs.google.com/document/d/1example/edit' },
];
