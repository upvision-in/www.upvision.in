// =====================================================================================================
// Public holidays: where they come from
// -----------------------------------------------------------------------------------------------------
// WHAT: Since Harmony went live, the holidays shown on this website are read from Harmony, UpVision's
//       HR app, which is where administrators maintain them:
//         GET https://api.harmony.upvision.in/api/public-holidays?pageSize=1000   (no sign-in needed)
//       Harmony allows only this website (www.upvision.in and upvision.in) to read that list from a browser.
//
// WHY:  One place to maintain holidays. Before, every year's list had to be typed in here as well as in
//       Harmony, and the two could drift apart.
//
// HOW:  1. This file starts loading Harmony's list as soon as it is included (loadHolidaysFromHarmony).
//       2. Pages that show holidays start through whenHolidaysReady(fn): fn runs once the page is ready
//          AND Harmony has answered (or failed, or taken longer than HARMONY_TIMEOUT_MS).
//       3. getHolidays() then returns Harmony's holidays, year by year. For any year Harmony has nothing
//          for, the built-in list below is used as before.
//
// IF HARMONY IS DOWN (or slow, or unreachable): the pages wait at most HARMONY_TIMEOUT_MS, then show
//       the built-in list below, exactly as before Harmony. A warning goes to the browser console only.
//       Visitors see no error.
//
// THE BUILT-IN LIST (getBuiltInHolidays, below) is the previous mechanism, kept on purpose as the
//       fallback. It no longer needs yearly updates: add new years in Harmony. To stop using Harmony,
//       set USE_HARMONY_HOLIDAYS to false.
// =====================================================================================================

var USE_HARMONY_HOLIDAYS = true;
var HARMONY_HOLIDAYS_URL = 'https://api.harmony.upvision.in/api/public-holidays?pageSize=1000';
var HARMONY_TIMEOUT_MS = 30000; // how long pages wait for Harmony before using the built-in list

// Harmony's holidays once loaded (same shape as the built-in list), or null when not loaded or not used.
var harmonyHolidays = null;

// The holidays every page uses: Harmony's for the years it has, the built-in list for the other years.
function getHolidays() {
  var builtIn = getBuiltInHolidays();
  if (!harmonyHolidays || harmonyHolidays.length === 0) {
    return builtIn;
  }
  var harmonyYears = {};
  harmonyHolidays.forEach(function (h) { harmonyYears[h.date.slice(0, 4)] = true; });
  return builtIn
    .filter(function (h) { return !harmonyYears[h.date.slice(0, 4)]; })
    .concat(harmonyHolidays)
    .sort(function (a, b) { return a.date.localeCompare(b.date); });
}

// Reads Harmony's list into harmonyHolidays. Always resolves (never rejects): on any problem the
// built-in list stays in use.
function loadHolidaysFromHarmony() {
  if (!USE_HARMONY_HOLIDAYS || typeof fetch !== 'function') {
    return Promise.resolve();
  }
  var controller = typeof AbortController === 'function' ? new AbortController() : null;
  var timer = setTimeout(function () { if (controller) controller.abort(); }, HARMONY_TIMEOUT_MS);
  var timeout = new Promise(function (resolve) { setTimeout(resolve, HARMONY_TIMEOUT_MS + 100); });
  var load = fetch(HARMONY_HOLIDAYS_URL, { signal: controller ? controller.signal : undefined, credentials: 'omit' })
    .then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(function (page) {
      var rows = (page && Array.isArray(page.data)) ? page.data : [];
      harmonyHolidays = rows
        .filter(function (h) { return h && typeof h.holidayOnDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(h.holidayOnDate) && h.name; })
        .map(function (h) {
          var holiday = { date: h.holidayOnDate, name: String(h.name) };
          if (h.description) holiday.description = String(h.description);
          // Only real https links: the list is shown as HTML.
          if (typeof h.wiki === 'string' && /^https:\/\//i.test(h.wiki)) holiday.wiki = h.wiki;
          return holiday;
        });
    })
    .catch(function (error) {
      harmonyHolidays = null;
      console.warn('Holidays: Harmony could not be reached (' + (error && error.message ? error.message : error) + '); using the built-in list.');
    })
    .then(function () { clearTimeout(timer); });
  return Promise.race([load, timeout]);
}

// Started once, as soon as this file is included.
var holidaysLoaded = loadHolidaysFromHarmony();

// Runs fn once the page is ready and the holidays are known (Harmony's, or the built-in list).
function whenHolidaysReady(fn) {
  var domReady = new Promise(function (resolve) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { resolve(); });
    } else {
      resolve();
    }
  });
  return Promise.all([holidaysLoaded, domReady]).then(function () { fn(); });
}

