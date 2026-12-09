export default {
  title: 'Student card & offers',
  new: 'New',
  saved: 'Saved',
  until: 'Until {date}',
  usedOf: '{used} of {limit} used',

  category: { cinema: 'Cinema', food: 'Restaurants', books: 'Books & stationery', sports: 'Sports', tech: 'Tech', transport: 'Transport' },

  card: {
    open: 'Show the student card',
    kind: 'Student card',
    id: 'Student ID',
    validThrough: 'Valid through',
    validLine: 'valid through {date}',
    qrLabel: 'Student card code',
    sheetTitle: 'Your student card',
    sheetHint: 'Show this at the counter. Staff scan it to check that the card is yours and still valid.',
    staysWithYou: 'One ID for the whole way: the same number stays with you from school to university.',
  },

  offers: {
    title: 'Partner offers',
    hint: 'Show your card, get the student price. Open an offer to see how it works.',
    hintNew_one: '{count} new offer since your last visit.',
    hintNew_other: '{count} new offers since your last visit.',
    emptyTitle: 'No offers in this category yet',
    emptyBody: 'The pilot starts small. Suggest a partner you would like to see here.',
    emptySavedTitle: 'No saved offers yet',
    emptySavedBody: 'Tap the bookmark on an offer to keep it here for later.',
    showAll: 'Show all offers',
  },

  recent: { title: 'Recently used' },

  offer: {
    missingTitle: 'Offer not found',
    missingBody: 'This offer has ended or was removed by the partner.',
    backToOffers: 'All offers',
    save: 'Save offer',
    unsave: 'Remove from saved',
    savedToast: 'Saved for later',
    unsavedToast: 'Removed from saved',
    validUntil: 'Valid until',
    thisMonth: 'This month',
    terms: 'Terms',
    limitTerm_one: 'Once a month per student.',
    limitTerm_other: 'Up to {count} times a month per student.',
    branches: 'Where',
    use: 'Use offer',
    showCode: 'Show my code',
    limitReached: 'Monthly limit reached',
    limitBody: 'You can use this offer again from {date}.',
  },

  use: {
    title: 'Use this offer now?',
    body: 'You get a one-time code that works for {n} minutes, so make it when you are at the counter. It counts as one of your {limit} uses this month ({left} left).',
    confirm: 'Get my code',
    later: 'Not yet',
  },

  code: {
    title: 'Show this at the counter',
    qrLabel: 'One-time offer code',
    hint: 'The cashier scans the code or types it in. It works once, for {n} minutes.',
    expired: 'Code expired',
    expiredHint: 'This code has run out. Make a new one when you are at the counter.',
    activeTitle: 'Your code is active',
    activeBody: '{time} left to show it at the counter.',
  },

  suggest: {
    section: 'Missing a place you like?',
    title: 'Suggest a partner',
    subtitle: 'The school shows the most asked-for places to the programme team',
    rowHint: 'A café, a bookshop, a gym near you',
    name: 'Name of the place',
    namePlaceholder: 'e.g. the bakery next to Gate 2',
    nameError: 'Write the name of the place',
    category: 'Category',
    note: 'Why should it join?',
    notePlaceholder: 'Half the class goes there after school…',
    send: 'Send suggestion',
    sent: 'Thank you — your suggestion was sent',
    sentWhen: 'sent {when}',
    remove: 'Remove suggestion',
  },

  pilot: {
    badge: 'Pilot',
    title: 'A pilot programme',
    body: 'Partner offers are being tried this term with a small group of local partners. Offers, partners and limits can change while the school tests the idea.',
    offerNote: 'Part of the student offers pilot. The partner can end an offer early; the date above is the latest it runs.',
  },

  summary: {
    offers_one: '{count} student offer',
    offers_other: '{count} student offers',
    new_one: '{count} new',
    new_other: '{count} new',
  },
};
