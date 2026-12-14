import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isEventUpcoming,
  getEventDateBadge,
  parseEventTimeTo24h,
  buildFullCalendarIcs,
  getOutlookCalendarUrl,
  getGoogleCalendarUrl,
  CUNY_SPS_CALENDAR_LINKS,
  formatEventLocationLabel,
  validateAndNormalizeEventInput
} from '../src/utils/schoolCalendarSync.ts';
import type { DiscoveryEvent } from '../src/data/clubDiscoveryData.ts';
import { campusTimeMs } from '../src/utils/calendarDates.ts';

const mockEvent: DiscoveryEvent = {
  eventId: 'evt-test-ai-meeting',
  clubId: 'club-ai',
  clubName: 'Artificial Intelligence Club',
  title: 'AI Prompt Engineering Workshop',
  description: 'Hands-on walk-through of prompt optimization and agent orchestration for CUNY SPS students.',
  date: '2026-11-25',
  time: '7:30 PM',
  format: 'Virtual',
  location: 'Zoom (Virtual)',
  url: 'https://openlab.sps.cuny.edu/events/event/ai-club-meeting-4/'
};

test('11:59 PM Rollover: Events roll off automatically when date advances past 11:59 PM', () => {
  // On November 25, 2026: Event on 2026-11-25 is upcoming
  assert.equal(isEventUpcoming(mockEvent, '2026-11-25'), true, 'Event must be upcoming on the day of the event');

  // When time passes 11:59 PM into midnight (November 26, 2026): Event on 2026-11-25 has passed
  assert.equal(isEventUpcoming(mockEvent, '2026-11-26'), false, 'Event must roll off once time passes 11:59 PM');

  // Earlier events have already rolled off
  const pastEvent: DiscoveryEvent = { ...mockEvent, date: '2026-11-24' };
  assert.equal(isEventUpcoming(pastEvent, '2026-11-25'), false, 'Past event must be marked as not upcoming');

  // Future events remain upcoming
  const futureEvent: DiscoveryEvent = { ...mockEvent, date: '2026-12-01' };
  assert.equal(isEventUpcoming(futureEvent, '2026-11-25'), true, 'December event must remain upcoming');
});

test('Dynamic date badges reflect Today, Tomorrow, and Passed states', () => {
  const todayBadge = getEventDateBadge(mockEvent, '2026-11-25');
  assert.equal(todayBadge.label, 'Today');
  assert.equal(todayBadge.isUpcoming, true);

  const tomorrowEvent: DiscoveryEvent = { ...mockEvent, date: '2026-11-26' };
  const tomorrowBadge = getEventDateBadge(tomorrowEvent, '2026-11-25');
  assert.equal(tomorrowBadge.label, 'Tomorrow');
  assert.equal(tomorrowBadge.isUpcoming, true);

  const pastBadge = getEventDateBadge(mockEvent, '2026-11-26');
  assert.match(pastBadge.label, /Passed/i);
  assert.equal(pastBadge.isUpcoming, false);
});

test('Direct School Calendar Connection: Generates valid RFC-5545 iCalendar feed (.ics)', () => {
  const ics = buildFullCalendarIcs([mockEvent]);
  assert.match(ics, /^BEGIN:VCALENDAR/m, 'Must start with BEGIN:VCALENDAR');
  assert.match(ics, /VERSION:2\.0/m, 'Must specify iCalendar VERSION:2.0');
  assert.match(ics, /X-WR-TIMEZONE:America\/New_York/m, 'Must specify campus timezone America/New_York');
  assert.match(ics, /BEGIN:VEVENT/m, 'Must contain VEVENT block');
  assert.match(ics, /SUMMARY:\[Artificial Intelligence Club\] AI Prompt Engineering Workshop/m, 'Must include club name and title');
  assert.match(ics, /LOCATION:Zoom \(Virtual\)/m, 'Must include location');
  assert.match(ics, /DTSTART;TZID=America\/New_York:20261125T193000/m, 'Must format 7:30 PM start in New York time');
  assert.match(ics, /END:VEVENT/m, 'Must close VEVENT block');
  assert.match(ics, /END:VCALENDAR/m, 'Must close VCALENDAR block');
});

test('Direct School Calendar Connection: Generates CUNY SPS Outlook (@spsmail.cuny.edu) deep link', () => {
  const outlookUrl = getOutlookCalendarUrl(mockEvent);
  assert.match(outlookUrl, /^https:\/\/outlook\.office\.com\/calendar\/0\/deeplink\/compose/);
  assert.match(outlookUrl, /subject=%5BArtificial\+Intelligence\+Club%5D\+AI\+Prompt\+Engineering\+Workshop/);
  assert.match(outlookUrl, /location=Zoom\+%28Virtual%29/);
  // 2026-11-25 7:30 PM EST = 2026-11-26T00:30:00Z
  assert.match(outlookUrl, /startdt=2026-11-26T00%3A30%3A00Z/);
  assert.match(outlookUrl, /enddt=2026-11-26T01%3A30%3A00Z/);

  // F-01 regression: 6:00 PM Dec 1 EST -> 23:00Z to Dec 2 00:00Z
  const dec6pm: DiscoveryEvent = { ...mockEvent, date: '2026-12-01', time: '6:00 PM' };
  const decUrl = getOutlookCalendarUrl(dec6pm);
  assert.match(decUrl, /startdt=2026-12-01T23%3A00%3A00Z/);
  assert.match(decUrl, /enddt=2026-12-02T00%3A00%3A00Z/);

  // Daylight Saving Time (July = EDT, UTC-4): 6:00 PM EDT -> 22:00Z
  const summerEvt: DiscoveryEvent = { ...mockEvent, date: '2026-07-15', time: '6:00 PM' };
  const summerUrl = getOutlookCalendarUrl(summerEvt);
  assert.match(summerUrl, /startdt=2026-07-15T22%3A00%3A00Z/);
});

