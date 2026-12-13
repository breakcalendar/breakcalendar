// Editorial guides (BUILD-PLAN §4). No invented statistics: any number that
// depends on the dataset lives on the hub/state pages and is linked, not
// restated here where it could go stale.

export interface GuideSection {
  heading: string;
  paragraphs: string[];
}

export interface Guide {
  slug: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  updated: string;
  intro: string;
  sections: GuideSection[];
  faqs?: { q: string; a: string }[];
}

export const guides: Guide[] = [
  {
    slug: 'how-to-read-a-school-calendar',
    title: 'How to Read a School Calendar: Breaks, Workdays, and Early Release Explained',
    description:
      'District calendars use terms like teacher workday, early release, recess, and make-up day in specific ways. Here is what each one means for whether your child has school.',
    image: '/images/guides/how-to-read-a-school-calendar.webp',
    imageAlt: 'Illustration of a school calendar grid with one break week highlighted',
    updated: '2026-12-12',
    intro:
      'A district calendar PDF can look simple — a grid of months with colored days — until you need to answer a practical question: is there school on this Tuesday, and if not, why? The labels districts use have specific meanings, and misreading them is how families end up booking childcare for a day school was in session, or the reverse.',
    sections: [
      {
        heading: 'Breaks and recess: no school for students',
        paragraphs: [
          'Thanksgiving, winter, and spring breaks (sometimes labeled "recess") are multi-day stretches with no school for students. When we publish a break range, it runs from the first weekday students are out to the last weekday students are out. Adjacent weekends are not padded into the range, and we list the return date separately when the district states it — that is the date that matters for Monday-morning planning.',
          'Watch for staff days attached to the edges of a break. A common pattern is a teacher planning day on the Monday after spring break: students are still out, but it is not part of the named break. Our district pages list those days separately so the full stretch at home is visible without mislabeling it.',
        ],
      },
      {
        heading: 'Teacher workdays and professional development days',
        paragraphs: [
          'A teacher workday (also called a PD day, staff development day, or planning day) means staff report but students do not. For families it is a day off school, but it is not a holiday and it is usually a single day. Some districts cluster them next to breaks; others scatter them through grading periods.',
        ],
      },
      {
        heading: 'Early release days',
        paragraphs: [
          'Early release (or early dismissal) means school is in session but ends early — sometimes by an hour, sometimes by half a day. Patterns vary: specific dates before breaks, the last day of each grading period, or even a weekly early-dismissal day. Because the dismissal time matters, always check the district calendar for the exact schedule rather than assuming a standard time.',
        ],
      },
      {
        heading: 'Make-up and contingency days are not days off',
        paragraphs: [
          'Many districts designate contingency days for weather closures. Unless the district actually closes for weather and activates the make-up day, school IS in session on that date. This is the single most misread label on school calendars, and some calendar sites present contingency days as breaks. On BreakCalendar they are always labeled as contingency days, never as days off.',
        ],
      },
      {
        heading: 'First day, last day, and "students return"',
        paragraphs: [
          'The first day of school means the first instructional day for students, which may be after staff report days. The last day is the final instructional day; graduation and exam schedules can differ by grade level. After a break, "students return" is the next instructional day — the date to circle if you are planning travel home.',
          'If a date on your district page says "not yet published," the district has not released it in a calendar we can verify. We would rather show that honestly than substitute a typical week.',
        ],
      },
    ],
  },
  {
    slug: 'planning-travel-around-spring-break',
    title: 'Planning Travel Around Spring Break Without Guessing the Dates',
    description:
      'Spring break spans several weeks nationally and is set district by district. How to pin down your exact dates, use distribution data, and avoid the common booking mistakes.',
    image: '/images/guides/planning-travel-around-spring-break.webp',
    imageAlt: 'Illustration of a suitcase, sun, and calendar for spring break travel planning',
    updated: '2026-12-12',
    intro:
      'Spring break is the most-searched school date of the year, and the most commonly guessed wrong. There is no national spring break week: district boards set their own calendars, so breaks spread across March and April. Planning travel well starts with your district’s exact published dates — not a headline about "spring break 2027."',
    sections: [
      {
        heading: 'Start with your district, not the national picture',
        paragraphs: [
          'Search for your district on BreakCalendar and note three dates: the first weekday out, the last weekday out, and the day students return. Travel that returns the night before the return date is very different from travel that assumes the break ends on Friday. Also check for an attached teacher workday, which can quietly extend the break by a day.',
          'If your district shows "not yet published," the board has not released the calendar we verify against. Districts typically approve calendars months ahead, so check back rather than booking non-refundable travel around an assumed week.',
        ],
      },
      {
        heading: 'Use the distribution to pick less crowded weeks',
        paragraphs: [
          'Our spring break hub groups covered districts by the week their break starts, with counts and shares. If your district’s week is also the most common week nationally, expect peak crowds and prices at family destinations. If your dates fall in a quieter week, you may find better availability — the distribution table shows how concentrated each week is among districts we cover.',
          'The same logic applies in reverse for visiting family: if grandparents live in another district, the compare tool shows both calendars side by side and highlights the break days the two districts share.',
        ],
      },
      {
        heading: 'Protect the booking',
        paragraphs: [
          'Calendars can change: boards amend them, and weather make-up days can be activated in ways that shift the end of the year or consume a planned day off. Before booking, re-verify the dates on your district page and follow the official source link. For expensive trips, refundable fares or travel insurance are worth pricing while dates are still a school year away.',
          'Finally, add the dates to your calendar properly: the ICS download on each district page imports every break and no-school day at once, so the return date is in front of you when you choose flights.',
        ],
      },
    ],
  },
  {
    slug: 'snow-days-and-makeup-days',
    title: 'Snow Days and Make-Up Days: How Weather Closures Change the Calendar',
    description:
      'What happens to the school calendar after a snow day: built-in contingency days, added days in June, waivers, and why the last day of school can move.',
    image: '/images/guides/snow-days-and-makeup-days.webp',
    imageAlt: 'Illustration of a snowflake over a school calendar',
    updated: '2026-12-12',
    intro:
      'The published calendar is the plan; winter weather is the editor. When a district closes for snow or ice, state instructional-time requirements usually mean the lost day has to come from somewhere. Understanding the mechanisms helps you interpret mid-year calendar changes — and why the last day of school sometimes moves.',
    sections: [
      {
        heading: 'Built-in contingency days',
        paragraphs: [
          'Many districts pre-designate make-up days in the calendar, often attached to a break or placed in spring. If no closure occurs, school is in session on those days as normal. If a closure occurs, the contingency day becomes a regular school day. Families who treat a contingency day as a guaranteed day off — and book travel over it — are the ones caught out.',
          'On BreakCalendar district pages, contingency days are listed separately with the district’s stated condition, never merged into break ranges.',
        ],
      },
      {
        heading: 'Adding days at the end of the year',
        paragraphs: [
          'If closures exceed the built-in contingency days, districts commonly extend the school year: the last day moves later in May or June. Some instead convert a planned holiday or workday into an instructional day, or add minutes to school days where state rules allow. Each option needs board action, which is why changes are announced formally rather than appearing silently.',
        ],
      },
      {
        heading: 'Waivers and remote days',
        paragraphs: [
          'In severe or widespread weather, states sometimes waive make-up requirements, and some districts use remote-learning days that count as instructional time. Policies differ by state and district and have changed in recent years, so the district’s own announcement is the only reliable guide for a specific closure.',
        ],
      },
      {
        heading: 'What to watch as a parent',
        paragraphs: [
          'Three habits cover most surprises: know whether your calendar has contingency days and where they sit; treat the published last day as provisional until spring; and look at the official district calendar again after any closure announcement. When we find a revision during our verification passes, the district page records it in revision notes.',
        ],
      },
    ],
  },
  {
    slug: 'moving-states-school-calendar-differences',
    title: 'Moving States? School Calendar Differences That Catch Families Off Guard',
    description:
      'First days, spring break weeks, and holiday closures differ sharply between states and districts. What to compare before a move, and how to line up two districts’ calendars.',
    image: '/images/guides/moving-states-school-calendar-differences.webp',
    imageAlt: 'Illustration of two houses with calendars in different states',
    updated: '2026-12-12',
    intro:
      'Families moving between states often assume the school year works roughly the same everywhere. It does not: start dates can differ by a month, spring break by several weeks, and holiday closures follow local tradition as much as the federal calendar. A short comparison before the move prevents childcare and travel surprises after it.',
    sections: [
      {
        heading: 'Start and end dates follow regional patterns',
        paragraphs: [
          'Districts in the South and Southwest commonly start in early to mid-August, while many Northeast and West Coast districts start after Labor Day. The end of the year mirrors that spread. Our first-day and last-day hubs show the distribution across covered districts, and each state page summarizes its covered districts with counts — use them to see where your new district sits rather than assuming your old dates transfer.',
        ],
      },
      {
        heading: 'Breaks and holidays are local decisions',
        paragraphs: [
          'Spring break timing is a district choice, sometimes coordinated regionally and sometimes not. Holiday closures vary too: not every district closes for every federal holiday, and some add local observances or February breaks that do not exist elsewhere. The school holidays hub counts actual closures across covered districts so you can see which days are widely observed and which are local.',
        ],
      },
      {
        heading: 'Compare the two districts directly',
        paragraphs: [
          'The practical step is a side-by-side comparison of your current and future districts: first day, winter and spring breaks, and last day, with shared break days highlighted. That view answers the questions that matter for a move — when to schedule the transition, whether siblings in two districts will share breaks during a phased move, and when family visits line up.',
          'Remember that a state page summarizes only the districts we cover, labeled with counts. Your exact dates always come from the district page and its official source link.',
        ],
      },
    ],
  },
  {
    slug: 'printable-school-calendars',
    title: 'Printable School Calendars: Print Your District’s Color 12-Month Calendar',
    description:
      'Every BreakCalendar district page has a printable color 12-month calendar with breaks, holidays, workdays, and early release days color-coded. Here is how to print it or save it as a PDF.',
    image: '/images/guides/printable-school-calendars.webp',
    imageAlt: 'Illustration of a color school calendar printed and pinned to a family noticeboard',
    updated: '2026-12-14',
    intro:
      'District calendars are usually published as a dense PDF grid, designed for the district office rather than for a family fridge. The dates you actually plan around — the first and last day of school, Thanksgiving, winter and spring break, teacher workdays, and early release days — are scattered across twelve months of small colored squares. Every district page on BreakCalendar now shows that same color-coded 12-month calendar — August through July, with breaks, holidays, workdays, and early release days in distinct colors and a clear legend — plus a Printable Calendar option that formats it for paper, so you can print it or save it as a PDF to share.',
    sections: [
      {
        heading: 'What is on the printable calendar',
        paragraphs: [
          'The printable calendar shows the full school year for one district as twelve month grids, built from the dates on your district page, which we verify against the official district calendar. Winter, spring, Thanksgiving, and fall breaks each get their own color; holiday closures, teacher workdays, and early release days are marked too, and the first and last day of school are ringed so they stand out. A legend at the top explains every color, and a key-dates list follows the grids with exact start, end, and return dates in words.',
          'The grid answers the question most parents ask — when is the next day off, and how long is it — at a glance, while the key-dates list spells out the exact dates so nothing depends on color alone. Hatched days are weather make-up contingencies: school is in session unless the district activates them, so they are deliberately not colored like days off. BreakCalendar covers 516 districts across all 50 states and DC for 2026-27, each with the same printable calendar.',
        ],
      },
      {
        heading: 'How to print it or save it as a PDF',
        paragraphs: [
          'Start on your district page and choose the Printable Calendar option, then "Print this calendar." Your browser will open its standard print dialog with the calendar already formatted: no navigation, no sidebars, district name and school year at the top. From there you can send it to a home printer, or choose "Save as PDF" (the exact wording varies by browser) as the destination instead of a printer.',
          'A few small settings make a difference. Landscape orientation fits the twelve months best, and turning on "Background graphics" in the print dialog makes sure the colors actually print. The key-dates list follows on the next page. If you print in black and white at a library or workplace, the legend, rings on the first and last day, and the key-dates list still keep the meaning clear without color.',
        ],
      },
      {
        heading: 'Ways families use the printed page',
        paragraphs: [
          'The classic use is the fridge or family noticeboard: one page everyone in the household can check before asking whether there is school on a given Monday. Because breaks and workdays are listed together, it also helps when booking travel — you can see at a glance whether a workday extends a break by a day, which can change flight choices and the number of vacation days you need to request. Our spring break hub is useful for comparing dates across districts, but the printed color calendar is what keeps your own district’s dates in front of you day to day.',
          'Printed copies are also practical for childcare and custody schedules. An after-school provider, a grandparent who covers early release days, or a co-parent coordinating alternating weeks all need the same dates, and a shared printed calendar reduces the back-and-forth of screenshots and forwarded emails. If your children are in different districts — common near district boundaries, or when one child attends a magnet or charter school on its own calendar — print each district’s page separately and label them clearly rather than trying to merge them by hand.',
        ],
      },
      {
        heading: 'Why a printed calendar beats screenshots of the district PDF',
        paragraphs: [
          'Screenshots feel quick, but they create quiet problems. A screenshot of a district PDF often crops the legend that explains the color coding, shrinks the text until dates are hard to read, and captures only part of the year, so the spring workday you needed is on the page you did not save. Screenshots also freeze that day’s version with no district name or school year visible.',
          'Our printable calendar avoids those traps by naming the district and school year on the page, keeping the legend with the grids, and spelling out each key date in words rather than relying on color alone. On screen it is also accessible in a way a photographed grid is not: every marked day carries a text label a screen reader can announce.',
        ],
      },
      {
        heading: 'Keep it current, and verify before you rely on it',
        paragraphs: [
          'A printed calendar is only as current as the day you printed it. Districts occasionally amend calendars after adoption: a workday moves, a make-up day is activated after weather closures, or the last day shifts. We check district pages against official district calendars, but changes can happen between checks, and your school may also have site-specific dates — testing days, conferences, or a school-level early release — that a district-wide page cannot show. Before booking non-refundable travel or arranging childcare around a single date, confirm it on your district page and, for anything critical, with the district or school directly.',
          'Write the print date in a corner, and reprint after any district announcement about calendar changes. Hatched make-up or contingency days are placeholders held in reserve, not days off — treat them as regular school days unless the district announces otherwise. When in doubt, the official district calendar is the final word, and the printable calendar’s job is to make checking it a rare event rather than a weekly one.',
        ],
      },
    ],
    faqs: [
      {
        q: 'How do I print my district’s color school calendar?',
        a: 'Open your district page on BreakCalendar and choose Printable Calendar, then "Print this calendar." Use landscape orientation and enable "Background graphics" so the colors print, or select "Save as PDF" as the destination to keep a file.',
      },
      {
        q: 'Can I save the printable calendar as a PDF to share with family or childcare providers?',
        a: 'Yes. In the print dialog, choose the save-as-PDF destination instead of a printer. The saved file names the district and school year, shows the color-coded 12-month grids with legend, and lists key dates in words, so it is easy to email or message.',
      },
      {
        q: 'Does the printed calendar replace the official district calendar?',
        a: 'No. It is a planning summary verified against the official district calendar. Districts can amend dates during the year and individual schools may add their own events, so confirm critical dates with the district or school before booking travel or childcare.',
      },
      {
        q: 'What should I do if the calendar prints too small?',
        a: 'Use landscape orientation for the 12-month grids; the key-dates list is designed to follow on the next page. Enable "Background graphics" for color, or rely on the legend and key-dates list in black and white.',
      },
    ],
  },
  {
    slug: 'how-school-calendars-are-decided',
    title: 'How School District Calendars Are Decided',
    description:
      'Who sets the first day of school and spring break, and why does the district next door differ? A plain-English look at board adoption, state requirements, and calendar committees.',
    image: '/images/guides/how-school-calendars-are-decided.webp',
    imageAlt: 'Illustration of a school board meeting table with a large wall calendar behind it',
    updated: '2026-12-13',
    intro:
      'When spring break lands a week earlier than you hoped, or school starts while summer still feels unfinished, it is natural to wonder who chose those dates and whether they could have chosen differently. In most of the United States, the school calendar is a local decision made within state rules: the state sets the framework, and your elected or appointed school board adopts the actual dates. Understanding that process explains why neighboring districts differ, why calendars appear when they do, and how a published calendar can still change.',
    sections: [
      {
        heading: 'The school board adopts the calendar',
        paragraphs: [
          'In a typical public school district, the calendar is formally adopted by the school board — the same body that approves budgets and policies. District staff usually draft one or more calendar options, the board discusses them in public meetings, and the board votes to adopt a final version. That adopted calendar is the official one for first and last days, breaks, workdays, and make-up days. Charter schools and private schools generally set their own calendars through their own governing boards, which is one reason a charter across town may not match the district calendar at all.',
          'Because adoption happens in public, the process leaves a paper trail. Board agendas, draft calendars, and meeting minutes are usually posted on the district website, and many districts invite public comment before the vote.',
        ],
      },
      {
        heading: 'State requirements set the frame, not the dates',
        paragraphs: [
          'Every state requires public schools to provide a minimum amount of instruction, expressed as instructional days, instructional hours, or a combination of the two. The exact requirement and how it is counted vary by state, and some states also constrain when the school year may start or end, or require certain holidays to be observed. Within that frame, however, districts usually have real discretion: the state says how much instruction must happen, and the district decides how to arrange it across the year.',
          'That division of responsibility is why two districts in the same state can both be fully compliant yet start weeks apart. One may build in more teacher workdays and end later in June; another may start earlier in August and finish before Memorial Day. Both deliver the required instruction.',
        ],
      },
      {
        heading: 'Calendar committees and the trade-offs they weigh',
        paragraphs: [
          'Many districts use a calendar committee — typically a mix of administrators, teachers, support staff, parents, and sometimes students or community members — to develop options before the board votes. The committee’s work is mostly trade-off management. Breaks need to be long enough to matter but not so long that instruction fragments. Grading periods and exam schedules need to fall sensibly. Teacher workdays need to be placed where staff can actually use them for planning, grading, and training. Transportation, food service, and athletics all pull on the same dates.',
          'Committees also weigh things families feel directly: whether spring break aligns with nearby districts (which matters when parents work in one district and children attend another), how many single days off fall midweek, and whether the calendar leaves room for weather make-up days without extending the year. There is rarely an option that satisfies everyone, which is why districts sometimes present two or three drafts and survey families or staff before choosing.',
        ],
      },
      {
        heading: 'Why neighboring districts have different calendars',
        paragraphs: [
          'Because each board adopts its own calendar, small differences accumulate. Districts start on different August dates, place spring break in different weeks, and schedule workdays to suit their own grading periods and staff contracts. Even shared holidays are handled differently: one district may take the full Thanksgiving week, another only Wednesday through Friday. Our 2026-27 data across 516 covered districts shows the pattern clearly — the most common spring break week is the week of March 22, 2027, chosen by 165 of the 511 districts with a published spring break, which means the majority of districts chose a different week.',
          'Local factors explain much of the spread: climate shapes make-up days, agricultural communities may time breaks around harvest, and staff contracts can fix workday patterns.',
        ],
      },
      {
        heading: 'When calendars are published, and how they change',
        paragraphs: [
          'Districts typically adopt and publish the next school year’s calendar during the winter or spring before that year begins, though some adopt two years at a time and others finalize later. Once adopted, the calendar is usually stable, but it is not carved in stone. Boards can amend it — for example, to move a workday, add a day after extended weather closures, or adjust the last day of school — and amendments follow the same public process as adoption.',
          'Weather is the most common reason a published calendar changes in practice. Many districts designate contingency or make-up days in advance; if closures use them up, the district may convert a workday into an instructional day, extend the year, or add minutes to school days, depending on state rules and local policy. This is why we label contingency days carefully on district pages and why it is worth rechecking your district page after a stretch of closures rather than assuming the calendar you saved in August still describes June.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Who decides when the school year starts and when spring break falls?',
        a: 'In most public districts, the school board adopts the calendar after district staff and often a calendar committee develop options. The state sets minimum instructional day or hour requirements, but the district chooses the actual dates within that frame.',
      },
      {
        q: 'Why does the neighboring district have a different spring break?',
        a: 'Each board adopts its own calendar, weighing local grading periods, staff contracts, weather patterns, and community preferences. In our 2026-27 data, even the most common spring break week — the week of March 22, 2027, used by 166 of 512 districts with a published spring break — is a minority choice overall.',
      },
      {
        q: 'When is next year’s school calendar usually published?',
        a: 'Typically in the winter or spring before the school year begins, after the board votes to adopt it. Some districts adopt calendars two years ahead; others finalize later, so check your district page and the district website for the adopted version.',
      },
      {
        q: 'Can a school calendar change after it is published?',
        a: 'Yes. Boards can amend an adopted calendar, and weather closures often activate make-up days or shift the last day of school. Recheck your district page after major closures or district announcements before relying on an older copy.',
      },
    ],
  },
  {
    slug: 'teacher-workdays-and-early-release',
    title: 'Teacher Workdays, PD Days & Early Release: What They Mean for Families',
    description:
      'Teacher workdays, professional development days, and early release all affect your childcare plans differently. Here is how to tell them apart and plan around them.',
    image: '/images/guides/teacher-workdays-and-early-release.webp',
    imageAlt: 'Illustration of a classroom desk with a planner open to a teacher workday',
    updated: '2026-12-13',
    intro:
      'The days that disrupt family routines are rarely the big breaks — those are easy to see coming. It is the single Tuesday with no school, or the Friday when dismissal is suddenly at noon, that scrambles childcare and work schedules. Teacher workdays, professional development days, and early release days are the usual culprits, and districts label them in overlapping ways. This guide explains what each term means, why these days fall where they do, and how to plan around them without surprises.',
    sections: [
      {
        heading: 'Teacher workdays: staff report, students stay home',
        paragraphs: [
          'A teacher workday is a day when teachers and other staff report to school but students do not attend. Teachers use the time for grading, planning, report cards, and meetings. For families, the practical meaning is simple: no school, but it is not a holiday, and it is usually a single day rather than part of a break. Workdays often sit at the end of a grading period, when grades are due, or at the start of a term, when classrooms are being prepared.',
          'These days are common, not exceptional. In our 2026-27 data, teacher workdays are recorded for 437 of the 516 districts we cover, so most families will meet several during the year.',
        ],
      },
      {
        heading: 'PD days and planning days: same idea, different labels',
        paragraphs: [
          'Professional development days — usually shortened to PD days, and sometimes called staff development or in-service days — are also no-school days for students, but the staff time is structured training rather than individual work: new curriculum, safety procedures, technology, or district initiatives. Planning days are similar to workdays, with the emphasis on teachers preparing lessons and materials. Districts are not consistent about these labels; one district’s "teacher workday" is another’s "PD day," and some calendars use a single label for both.',
          'For planning purposes, the label matters less than the consequence: students are out for the full day, and regular before- and after-school programs may or may not operate. Some after-school providers run workday childcare, sometimes with separate registration; others close. Check the policy early. On BreakCalendar district pages, we keep the district’s own label where we can, so what you read matches the official calendar you would check to confirm it.',
        ],
      },
      {
        heading: 'Early release: school is in session, but ends early',
        paragraphs: [
          'Early release (also called early dismissal or early-out) means students attend school but are dismissed earlier than usual — sometimes by an hour or two, sometimes at midday. The freed afternoon is typically used for teacher training, parent conferences, or grading. Never assume a standard dismissal time: check the exact schedule, including buses and after-school care.',
          'Early release is widespread but far from universal. In our 2026-27 data, early-release days are recorded for 273 of the 516 districts we cover — a little over half. Some districts use early release only a few times a year, often on the last day before a break or at the end of a grading period. Others build it into the weekly rhythm, dismissing early on the same weekday — commonly a Wednesday or Friday — so staff have regular collaboration time.',
        ],
      },
      {
        heading: 'Why these days cluster near breaks and grading periods',
        paragraphs: [
          'Workdays and early release days often attach to the edges of breaks: a planning day on the Monday after spring break, an early release on the Friday before winter break, or a workday the day after Thanksgiving break ends. This is deliberate. Staff need time to close out a term before a break and restart after it, and attaching the day to a break gives students a longer stretch at home while keeping the instructional calendar intact. For families, the effect is that the real time off is longer than the named break — spring break plus a Monday workday is a different childcare and travel calculation than spring break alone.',
          'The same logic puts workdays at grading-period boundaries throughout the year. When report cards are due, teachers need uninterrupted time to finalize grades, so a workday or early release often follows the last day of the grading period. Your district page lists these days separately from the breaks they touch, so the full stretch at home is visible without mislabeling a workday as part of the break itself.',
        ],
      },
      {
        heading: 'Planning childcare, and a warning about make-up days',
        paragraphs: [
          'The practical approach is to treat workdays and early release days as a separate planning list from the major breaks. At the start of the year, pull every workday and early release date from your district page — the printable calendar on each district page shows them in the month grids and key-dates list — and decide in advance how each will be covered: a parent’s day off, a grandparent, a childcare provider’s workday program, or a swap with another family. Single days fill up day camps and sitters, because every family needs cover on the same date.',
          'One warning deserves emphasis: do not confuse workdays with make-up or contingency days. A contingency day is a placeholder held in reserve for weather closures, and unless the district activates it, school is in session on that date. Some calendars also note that a workday may be converted into a make-up instructional day if closures pile up, which would put students back in class on a day you planned to be home. After a stretch of snow or storm closures, recheck your district page and district announcements before assuming a planned day off is still a day off.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What is the difference between a teacher workday and a PD day?',
        a: 'On a teacher workday, staff use the time for grading, planning, and classroom preparation. On a professional development (PD) day, the time is structured training. For families both mean the same thing: students do not attend school that day.',
      },
      {
        q: 'Does early release mean there is no school that day?',
        a: 'No. School is in session but dismisses early, sometimes by an hour or two and sometimes at midday. Check your district calendar for the exact dismissal time and whether buses and after-school care follow the early schedule.',
      },
      {
        q: 'Why is there a workday right after spring break?',
        a: 'Districts often attach planning or workdays to the edges of breaks so staff can close out a term before the break and prepare to restart after it. For families it extends the time at home by a day beyond the named break, so check your district page for the full stretch.',
      },
      {
        q: 'Can a teacher workday be turned into a school day?',
        a: 'In some districts, yes: a workday may be converted into a make-up instructional day after weather closures. Recheck your district page and district announcements after closures rather than assuming a planned day off is unchanged.',
      },
    ],
  },
  {
    slug: 'year-round-vs-traditional-calendars',
    title: 'Year-Round vs Traditional School Calendars',
    description:
      'Traditional, single-track year-round, multi-track, and modified calendars distribute the same school year differently. Here is how each model works and how to tell which one your school follows.',
    image: '/images/guides/year-round-vs-traditional-calendars.webp',
    imageAlt: 'Illustration comparing a long summer break with shorter breaks spread through the year',
    updated: '2026-12-13',
    intro:
      'Most families picture the school year the same way: start in August or September, break for Thanksgiving, winter, and spring, and finish in May or June with a long summer off. That traditional calendar is still the most common pattern, but it is not the only one. Year-round and modified calendars spread the same amount of instruction across the year differently, trading part of the long summer for longer breaks at other times. If you are moving, choosing between schools, or just puzzled by a neighboring district’s schedule, here is how the models compare.',
    sections: [
      {
        heading: 'The traditional calendar',
        paragraphs: [
          'A traditional calendar concentrates instruction into roughly nine to ten months, with a long summer break and shorter breaks for Thanksgiving, winter, and spring. It is the pattern most parents grew up with, and it aligns with a great deal of surrounding infrastructure: summer camps, seasonal jobs for older students, family vacation habits, and childcare programs built around a long summer.',
          'The trade-offs are equally familiar. A long summer can mean weeks of childcare to arrange and pay for, and educators have long debated how much learning students lose over an extended break, though how much that matters depends on the student and what the summer includes. It also concentrates demand: when every district breaks at once, travel and camps fill together.',
        ],
      },
      {
        heading: 'Single-track year-round: same students, redistributed breaks',
        paragraphs: [
          'In a single-track year-round calendar, all students in a school follow the same schedule, but the year is redistributed: a shorter summer break, and longer breaks — often called intersessions — spaced through the year, such as an extended fall break, a longer winter break, and a spring intersession. The total amount of instruction is broadly comparable to a traditional calendar; what changes is the shape of the year. School might start in July, pause for a few weeks in the fall, and finish in June, with no single break as long as a traditional summer.',
          'Supporters point to shorter gaps between instructional stretches and off-peak travel. Critics point to childcare arranged in several bursts and camps that assume a traditional schedule. Both can be true; the question is whether the rhythm fits your household.',
        ],
      },
      {
        heading: 'Multi-track and modified calendars',
        paragraphs: [
          'Multi-track year-round calendars go a step further: students are divided into tracks, and the tracks rotate through breaks on staggered schedules, so that while one track is on intersession, the others are in class. This lets a school serve more students than its building would otherwise hold, because not everyone is present at once, which is why multi-track calendars have often appeared in fast-growing areas where construction lagged enrollment. Your child’s track — not just the school — determines the breaks; confirm siblings share a track.',
          'Modified calendars sit between the two models. A district might keep a recognizably traditional year but lengthen fall and spring breaks, shorten summer somewhat, and start earlier in August. These calendars are often a compromise: some of the spacing benefits of year-round schooling without abandoning the summer-centered pattern entirely. Labels are inconsistent, though — one district’s "modified" calendar may look like another’s "year-round" — so always judge by the actual dates on your district page rather than the name.',
        ],
      },
      {
        heading: 'Intersessions: what happens during the breaks',
        paragraphs: [
          'Intersession is the name for the longer breaks built into year-round calendars, and what happens during them varies. Some schools offer optional intersession programs: enrichment classes, tutoring or credit recovery for students who need it, or supervised activities that double as childcare. Others simply close, and families arrange their own cover just as they would for a traditional break.',
          'For planning, treat intersessions like any other break, but note their timing. A three-week fall intersession is long enough for travel that a traditional calendar would never allow in October, and it may fall when destinations are quieter. It is also long enough to need a childcare plan. The year can feel more even, but mismatch with camps, employers, or relatives on a traditional schedule is the common friction.',
        ],
      },
      {
        heading: 'When a district runs both, and how to tell which applies to you',
        paragraphs: [
          'It is entirely possible for one district to operate traditional and year-round calendars side by side, with different schools — or different tracks within a school — following different schedules. Some large districts are known for running both models at once; Wake County in North Carolina, for example, has long operated traditional-calendar and year-round schools within the same district, with families assigned to or choosing between them depending on the school. In districts like that, "the district calendar" is not a single document, and assuming your neighbor’s breaks match yours is a reliable way to be surprised.',
          'So how do you tell which calendar applies to your child? Start with the school, not the district: check the school’s own website or handbook for its calendar type and track, then confirm the dates on your district page, where we list the calendar we verified from official district sources. If a district runs multiple calendars, make sure you are reading the one for your child’s school and track before booking travel or childcare. And if you are choosing between schools or districts, compare the full year side by side — first and last days, every break, and the workdays in between — rather than judging by the summer alone. The right calendar is the one whose rhythm your family can actually live with.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Does year-round school mean students attend school all year without breaks?',
        a: 'No. Year-round calendars redistribute the year rather than lengthening it: a shorter summer break is traded for longer intersession breaks during the year, with a broadly comparable total amount of instruction.',
      },
      {
        q: 'What is the difference between single-track and multi-track year-round calendars?',
        a: 'In a single-track calendar, all students in a school share the same schedule and breaks. In a multi-track calendar, students are divided into tracks with staggered breaks, so one track is on intersession while others are in class — a model often used to ease crowding.',
      },
      {
        q: 'Can one district have both traditional and year-round schools?',
        a: 'Yes. Some large districts run both models side by side — Wake County in North Carolina is a well-known example — so the calendar that applies depends on your child’s school and, in multi-track schools, their track.',
      },
      {
        q: 'How do I find out which calendar my child’s school follows?',
        a: 'Check the school’s website or handbook for its calendar type and track, then confirm the actual dates on your district page. Judge by the dates rather than the label, since districts use terms like "modified" and "year-round" inconsistently.',
      },
    ],
  },
  {
    slug: "when-do-schools-start",
    title: "When Do Schools Start? First-Day Patterns by State",
    description: "August or September? How first-day-of-school timing varies by region, why start dates have moved earlier, and how to find your district's exact date.",
    image: "/images/guides/when-do-schools-start.webp",
    imageAlt: "Students with backpacks walking toward a school building on the first morning of the school year",
    updated: "2026-12-13",
    intro: "If you grew up starting school after Labor Day, an early-August first day can feel startlingly soon. If you grew up in the South, a September start can look like an unusually long summer. Both reactions make sense, because there is no single national first day of school in the United States. Start dates are set locally, usually by individual school districts within state rules, so the calendar your family follows depends on where you live. This guide explains the broad patterns, why they have shifted over time, and where to look for the exact date that applies to your child.",
    sections: [
      {
        heading: "August Starts and September Starts",
        paragraphs: [
          "In much of the country, the school year now begins sometime in August. Some districts open in the first half of the month, others in the middle or toward the end, and the difference of even a week matters for summer childcare, family travel, and back-to-school shopping. August starts are especially common across large parts of the South, the Midwest, and the West, though there are exceptions in every region and neighboring districts do not always match.",
          "September starts still exist, particularly in parts of the Northeast and in some districts elsewhere that have kept a later opening tradition. In those places, the first day often falls just before or just after Labor Day, which makes the holiday weekend feel like the true end of summer. Neither pattern is more normal than the other. They reflect different local histories, state requirements, weather considerations, and community preferences that have built up over many years."
        ]
      },
      {
        heading: "Regional Patterns, With Plenty of Exceptions",
        paragraphs: [
          "As a rough qualitative picture, Southern districts tend to start earlier in August and, in exchange, often finish earlier in the spring. Many Midwestern and Western districts also start in August, though the exact week varies a great deal from state to state and even within a single metropolitan area. Northeastern districts are more likely to hold out until late August or September, but that is a tendency, not a rule you can rely on for a specific town.",
          "BreakCalendar covers 516 districts across all 50 states and the District of Columbia for the 2026-27 school year, with dates verified from official district calendars, and that coverage shows why generalizations only go so far. Two districts in the same state can start on different weeks, and a district can shift its opening by several days from one year to the next. Use regional patterns to set expectations, then check the first-day hub and your state page on BreakCalendar to narrow things down before confirming your own district page."
        ]
      },
      {
        heading: "Why Start Dates Moved Earlier Over the Decades",
        paragraphs: [
          "Many parents remember a childhood when school reliably began after Labor Day, and that memory is not imagined. Over recent decades, a large number of districts have gradually moved the first day earlier into August. One reason is the structure of the modern school year: districts must fit in a required amount of instructional time while also accommodating breaks during the year, professional development days for teachers, and, in many places, a first semester that ends before the winter holiday break rather than after it.",
          "Testing schedules, course sequencing for older students, and a desire to finish the year earlier in the spring have also played a role in some communities. Air conditioning in school buildings has made hot August classrooms more workable than they once were, which removed one practical barrier to an earlier start in warmer states. None of these factors applies everywhere in the same way, which is why the shift has been uneven. Some states and communities have pushed back and protected a later start, while others have embraced the earlier calendar."
        ]
      },
      {
        heading: "What the First Day Actually Means for Your Child",
        paragraphs: [
          "The published first day is not always the first full day for every student. Some districts stagger the start for kindergarteners, giving younger children a shorter first day or a phased entry over several days. Middle schools and high schools sometimes hold orientation days for incoming students before the rest of the school returns. Preschool programs, special programs, and year-round or modified-calendar schools within a district can follow a different schedule altogether.",
          "That is why the district calendar, rather than a headline date, is the document that matters. Look for notes about early dismissal on the first day, bus schedule changes during the first week, and whether the date you found applies to all grade levels. If your child is starting at a new school, checking the school-level announcements alongside the district calendar can prevent an unnecessary early-morning surprise."
        ]
      },
      {
        heading: "How to Find Your Exact First Day",
        paragraphs: [
          "Start with the first-day hub on BreakCalendar to see how start timing is distributed, then move to your state page to compare districts near you, and finally open your district page for the specific 2026-27 date. That order matters: the hub and state pages help you understand the pattern, but only the district page tells you when your child actually needs to be in class. If you are moving or choosing between districts, comparing their start dates side by side can also help you plan a summer move or a change in childcare.",
          "Once you have the date, confirm it against the official district calendar linked from the district page, especially if you are booking travel or arranging work schedules around it. Calendars can be amended during the year, and a date published in the spring is occasionally adjusted. A quick recheck a few weeks before school opens is a sensible habit, particularly for families whose summer plans run right up against the first day."
        ]
      }
    ],
    faqs: [
      {
        q: "Is there a national first day of school in the United States?",
        a: "No. Start dates are set by states and, in most cases, by individual districts, so first days are spread across August and into September depending on where you live. Always check your own district rather than relying on a national average."
      },
      {
        q: "Why does our district start in early August while a nearby one starts later?",
        a: "Neighboring districts make their own calendar decisions within state rules. Differences in break schedules, semester timing, teacher workdays, and community preference can easily produce a gap of a week or more between districts that share a border."
      },
      {
        q: "Does an earlier start mean school ends earlier in the spring?",
        a: "Often, but not always. An early August start frequently pairs with a May finish, while a September start often runs into June. The length and placement of breaks during the year also affect the last day, so check both ends of your district calendar."
      },
      {
        q: "Where should I check the exact date for my child?",
        a: "Use the first-day hub and your state page on BreakCalendar to see the pattern, then open your district page for the specific date and confirm it against the official district calendar before booking travel or childcare around it."
      }
    ]
  },
  {
    slug: "spring-break-travel-planning-by-week",
    title: "Spring Break Travel Planning by Week",
    description: "Which spring break week is the busiest, how earlier and later weeks differ, and how to plan travel around your district's exact dates.",
    image: "/images/guides/spring-break-travel-planning-by-week.webp",
    imageAlt: "A family checking a calendar and map while planning a spring break trip",
    updated: "2026-12-13",
    intro: "Spring break travel planning starts with a simple question that turns out to have a complicated answer: when is spring break? Unlike a national holiday, spring break is set district by district, so families across the country are off at different times from late winter into April. That spread is good news and bad news. It means there is no single week when everyone travels, but it also means the week your district chooses shapes how crowded your trip is likely to feel. This guide explains how the weeks compare and how to plan around your own dates.",
    sections: [
      {
        heading: "The Most Common Week, and What It Means",
        paragraphs: [
          "Among the districts BreakCalendar covers, the most common spring break week for 2026-27 is the week of March 22, 2027, shared by 165 of the 511 covered districts that have published a spring break. That is the single largest cluster, which means a substantial share of families with school-age children will be off at the same time. If your district is in that group, you are traveling during the peak of the school-calendar spring break season, whatever destination you choose.",
          "It is worth being precise about what that number does and does not say. It describes the 511 covered districts with a published spring break, not every district in the country, and it counts districts rather than students or traveling families. Even so, it is a useful planning signal: the week of March 22, 2027 is the week when demand from school families is most concentrated, and the weeks on either side of it are shared by fewer districts."
        ]
      },
      {
        heading: "Earlier and Later Weeks: The Shoulder Advantage",
        paragraphs: [
          "Districts whose spring break falls earlier or later than the most common week are, by definition, traveling when fewer other school families are off. As a planning inference, that generally means earlier and later weeks tend to feel less crowded at popular family destinations than the peak week does, and families often find more choice when they book. This is an inference from the calendar distribution, not a promise about any particular hotel, flight, or attraction, and local events or weather can change the picture in a given place.",
          "If your district gives you a shoulder week, treat it as a genuine advantage but do not assume it makes planning effortless. Popular destinations draw visitors for reasons beyond school calendars, and some places have their own seasonal peaks. The sensible approach is to book the pieces that matter most to you, such as lodging in a specific area or a must-do activity, with the same care you would use in the peak week, while enjoying the extra breathing room the calendar gives you."
        ]
      },
      {
        heading: "Check Your Exact District Dates Before Anything Else",
        paragraphs: [
          "The most common spring break planning mistake is assuming your dates match a neighboring district, a relative's district, or last year's calendar. Spring break placement moves from year to year, and districts in the same metro area frequently choose different weeks. Before you book anything, open your district page on BreakCalendar, note the exact first and last days of the break, and check whether the surrounding weekends are truly free or whether a teacher workday or make-up day sits at one end of the week.",
          "Pay attention to how the break is framed. Some districts give a full Monday-to-Friday week, others attach the break to a holiday weekend, and a few split time off in ways that make a long trip harder than the headline dates suggest. Knowing whether you have five school-free weekdays plus two weekends, or something shorter, determines how far you can reasonably travel and when you need to be home."
        ]
      },
      {
        heading: "Strategies If Your Break Falls in the Peak Week",
        paragraphs: [
          "If your district is off during the week of March 22, 2027, plan earlier and stay flexible where you can. Booking lodging and transportation well ahead matters more in the peak week, because you are competing with the largest group of school families. Consider traveling on the less obvious days within your break, such as departing midweek or returning a day before the final Sunday, when that fits your family's schedule and does not cut the trip too short.",
          "Destination choice helps too. Places whose appeal is not tied specifically to school holidays, or that have plenty of capacity spread across a wide area, tend to absorb peak-week crowds more comfortably than a single famous attraction with limited daily entry. Where timed reservations are offered, securing them in advance protects the parts of the trip your family cares about most, and building in unstructured time keeps a busy week from feeling like a queue with scenery."
        ]
      },
      {
        heading: "Verify Before You Book, and Again Before You Go",
        paragraphs: [
          "School calendars are usually published well in advance, but they are not carved in stone. Districts occasionally amend calendars, and severe winter weather can lead to make-up days that land in or near spring break in some places. Before paying for non-refundable travel, confirm your dates against the official district calendar linked from your BreakCalendar district page, and keep that confirmation in mind when you choose between refundable and non-refundable options.",
          "A final check a few weeks before departure is worth the minute it takes. If anything has changed, you will learn about it while you still have options rather than at the airport. Families traveling with children from more than one district, or coordinating with relatives in another state, should compare district pages directly instead of assuming the weeks line up. A little calendar homework at the start is what turns spring break from a guessing game into a plan."
        ]
      }
    ],
    faqs: [
      {
        q: "What is the most common spring break week for 2026-27?",
        a: "Among covered districts with a published spring break, the most common week is the week of March 22, 2027, shared by 166 of 512 districts. Earlier and later weeks are shared by fewer districts."
      },
      {
        q: "Is it better to travel during an earlier or later spring break week?",
        a: "As a planning inference, weeks away from the most common week tend to be less crowded because fewer school families are off at once. That is not a guarantee for any specific destination, so still book the pieces that matter most in advance."
      },
      {
        q: "Can I assume my spring break matches the district next door?",
        a: "No. Neighboring districts frequently choose different weeks, and placement can move from year to year. Check your own district page and confirm against the official district calendar before booking."
      },
      {
        q: "Could spring break dates change after I book travel?",
        a: "It is uncommon but possible, for example if a district amends its calendar or schedules weather make-up days. Confirm dates before paying for non-refundable travel and recheck a few weeks before you leave."
      }
    ]
  },
  {
    slug: "four-day-school-weeks",
    title: "Four-Day School Weeks: Where They Exist and How They Work",
    description: "How four-day school weeks work, why some districts adopt them, what they mean for childcare and calendars, and how BreakCalendar records them.",
    image: "/images/guides/four-day-school-weeks.webp",
    imageAlt: "A rural school building with a school bus parked outside on a quiet morning",
    updated: "2026-12-13",
    intro: "For most families, the school week means five days, Monday through Friday. In a growing number of communities, though, students attend school four days a week and have the fifth day off. The idea surprises many parents the first time they encounter it, and it raises practical questions: Are the school days longer? Which day is off? What happens to childcare, buses, and school breaks? This guide explains where four-day weeks tend to exist, how they are usually structured, and what they mean for reading a school calendar.",
    sections: [
      {
        heading: "Where Four-Day Weeks Tend to Exist",
        paragraphs: [
          "Four-day school weeks are most associated with rural and small districts. In communities where students travel long distances by bus, where staffing a full five-day week is difficult, or where budgets are tight, dropping one day of operation can look attractive to district leaders. The pattern is qualitative rather than universal: plenty of rural districts keep a traditional five-day week, and the four-day model is far from the norm in large suburban and urban systems.",
          "Because adoption is a local decision, four-day calendars can appear in one district while every neighboring district stays on five days. Families who move, or who have children in different districts, can find themselves juggling two different weekly rhythms. That patchwork is one reason a calendar resource needs to record each district on its own terms rather than assuming a standard week."
        ]
      },
      {
        heading: "How the Week Is Usually Structured",
        paragraphs: [
          "A four-day week does not usually mean less school overall. Districts typically lengthen each of the four school days so that total instructional time across the week and the year still meets state requirements. That means earlier start times, later dismissal, or both, and it can make for a long day, especially for younger children. The exact shape of the day varies by district and sometimes by grade level.",
          "The day off is most often Friday, which creates a regular three-day weekend, but some districts choose Monday instead. Each choice has its own logic and its own ripple effects on sports schedules, staff meetings, and family routines. Some districts also use the off day for teacher training, student tutoring, or optional activities, so a day with no regular classes is not always a day when the building is completely closed."
        ]
      },
      {
        heading: "Why Districts Consider the Change",
        paragraphs: [
          "The reasons districts give are usually practical. Running buses, heating and cooling buildings, and staffing cafeterias and offices for four days instead of five can reduce some operating costs, though how much varies and savings are debated. In areas facing teacher shortages, a four-day week can also be used as a recruiting and retention tool, offering staff a schedule that neighboring districts do not.",
          "Supporters often point to the extra day for family time, medical appointments, and student activities that would otherwise pull children out of class. Critics raise concerns about longer days for young students, the amount of learning time, and the burden placed on working parents. This guide takes no side in that debate; the point for calendar purposes is that the model is a deliberate local choice with real trade-offs on both sides."
        ]
      },
      {
        heading: "Childcare, Transport, and Family Logistics",
        paragraphs: [
          "The biggest day-to-day challenge for many families is childcare on the fifth day. Parents who work five days a week need coverage every week, not just during occasional holidays, and in small communities formal childcare options may be limited. Some districts and community organizations respond with programs on the off day, while other families rely on relatives, shared arrangements with neighbors, or adjusted work schedules.",
          "Transport cuts both ways. Fewer bus days can mean fewer long rides for students who live far from school, which some families welcome. At the same time, athletics, clubs, and jobs may still meet on the off day, and getting a teenager to a Friday practice or game can fall entirely on parents. Before assuming a four-day calendar makes life simpler, it is worth mapping how your own family's week would actually run."
        ]
      },
      {
        heading: "What Four-Day Weeks Mean for Breaks and Calendars",
        paragraphs: [
          "A four-day district's breaks may not line up with the five-day districts around it. Because instructional time is packed into longer days, the placement and length of winter break, spring break, and other holidays can differ, and a holiday that falls on the regular day off may not extend the break the way families expect. Comparing a four-day calendar with a neighboring five-day calendar requires reading both carefully rather than assuming shared dates.",
          "BreakCalendar records variant calendars like these as the district publishes them, noting the weekly pattern where it affects how dates should be read. When you open a district page, check whether the district follows a four-day week, which day is off, and how breaks are structured around that pattern. If your family is considering a move into a four-day district, reviewing a full year of its calendar, not just the first week, gives the clearest picture of what the rhythm feels like across the seasons."
        ]
      }
    ],
    faqs: [
      {
        q: "Do students in four-day districts get less instructional time?",
        a: "Usually the four school days are lengthened so total instructional time still meets state requirements. The time is redistributed across fewer, longer days rather than simply removed, though exact schedules vary by district."
      },
      {
        q: "Which day is off in a four-day school week?",
        a: "Friday is the most common choice, creating a regular three-day weekend, but some districts take Monday off instead. Always check the specific district calendar rather than assuming."
      },
      {
        q: "Are four-day weeks common in large city districts?",
        a: "The model is most associated with rural and small districts. Large suburban and urban systems generally keep a five-day week, and adoption is a local decision that can differ between neighboring districts."
      },
      {
        q: "How does BreakCalendar handle four-day districts?",
        a: "BreakCalendar records variant calendars as the district publishes them and notes the weekly pattern where it affects how dates should be read, so check the district page for which day is off and how breaks are structured."
      }
    ]
  },
  {
    slug: "school-holidays-explained",
    title: "School Holidays Explained: Federal Holidays vs District Closures",
    description: "Why federal holidays do not automatically close schools, which holidays districts commonly observe, and how to check your own district's closures.",
    image: "/images/guides/school-holidays-explained.webp",
    imageAlt: "A wall calendar with school holiday dates circled in marker",
    updated: "2026-12-13",
    intro: "Every year, some parent is caught off guard by a school holiday they did not expect, or sends a child to school on a morning when the building is closed. Part of the confusion comes from the phrase federal holiday, which sounds like it should apply everywhere. In reality, a federal holiday closes federal offices, but it does not automatically close your local public schools. Whether students get the day off is decided by states and districts, and the answers vary more than most families realize.",
    sections: [
      {
        heading: "Federal Holidays Do Not Automatically Close Schools",
        paragraphs: [
          "Federal holidays are established for the federal government. They determine when federal offices close and when federal employees get a day off, but public school calendars are governed by state law and local district decisions. A district may choose to close for a given federal holiday, hold classes as usual, or use the day for teacher training while students stay home. All three responses exist, sometimes for the same holiday in different parts of the country.",
          "This is why a list of federal holidays is a poor substitute for your district calendar. It can tell you which days might be school holidays, but it cannot tell you which ones actually are in your community. For childcare and travel planning, the district's own published calendar is the only reliable source, and it is worth checking at the start of each school year rather than relying on habit."
        ]
      },
      {
        heading: "Holidays Most Districts Commonly Observe",
        paragraphs: [
          "Some closures are close to universal in practice. Labor Day in September, Thanksgiving and the day after it in November, the winter holiday break around Christmas and New Year, Martin Luther King Jr. Day in January, Presidents Day in February, and Memorial Day in May are observed by the great majority of districts, though the exact length of the surrounding break varies. Thanksgiving, for example, is a full week in some districts and only a long weekend in others.",
          "Even for these common holidays, the details matter. A district might close on the holiday itself but hold classes on the Friday before a Monday holiday, or it might build a longer break around it. BreakCalendar records holiday closures for 499 of the 516 districts it covers for 2026-27, which makes it possible to see a district's actual closure pattern rather than guessing from the federal list. The remaining districts are ones where closure details were not published in a form that could be recorded the same way."
        ]
      },
      {
        heading: "Holidays That Vary From District to District",
        paragraphs: [
          "Other observances are genuinely variable. Columbus Day, also observed as Indigenous Peoples' Day in many places, closes schools in some districts while others hold classes and mark the day in the classroom. Veterans Day follows a similar split. Good Friday is a school holiday in a number of districts and a regular school day in others, and its placement within or beside spring break differs as well.",
          "Some districts also close for religious and cultural observances that reflect their communities, such as Eid, Diwali, or Lunar New Year, while districts elsewhere remain open on those days. There is no single national list of which districts observe which days, and the pattern can change as districts revise their calendars. The careful approach is to treat every one of these as a check-your-district question rather than assuming your experience in one place transfers to another."
        ]
      },
      {
        heading: "State Holidays and Local Closures",
        paragraphs: [
          "On top of federal observances, many states have their own holidays, and districts sometimes close for them. Statehood days, regional commemorations, and state-designated observances can all appear on a school calendar even though they mean nothing to families one state away. Districts also add closures that are purely local, such as teacher professional development days, parent-teacher conference days, and scheduled workdays that fall nowhere near a holiday.",
          "These local days are the ones most likely to surprise families, because they do not appear on any national list. A conference day in October or a workday attached to a holiday weekend can require childcare on short notice if it is discovered late. Scanning the full district calendar at the start of the year, and noting every student-free day rather than only the famous holidays, is the simplest way to avoid that scramble."
        ]
      },
      {
        heading: "How to Check Your District's Holidays",
        paragraphs: [
          "Start with your district page on BreakCalendar, where recorded holiday closures for 2026-27 are listed alongside breaks and other key dates, then confirm the details against the official district calendar. Pay attention to whether a closure is a single day or part of a longer break, and whether the day is a full closure or a teacher workday when offices may be open but students are home. That distinction matters if you need to contact the school or arrange services.",
          "If you have children in more than one district, or you are coordinating with family in another state, compare the calendars directly instead of assuming the holidays align. Two districts can both observe Presidents Day while only one of them also closes the Friday before. A few minutes of comparison in August or September can save a great deal of confusion in February, and it turns the holiday calendar from a source of surprises into something your family can plan around."
        ]
      }
    ],
    faqs: [
      {
        q: "Does a federal holiday mean schools are closed?",
        a: "Not automatically. Federal holidays close federal offices, but school closures are decided by states and districts. A district may close, hold classes, or use the day for teacher training."
      },
      {
        q: "Which holidays do most districts observe?",
        a: "Labor Day, Thanksgiving, the winter holiday break, Martin Luther King Jr. Day, Presidents Day, and Memorial Day are commonly observed, though the length of the surrounding break varies by district."
      },
      {
        q: "Why is school open on Columbus Day or Veterans Day in our district?",
        a: "Those observances vary: some districts close and others hold classes. The same is true of Good Friday and of observances such as Eid, Diwali, or Lunar New Year in some districts. Check your district calendar."
      },
      {
        q: "How many districts have holiday closures recorded on BreakCalendar?",
        a: "Holiday closures are recorded for 499 of the 516 districts BreakCalendar covers for 2026-27. Open your district page to see its recorded closures, then confirm against the official district calendar."
      }
    ]
  },
];