// The built-in list: the mechanism used before Harmony, kept as the fallback (see the top of this file).
function getBuiltInHolidays() {
  return [
    { date: '2024-01-14', name: 'Uttarayan',        description: 'Kite Flying Festival',       wiki: 'https://en.wikipedia.org/wiki/Uttarayana' },
    { date: '2024-01-26', name: 'Republic Day',                                                wiki: 'https://en.wikipedia.org/wiki/Republic_Day_(India)' },
    { date: '2024-03-25', name: 'Holi Dhuleti',     description: 'Festival of Colors',         wiki: 'https://en.wikipedia.org/wiki/Holi' },
    { date: '2024-08-15', name: 'Independence Day',                                            wiki: 'https://en.wikipedia.org/wiki/Independence_Day_(India)' },
    { date: '2024-08-19', name: 'Rakshabandhan',                                               wiki: 'https://en.wikipedia.org/wiki/Raksha_Bandhan' },
    { date: '2024-08-26', name: 'Janmashtami',                                                 wiki: 'https://en.wikipedia.org/wiki/Krishna_Janmashtami' },
    { date: '2024-10-12', name: 'Dusshera',                                                    wiki: 'https://en.wikipedia.org/wiki/Vijayadashami' },
    { date: '2024-10-31', name: 'Diwali',           description: 'Festival of Lights',         wiki: 'https://en.wikipedia.org/wiki/Diwali' },
    { date: '2024-11-02', name: 'New Year (India)',                                            wiki: 'https://en.wikipedia.org/wiki/Indian_New_Year%27s_days' },
    { date: '2024-11-03', name: 'Bhai Dooj',        description: 'Day after New Year (India)', wiki: 'https://en.wikipedia.org/wiki/Bhai_Dooj' },
    { date: '2025-01-14', name: 'Uttarayan',        description: 'Kite Flying Festival',       wiki: 'https://en.wikipedia.org/wiki/Uttarayana' },
    { date: '2025-01-26', name: 'Republic Day',                                                wiki: 'https://en.wikipedia.org/wiki/Republic_Day_(India)' },
    { date: '2025-03-14', name: 'Holi Dhuleti',     description: 'Festival of Colors',         wiki: 'https://en.wikipedia.org/wiki/Holi' },
    { date: '2025-08-09', name: 'Rakshabandhan',                                               wiki: 'https://en.wikipedia.org/wiki/Raksha_Bandhan' },
    { date: '2025-08-15', name: 'Independence Day',                                            wiki: 'https://en.wikipedia.org/wiki/Independence_Day_(India)' },
    { date: '2025-08-16', name: 'Janmashtami',                                                 wiki: 'https://en.wikipedia.org/wiki/Krishna_Janmashtami' },
    { date: '2025-10-02', name: 'Dusshera',                                                    wiki: 'https://en.wikipedia.org/wiki/Vijayadashami' },
    { date: '2025-10-20', name: 'Diwali',           description: 'Festival of Lights',         wiki: 'https://en.wikipedia.org/wiki/Diwali' },
    { date: '2025-10-22', name: 'New Year (India)',                                            wiki: 'https://en.wikipedia.org/wiki/Indian_New_Year%27s_days' },
    { date: '2025-10-23', name: 'Bhai Dooj',        description: 'Day after New Year (India)', wiki: 'https://en.wikipedia.org/wiki/Bhai_Dooj' },
    { date: '2026-01-14', name: 'Uttarayan',        description: 'Kite Flying Festival',       wiki: 'https://en.wikipedia.org/wiki/Uttarayana' },
    { date: '2026-01-26', name: 'Republic Day',                                                wiki: 'https://en.wikipedia.org/wiki/Republic_Day_(India)' },
    { date: '2026-03-04', name: 'Holi Dhuleti',     description: 'Festival of Colors',         wiki: 'https://en.wikipedia.org/wiki/Holi' },
    { date: '2026-08-15', name: 'Independence Day', description: 'National Independence',      wiki: 'https://en.wikipedia.org/wiki/Independence_Day_(India)' },
    { date: '2026-08-28', name: 'Rakshabandhan',    description: 'Celebrating Brother-Sister Bond', wiki: 'https://en.wikipedia.org/wiki/Raksha_Bandhan' },
    { date: '2026-09-04', name: 'Janmashtami',      description: 'Birth of Lord Krishna',      wiki: 'https://en.wikipedia.org/wiki/Krishna_Janmashtami' },
    { date: '2026-10-20', name: 'Dusshera',         description: 'Victory of good over evil',  wiki: 'https://en.wikipedia.org/wiki/Vijayadashami' },
    { date: '2026-11-08', name: 'Diwali',           description: 'Festival of Lights',         wiki: 'https://en.wikipedia.org/wiki/Diwali' },
    { date: '2026-11-10', name: 'New Year (India)', description: 'Traditional Hindu New Year', wiki: 'https://en.wikipedia.org/wiki/Indian_New_Year%27s_days' },
    { date: '2026-11-11', name: 'Bhai Dooj',        description: 'Celebrating Sibling Bond',   wiki: 'https://en.wikipedia.org/wiki/Bhai_Dooj' },
    { date: '2027-01-14', name: 'Uttarayan',        description: 'Kite Flying Festival',       wiki: 'https://en.wikipedia.org/wiki/Uttarayana' },
    { date: '2027-01-26', name: 'Republic Day',     description: 'Indian Constitution Day',    wiki: 'https://en.wikipedia.org/wiki/Republic_Day_(India)' },
    { date: '2027-03-23', name: 'Holi Dhuleti',     description: 'Festival of Colors',         wiki: 'https://en.wikipedia.org/wiki/Holi' },
  ];
}


