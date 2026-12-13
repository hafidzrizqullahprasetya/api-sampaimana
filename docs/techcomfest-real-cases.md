# Techcomfest real-cases draft

This is an editorial draft only. It is **not wired into `prisma/seed.js`**, has **not been seeded**, and must not be treated as verified production data.

| Case | Verified | NEEDS_VERIFICATION |
|---|---|---|
| TIMAH — Harvey Moeis | PN verdict 23 Dec 2024; PT DKI 13 Feb 2025; MA cassation rejection 25 Jun 2025; July 2025 execution month | Pelaporan, penyidikan, penuntutan, and hearing dates; exact execution date; source publication dates |
| SAMBO — Ferdy Sambo | PN 13 Feb 2023; PT case 53/PID/2023/PT DKI upheld death; MA 813 K/Pid/2023 on 8 Aug 2023 commuted to life; Putri and Richard outcomes | Source URL access, publication dates, and editorial confirmation of all stage dates |
| JESSICA WONGSO | Victim death 6 Jan 2016; suspect 29 Jan 2016; first trial 15 Jun 2016; verdict 27 Oct 2016; MA 498K/PID/2017; conditional release 18 Aug 2024; full freedom 27 Mar 2032; PK planned 9 Oct 2024 | PN case number, exact prosecution dates, source URL access, publication dates, and whether the planned PK occurred |
| SETYA NOVANTO e-KTP | Case 130/Pid.Sus/TPK/2017/PN.Jkt.Pst; suspect dates 17 Jul and 10 Nov 2017; verdict 24 Apr 2018; MA 32 PK/Pid.Sus/2020 decided 4 Jun 2025; release month Aug 2025 | Exact release date, source URL access, publication dates, and stage dates not supplied |
| RONALD TANNUR | Victim death Oct 2023; PN case 454/Pid.B/2024/PN.Sby and acquittal 24 Jul 2024; MA 1466/K/Pid/2024 on 22 Oct 2024 imposed 5 years; execution 27 Oct 2024; separate judge-arrest context 23 Oct 2024 | Exact victim-death day, reporting/investigation/prosecution/hearing dates, source URL access, and publication dates |

## Editorial steps before replacing demo cases

1. Verify every case number and the relevant decision record in the applicable SIPP (including the Jessica Wongso case number at SIPP PN Jakarta Pusat).
2. Open and review every URL in each case’s `sources` array; confirm the publisher, article title, facts, and publication date.
3. Confirm every stage start and end date against court or prosecutorial records. Keep `dateApproximate: true` and its note until an exact date is verified; do not convert a month-only fact into a day.
4. Reconcile names, roles, institutions, courts, verdict wording, sentence amounts, restitution, and release/execution details with primary records.
5. Obtain editorial approval, then make any deliberate seed integration separately. Do not wire or seed this draft as-is.
