export default {
  title: 'Travel',
  parentNote: 'Signs the consent form and pays the fee in the parent portal. No seat is confirmed without that.',

  today: 'today',
  tomorrow: 'tomorrow',
  inDays_one: 'in {count} day',
  inDays_other: 'in {count} days',
  free: 'Free',
  abroad: 'Abroad',
  seatsLeft_one: '{count} seat left',
  seatsLeft_other: '{count} seats left',
  registerBy: 'Register by {day}',
  alsoBooked: 'Also booked',

  status: { confirmed: 'Confirmed', open: 'Open', attended: 'Attended', full: 'Full', closed: 'Registration closed' },

  next: {
    label: 'Your next trip',
    daysLeft_one: 'day to go',
    daysLeft_other: 'days to go',
    signedPaid: 'Consent signed · fee paid',
    signed: 'Consent signed',
    passportMissing: 'Passport copy still to upload',
    toPack_one: '{count} thing still to pack',
    toPack_other: '{count} things still to pack',
    ready: 'Bag packed — you are ready',
    uploadPassport: 'Upload passport copy',
    continuePacking: 'Continue packing',
    open: 'Open my trip',
  },

  none: {
    title: 'No trip booked yet',
    body: 'Pick a trip below and ask to join. {name} signs the consent form and pays in the parent portal, then your seat is confirmed.',
  },
  open: {
    title: 'Open for registration',
    emptyTitle: 'No trips to join right now',
    emptyBody: 'New school trips appear here as soon as registration opens.',
  },
  past: {
    title: 'Past trips',
    empty: 'Trips you have been on appear here, and you can rate each one.',
  },

  trip: {
    missingTitle: 'Trip not found',
    missingBody: 'This trip is no longer in the school programme.',
    backToTrips: 'All trips',
    dates: 'Dates',
    cost: 'Cost',
    seats: 'Seats',
    seatsValue: '{left} left of {total}',
    deadline: 'Register by',
    itinerary: 'Itinerary',
    day: 'Day {n}',
    meeting: 'Meeting point',
    teachers: 'Supervising teachers',
    leader: 'Trip leader',
    includes: 'Cost and what it covers',
    costLine: '{amount} per student',
    freeLine: 'Free — the school covers this trip',
    bring: 'What to bring',
  },

  join: {
    action: 'Request to join',
    full: 'Trip is full',
    closed: 'Registration closed',
    title: 'Request to join',
    step1: 'The consent form goes to {name} in the parent portal.',
    step2Paid: 'The form is signed and the {amount} fee is paid there.',
    step2Free: 'The form is signed there. This trip is free, so there is nothing to pay.',
    step3: 'Your seat is confirmed and the packing list opens here.',
    passportNote: 'This trip is abroad: after it is confirmed you upload a copy of your passport here.',
    send: 'Send to {name}',
    sent: 'Sent to {name}',
  },

  mine: {
    title: 'Your place on this trip',
    consent: 'Consent form signed by {name}',
    paid: 'Fee paid · {amount}',
    noFee: 'No fee for this trip',
  },

  pack: {
    title: 'Packing list',
    done: 'Everything is packed',
    count: '{done} of {total}',
  },

  docs: {
    title: 'Documents',
    passport: 'Passport copy',
    needed: 'Needed',
    uploaded: 'Uploaded',
    passportHint: 'The photo page, clear and uncut. {name} and the trip leader can see it; nobody else can.',
    consentTitle: 'Signed consent form',
    student: 'Student',
    studentId: 'Student ID',
    signedBy: 'Signed by',
    signedByValue: '{name} · {relation}',
    signedOn: 'Signed',
    fee: 'Trip fee',
    feePaid: '{amount} paid',
    consentNote: 'The signed form is kept in the parent portal and with the trip leader. Bring nothing on paper.',
  },

  contact: {
    call: 'Call {name}',
    hint: 'The trip leader’s number is for the day of the trip and for emergencies.',
    sheetHint: 'Use this number on the day of the trip or in an emergency. Your parent has it too.',
    copy: 'Copy number',
    copyFailed: 'Could not copy the number',
  },

  withdraw: {
    action: 'Withdraw from this trip',
    title: 'Withdraw from this trip?',
    bodyPaid: 'Your seat goes to the next student on the list. The {amount} fee is refunded to {name}, who is told right away.',
    bodyFree: 'Your seat goes to the next student on the list. {name} is told right away.',
    confirm: 'Withdraw',
    done: 'You are off the trip list',
  },

  rating: {
    title: 'Rate this trip',
    ask: 'How was it? Your rating helps the school plan the next one.',
    thanks: 'Thank you — you can change your rating any time.',
    saved: 'Rating saved',
    value: '{n} out of 5',
    rateIt: 'Rate it',
  },

  // what the parent portal receives
  parentAsk: {
    paid: 'Consent and {amount} fee · {trip}',
    free: 'Consent form · {trip}',
    detail: 'School trip to {place}. Sign the consent form to confirm the seat.',
  },
  parentEvent: {
    withdrewPaid: 'Was told you withdrew from {trip} · {amount} refunded',
    withdrewFree: 'Was told you withdrew from {trip}',
    passport: 'Can see the passport copy you uploaded for {trip}',
  },

  summary: {
    open_one: '{count} trip open to join',
    open_other: '{count} trips open to join',
    none: 'No trips open right now',
  },
};