// Parse a "YYYY-MM-DD" holiday date as a local calendar date.
// new Date("YYYY-MM-DD") parses as UTC midnight, which shifts the day backwards in timezones west of UTC.
function parseHolidayDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}


// Utility - Find current financial year - Start
function getIndianFinancialYear() {
  const currentDate = new Date();  // Get the current date
  const currentMonth = currentDate.getMonth() + 1; // getMonth() returns 0 for January, so add 1
  const currentYear = currentDate.getFullYear();
  
  let startYear = currentYear;  // Financial year starts in April (Month 4)
  if (currentMonth < 4) {  // If the current month is before April (Jan, Feb, Mar), the financial year started last year
    startYear -= 1; // FY started in the previous year
  }

  let endYear = startYear + 1;  // The end year of the financial year is always the next year
  const endYearShort = endYear.toString().slice(-2);  // Extract the last two digits of the end year for the 'yy' format

  return {
    year: startYear,
    title: `FY ${startYear}-${endYearShort}`
  };
}
function getNextIndianFinancialYear(currentYear) {
  let startYear = currentYear + 1;  // startYear for the next financial year

  let endYear = startYear + 1;  // The end year of the financial year is always the next year
  const endYearShort = endYear.toString().slice(-2);  // Extract the last two digits of the end year for the 'yy' format
  
  return {
      year: startYear,
      title: `FY ${startYear}-${endYearShort}`
  };
}
// Utility - Find current financial year - Finish


// For Public Holidays - Start
function getPublicHolidays(year) {
  const holidays = getHolidays(); // Get all holidays
  return holidays.filter(holiday => {
    const holidayYear = parseHolidayDate(holiday.date).getFullYear(); // Get the year of the holiday
    return holidayYear === year; // Filter holidays that match the given year
  });
}
// For Public Holidays - Finish