test('Direct School Calendar Connection: Generates Google Calendar Web compose URL', () => {
  const googleUrl = getGoogleCalendarUrl(mockEvent);
  assert.match(googleUrl, /^https:\/\/calendar\.google\.com\/calendar\/render/);
  assert.match(googleUrl, /action=TEMPLATE/);
  assert.match(googleUrl, /Artificial%20Intelligence%20Club/);
  assert.match(googleUrl, /ctz=America%2FNew_York/);
  assert.match(googleUrl, /dates=20261125T193000\/20261125T203000/);

  // F-01 regression: 6:00 PM Dec 1 -> 18:00 to 19:00 same day; 11:30 PM -> wraps to next day 00:30
  const dec6pm: DiscoveryEvent = { ...mockEvent, date: '2026-12-01', time: '6:00 PM' };
  assert.match(getGoogleCalendarUrl(dec6pm), /dates=20261201T180000\/20261201T190000/);

  const lateEvt: DiscoveryEvent = { ...mockEvent, date: '2026-12-01', time: '11:30 PM' };
  assert.match(getGoogleCalendarUrl(lateEvt), /dates=20261201T233000\/20261202T003000/);
});

test('Direct School Calendar Links: Official CUNY SPS OpenLab and Student Life portals', () => {
  assert.match(CUNY_SPS_CALENDAR_LINKS.openlabStudentLife, /openlab\.sps\.cuny\.edu\/groups\/cuny-sps-student-life\/events\//);
  assert.match(CUNY_SPS_CALENDAR_LINKS.officialNewsEvents, /sps\.cuny\.edu\/news-events\/events/);
  assert.match(CUNY_SPS_CALENDAR_LINKS.academicCalendar, /sps\.cuny\.edu\/academics\/academic-calendar/);
});

test('Location display formatting avoids "Virtual (Zoom (Virtual))" and form validation normalizes times/dates', () => {
  assert.equal(formatEventLocationLabel('Virtual', 'Zoom (Virtual)'), 'Zoom');
  assert.equal(formatEventLocationLabel('Hybrid', 'CUNY SPS Campus + Zoom (Hybrid)'), 'CUNY SPS Campus + Zoom');
  assert.equal(formatEventLocationLabel('In-Person', 'Zoom (Virtual)'), 'CUNY SPS Campus (119 W 31st St, Room TBD)');

  // Short "7 PM" should parse as 19:00, not fall back to 18:00
  const shortTimeUrl = getGoogleCalendarUrl({ ...mockEvent, date: '2026-12-10', time: '7 PM' });
  assert.match(shortTimeUrl, /dates=20261210T190000\/20261210T200000/);

  const valid = validateAndNormalizeEventInput({
    title: '  AI Club Showcase  ',
    date: '2026-12-10',
    time: '7 pm',
    format: 'Virtual',
    location: 'Zoom (Virtual)',
    url: 'https://openlab.sps.cuny.edu/ai-club/',
    clubName: 'Artificial Intelligence Club',
    minDate: '2026-12-03',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.title, 'AI Club Showcase');
    assert.equal(valid.data.time, '7:00 PM');
  }

  const pastDate = validateAndNormalizeEventInput({
    title: 'Old Event',
    date: '2026-12-01',
    time: '7:00 PM',
    format: 'Virtual',
    location: 'Zoom (Virtual)',
    clubName: 'Artificial Intelligence Club',
    minDate: '2026-12-03',
  });
  assert.equal(pastDate.ok, false);

  const badTime = validateAndNormalizeEventInput({
    title: 'Bad Time Event',
    date: '2026-12-10',
    time: '25:99',
    format: 'Virtual',
    location: 'Zoom (Virtual)',
    clubName: 'Artificial Intelligence Club',
  });
  assert.equal(badTime.ok, false);

  const badUrl = validateAndNormalizeEventInput({
    title: 'Bad Link Event',
    date: '2026-12-10',
    time: '7:00 PM',
    format: 'Virtual',
    location: 'Zoom (Virtual)',
    url: 'javascript:alert(1)',
    clubName: 'Artificial Intelligence Club',
  });
  assert.equal(badUrl.ok, false);
});

test('Same-day time rollover: events expire 1 hour after start time in New York time', () => {
  const ev: DiscoveryEvent = { ...mockEvent, date: '2026-12-13', time: '6:00 PM' };
  assert.equal(isEventUpcoming(ev, '2026-12-13', campusTimeMs('2026-12-13', '18:30')), true);
  assert.equal(isEventUpcoming(ev, '2026-12-13', campusTimeMs('2026-12-13', '19:01')), false);
  assert.equal(isEventUpcoming(ev, '2026-12-13'), true);

  assert.equal(parseEventTimeTo24h('7:00 PM'), '19:00');
  assert.equal(parseEventTimeTo24h('12:15 AM'), '00:15');
  assert.equal(parseEventTimeTo24h('12:00 PM'), '12:00');
});