// For Public Holidays Internal - Start
function getPublicHolidaysForFinancialYear(year) {
  const holidays = getHolidays(); // Get all holidays
  const startDate = new Date(year, 3, 1); // 1st April of the given year (financial year start)
  const endDate = new Date(year + 1, 2, 31); // 31st March of the next year (financial year end)

  return holidays.filter(holiday => {
    const holidayDate = parseHolidayDate(holiday.date); // Convert holiday date to Date object
    return holidayDate >= startDate && holidayDate <= endDate; // Filter holidays within the financial year range
  });
}
// For Public Holidays Internal - Finish


// Generate HTML - Start
function escapeHolidayHtml(text) {
  return String(text).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function generateHolidaysHtmlTable(holidays) {
  let tableRows = ''; // Initialize an empty string for the table rows
  holidays.forEach(holiday => {
    tableRows += generateHolidayHtmlRow(holiday);
  });
  return `
    <table class="table">
        <thead>
            <tr>
                <th>Month</th>
                <th>Date</th>
                <th>Day</th>
                <th>Holiday</th>
            </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
    </table>
  `;
}

function generateHolidayHtmlRow(holiday) {
  const date = parseHolidayDate(holiday.date);

  // Format the date in the desired format (e.g., "14-Jan-24")
  const formattedDate = `${date.getDate()}-${date.toLocaleString('default', { month: 'short' })}-${date.getFullYear().toString().slice(-2)}`;

  // Get the day of the week (e.g., "Sunday")
  const dayOfWeek = date.toLocaleString('default', { weekday: 'long' });

  // Generate the holiday description (if any) and the Wiki link (if any). Text is escaped: it can come
  // from Harmony.
  const name = escapeHolidayHtml(holiday.name);
  const holidayDescription = holiday.description ? ` - ${escapeHolidayHtml(holiday.description)}` : '';
  const holidayLink = holiday.wiki ? ` &nbsp;&nbsp;&nbsp;&nbsp; ( <a class="wiki-link" href="${escapeHolidayHtml(holiday.wiki)}" target="/" data-toggle="tooltip" data-original-title="${name}">
    <i class="fa-brands fa-wikipedia-w" aria-hidden="true"></i>Read more<i class="fa-solid fa-up-right-from-square"></i></a> )` : '';

  return `
    <tr>
      <td>${date.toLocaleString('default', { month: 'long' })}</td>
      <td>${formattedDate}</td>
      <td>${dayOfWeek}</td>
      <td>${name}${holidayDescription}${holidayLink}</td>
    </tr>
  `;
}
// Generate HTML - Finish


function generateYearlyHolidayFullCalendar(elementId, holidays, renderFinancialYear) {
  holidays.forEach(item => {
    item.display = 'background';
    item.backgroundColor = '#F9B633';
  });

  var calendarEl = document.getElementById(elementId);

  var calendar = new FullCalendar.Calendar(calendarEl, {
      headerToolbar: { left: '', center: '', right: '' },
      schedulerLicenseKey: 'CC-Attribution-NonCommercial-NoDerivatives',
      timeZone: 'Asia/Kolkata',
      initialView: renderFinancialYear ? 'multiMonthFinancialYear' : 'multiMonthYear',
      initialDate: `${parseHolidayDate(holidays[0].date).getFullYear()}-${renderFinancialYear ? '04' : '01'}-01`,
      multiMonthMinWidth: 225,
      multiMonthMaxColumns: 4,
      views: {
        multiMonthFinancialYear: {
          type: 'multiMonth',
          duration: { months: 12 }
        }
      },
      // datesSet: function(dateInfo) {
      //   console.log('datesSet called');
      //   console.log(dateInfo);
      // },
      // viewDidMount: function (info) {
      //   console.log('viewDidMount called');
      //   console.log(info);
      // },
      eventDidMount: function(info) {
        var options = {
          title: info.event._def.extendedProps.name + (info.event._def.extendedProps.description == undefined ? '' : ' - ' + info.event._def.extendedProps.description),
          placement: 'top',
          trigger: 'hover focus',
          container: 'body'
        };
        new bootstrap.Tooltip(info.el, options);

        // set tooltip on the day text as well...
        var anchorElement = info.el.parentElement.parentElement.parentElement.querySelector('.fc-daygrid-day-number');
        if (anchorElement) {
          new bootstrap.Tooltip(anchorElement, options);
        }
      },
      events: holidays
  });

  return calendar;
}
